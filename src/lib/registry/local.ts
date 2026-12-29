import fs from "fs";
import path from "path";
import type { RegistryPackage, RegistryPackageType } from "./types";

const VALID_TYPES = new Set<RegistryPackageType>([
  "skill",
  "rule",
  "spec",
  "workflow",
  "prompt",
  "snippet",
]);

function parseFrontmatter(raw: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: raw.trim() };
  }

  const header = match[1] ?? "";
  const body = (match[2] ?? "").trim();
  const meta: Record<string, string> = {};

  for (const line of header.split(/\r?\n/)) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim();
    const value = line
      .slice(colonIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (key) meta[key] = value;
  }

  return { meta, body };
}

function parseTags(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .replace(/^\[|\]$/g, "")
    .split(",")
    .map((t) => t.trim().replace(/^["']|["']$/g, ""))
    .filter(Boolean);
}

/**
 * Loads curated, Git-versioned Markdown packages from `registry/packages/`.
 * Keeps zero vendor lock-in and makes PR-submitted packages immediately
 * available via REST API, CLI, MCP, and /llms.txt.
 */
export function loadLocalRegistryPackages(): RegistryPackage[] {
  const dir = path.join(process.cwd(), "registry", "packages");
  if (!fs.existsSync(dir)) return [];

  let entries: string[];
  try {
    entries = fs.readdirSync(dir).filter((name) => name.endsWith(".md")).sort();
  } catch {
    return [];
  }

  const packages: RegistryPackage[] = [];

  for (const filename of entries) {
    const fullPath = path.join(dir, filename);
    let raw: string;
    try {
      raw = fs.readFileSync(fullPath, "utf-8");
    } catch {
      continue;
    }

    const { meta, body } = parseFrontmatter(raw);
    const fallbackSlug = filename.replace(/\.md$/i, "");
    const slug = (meta.slug || fallbackSlug).toLowerCase().trim();
    const title = meta.title || slug;
    const rawType = (meta.type || "rule").toLowerCase() as RegistryPackageType;
    const type: RegistryPackageType = VALID_TYPES.has(rawType) ? rawType : "rule";

    packages.push({
      schema_version: "1.0",
      id: `registry:${slug}`,
      slug,
      type,
      title,
      description: meta.description || "",
      version: meta.version || "1.0.0",
      tags: parseTags(meta.tags),
      content: body,
      files: [
        {
          path: filename,
          content: body,
          role: type === "prompt" ? "prompt" : "rule",
        },
      ],
      metrics: {
        views: 0,
        used_count: 0,
        votes: 0,
      },
      source_table: "registry",
      created_at: null,
    });
  }

  return packages;
}
