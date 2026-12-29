import { NextResponse } from "next/server";
import {
  TARGET_ADAPTERS,
  estimatePackageTokens,
  listFeaturedRegistryPackages,
  scanRegistryPackage,
} from "@/lib/registry";
import { isSupabaseConfigured } from "@/lib/supabase-server";

export const revalidate = 3600;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://devcommons.uz";

  const lines: string[] = [
    "# DevCommons",
    "",
    "> Open-source, MIT-licensed registry for AI agent skills, rules, workflows, specs, prompts, and code snippets.",
    "",
    "## Agent & CLI Endpoints",
    `- MCP Server (JSON-RPC 2.0): ${baseUrl}/api/v1/mcp`,
    `- Pull API (supports ?target=agents,claude,cursor,windsurf,skill,raw): ${baseUrl}/api/v1/cli/pull?slug=<slug>&target=agents`,
    `- Search API: ${baseUrl}/api/v1/cli/search?q=<query>`,
    "",
    "## Supported Target Adapters",
    ...TARGET_ADAPTERS.map(
      (adapter) => `- \`${adapter.id}\` (${adapter.label}) -> \`${adapter.defaultPath}\`: ${adapter.description}`
    ),
    "",
  ];

  if (isSupabaseConfigured) {
    try {
      const packages = await listFeaturedRegistryPackages(10);
      if (packages.length > 0) {
        lines.push("## Featured Registry Packages");
        for (const pkg of packages) {
          const safety = scanRegistryPackage(pkg);
          const tokenInfo = estimatePackageTokens(pkg);
          const desc = pkg.description ? `: ${pkg.description.replace(/\r?\n/g, " ").slice(0, 140)}` : "";
          lines.push(
            `- [${pkg.title}](${baseUrl}/api/v1/cli/pull?id=${pkg.id}&target=raw) (\`${pkg.type}\`, slug: \`${pkg.slug}\`, safety: \`${safety.status}\` ${safety.score}/100, ~${tokenInfo.tokens} tok/${tokenInfo.tier})${desc}`
          );
        }
        lines.push("");
      }
    } catch (error) {
      console.error("llms.txt package fetch error:", error);
    }
  }

  lines.push(
    "## Links",
    `- Website: ${baseUrl}`,
    `- GitHub: https://github.com/OgabekHub/devcommons`,
    ""
  );

  return new NextResponse(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
