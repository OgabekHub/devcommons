import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  TARGET_ADAPTERS,
  estimatePackageTokens,
  getRegistryPackage,
  incrementPackageUsage,
  parseTargets,
  renderPackageForTargets,
  scanRegistryPackage,
  searchRegistryPackages,
} from "@/lib/registry";

const SERVER_INFO = {
  name: "devcommons-registry",
  version: "1.0.0",
};

const PROTOCOL_VERSION = "2025-03-26";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id",
};

const MCP_TOOLS = [
  {
    name: "devcommons_search",
    description:
      "Search DevCommons open registry for AI agent skills, rules, workflows, specs, prompts, and snippets.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search query (e.g. 'nextjs rls', 'security', 'testing')" },
        limit: { type: "number", description: "Maximum number of results to return (1-20, default 6)" },
      },
      required: ["query"],
    },
  },
  {
    name: "devcommons_pull",
    description:
      "Pull a package from DevCommons by UUID or slug and render it for one or more target AI tool formats.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Package UUID or slug" },
        target: {
          type: "string",
          description:
            "Comma-separated target adapters: raw, agents, claude, cursor, windsurf, skill (default: raw)",
        },
      },
      required: ["id"],
    },
  },
  {
    name: "devcommons_list_targets",
    description: "List all supported AI tool / IDE output adapters provided by DevCommons.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "devcommons_audit",
    description:
      "Run DevCommons security scanner and token footprint analysis on a package by UUID or slug before installing.",
    inputSchema: {
      type: "object",
      properties: {
        id: { type: "string", description: "Package UUID or slug" },
      },
      required: ["id"],
    },
  },
];

function jsonRpcResult(id: string | number | null, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id, result }, { headers: CORS_HEADERS });
}

function jsonRpcError(
  id: string | number | null,
  code: number,
  message: string,
  status = 200
) {
  return NextResponse.json(
    { jsonrpc: "2.0", id, error: { code, message } },
    { status, headers: CORS_HEADERS }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET() {
  return NextResponse.json(
    {
      name: SERVER_INFO.name,
      version: SERVER_INFO.version,
      protocol: "MCP JSON-RPC 2.0 (Streamable HTTP / POST)",
      protocolVersion: PROTOCOL_VERSION,
      tools: MCP_TOOLS.map((t) => t.name),
      targets: TARGET_ADAPTERS,
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(req: Request) {
  const rl = await checkRateLimit(getClientIp(req), "v1", {
    maxRequests: 60,
    windowSeconds: 60,
  });
  if (!rl.allowed) {
    return jsonRpcError(null, -32000, "Too many requests", 429);
  }

  let body: {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: {
      name?: string;
      arguments?: Record<string, unknown>;
    };
  };

  try {
    body = await req.json();
  } catch {
    return jsonRpcError(null, -32700, "Parse error: invalid JSON", 400);
  }

  const requestId = body.id ?? null;
  const method = body.method;
  const params = body.params;

  if (!method || typeof method !== "string") {
    return jsonRpcError(requestId, -32600, "Invalid Request: missing method", 400);
  }

  try {
    switch (method) {
      case "initialize":
        return jsonRpcResult(requestId, {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: {
            tools: { listChanged: false },
          },
          serverInfo: SERVER_INFO,
        });

      case "notifications/initialized":
        return new NextResponse(null, { status: 202, headers: CORS_HEADERS });

      case "ping":
        return jsonRpcResult(requestId, {});

      case "tools/list":
      case "mcp.listTools":
        return jsonRpcResult(requestId, { tools: MCP_TOOLS });

      case "tools/call":
      case "mcp.callTool": {
        const toolName = params?.name;
        const args = params?.arguments ?? {};

        if (toolName === "devcommons_list_targets") {
          return jsonRpcResult(requestId, {
            content: [
              {
                type: "text",
                text: JSON.stringify(TARGET_ADAPTERS, null, 2),
              },
            ],
          });
        }

        if (toolName === "devcommons_audit") {
          const id = typeof args.id === "string" ? args.id.trim() : "";
          if (!id) {
            return jsonRpcError(requestId, -32602, "Invalid params: 'id' is required");
          }
          const pkg = await getRegistryPackage(id);
          if (!pkg) {
            return jsonRpcResult(requestId, {
              isError: true,
              content: [{ type: "text", text: `Package not found: ${id}` }],
            });
          }

          return jsonRpcResult(requestId, {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    id: pkg.id,
                    slug: pkg.slug,
                    title: pkg.title,
                    type: pkg.type,
                    safety: scanRegistryPackage(pkg),
                    token_estimate: estimatePackageTokens(pkg),
                  },
                  null,
                  2
                ),
              },
            ],
          });
        }

        if (toolName === "devcommons_search") {
          const query = typeof args.query === "string" ? args.query.trim() : "";
          if (!query) {
            return jsonRpcError(requestId, -32602, "Invalid params: 'query' is required");
          }
          const rawLimit = typeof args.limit === "number" ? args.limit : 6;
          const limit = Math.max(1, Math.min(Math.floor(rawLimit), 20));
          const packages = await searchRegistryPackages(query, limit);

          return jsonRpcResult(requestId, {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  packages.map((pkg) => {
                    const safety = scanRegistryPackage(pkg);
                    const token_estimate = estimatePackageTokens(pkg);
                    return {
                      id: pkg.id,
                      slug: pkg.slug,
                      type: pkg.type,
                      title: pkg.title,
                      description: pkg.description,
                      tags: pkg.tags,
                      version: pkg.version,
                      safety_status: safety.status,
                      safety_score: safety.score,
                      tokens: token_estimate.tokens,
                      token_tier: token_estimate.tier,
                    };
                  }),
                  null,
                  2
                ),
              },
            ],
          });
        }

        if (toolName === "devcommons_pull") {
          const id = typeof args.id === "string" ? args.id.trim() : "";
          if (!id) {
            return jsonRpcError(requestId, -32602, "Invalid params: 'id' is required");
          }
          const pkg = await getRegistryPackage(id);
          if (!pkg) {
            return jsonRpcResult(requestId, {
              isError: true,
              content: [{ type: "text", text: `Package not found: ${id}` }],
            });
          }

          const targetArg = typeof args.target === "string" ? args.target : "raw";
          const targets = parseTargets(targetArg);
          const files = renderPackageForTargets(pkg, targets);
          const safety = scanRegistryPackage(pkg);
          const token_estimate = estimatePackageTokens(pkg);

          void incrementPackageUsage(pkg);

          return jsonRpcResult(requestId, {
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    schema_version: pkg.schema_version,
                    id: pkg.id,
                    slug: pkg.slug,
                    type: pkg.type,
                    title: pkg.title,
                    version: pkg.version,
                    safety,
                    token_estimate,
                    targets,
                    files,
                  },
                  null,
                  2
                ),
              },
            ],
          });
        }

        return jsonRpcError(requestId, -32602, `Unknown tool: ${String(toolName)}`);
      }

      default:
        return jsonRpcError(requestId, -32601, `Method not found: ${method}`);
    }
  } catch (error) {
    console.error("MCP server error:", error);
    return jsonRpcError(requestId, -32603, "Internal error", 500);
  }
}
