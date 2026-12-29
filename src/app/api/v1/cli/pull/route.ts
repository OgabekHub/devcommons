import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  estimatePackageTokens,
  getRegistryPackage,
  incrementPackageUsage,
  parseTargets,
  renderPackageForTargets,
  scanRegistryPackage,
} from "@/lib/registry";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-DevCommons-Version",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  try {
    const rl = await checkRateLimit(getClientIp(request), "v1", {
      maxRequests: 60,
      windowSeconds: 60,
    });
    if (!rl.allowed) {
      return NextResponse.json(
        { status: "error", message: "Too many requests" },
        { status: 429, headers: CORS_HEADERS }
      );
    }

    const { searchParams } = new URL(request.url);
    const idOrSlug =
      searchParams.get("id") ||
      searchParams.get("slug") ||
      searchParams.get("name") ||
      "";
    const format = (searchParams.get("format") || "json").toLowerCase();
    const targets = parseTargets(searchParams.get("target"));

    if (!idOrSlug.trim()) {
      return NextResponse.json(
        {
          status: "error",
          message:
            "Missing required parameter: specify 'id', 'slug', or 'name'.",
        },
        { status: 400, headers: CORS_HEADERS }
      );
    }

    const pkg = await getRegistryPackage(idOrSlug);
    if (!pkg) {
      return NextResponse.json(
        {
          status: "error",
          message: `Resource not found: ${idOrSlug}`,
        },
        { status: 404, headers: CORS_HEADERS }
      );
    }

    const files = renderPackageForTargets(pkg, targets);
    const safety = scanRegistryPackage(pkg);
    const token_estimate = estimatePackageTokens(pkg);
    const primaryFile = files[0] ?? {
      path: `${pkg.slug}.md`,
      content: pkg.content,
      role: "manifest" as const,
    };

    void incrementPackageUsage(pkg);

    if (format === "raw" || format === "text") {
      return new NextResponse(primaryFile.content, {
        headers: { ...CORS_HEADERS, "Content-Type": "text/plain; charset=utf-8" },
      });
    }

    return NextResponse.json(
      {
        status: "success",
        data: {
          schema_version: pkg.schema_version,
          id: pkg.id,
          slug: pkg.slug,
          title: pkg.title,
          description: pkg.description,
          type: pkg.type,
          version: pkg.version,
          tags: pkg.tags,
          safety,
          token_estimate,
          targets,
          files,
          // Backward-compatible fields for older CLI clients
          target_filename: primaryFile.path,
          content: primaryFile.content,
        },
      },
      { headers: CORS_HEADERS }
    );
  } catch (error) {
    console.error("CLI pull error:", error);
    return NextResponse.json(
      {
        status: "error",
        message: "Failed to pull package from DevCommons.",
      },
      { status: 500, headers: CORS_HEADERS }
    );
  }
}
