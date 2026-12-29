import { createSupabasePublic, isSupabaseConfigured } from "@/lib/supabase-server";
import { createSupabaseAdmin } from "@/lib/supabase-admin";
import { loadLocalRegistryPackages } from "./local";
import type { RegistryFile, RegistryPackage, RegistryPackageType } from "./types";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value.trim());
}

export function slugify(text: string): string {
  const cleaned = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return cleaned.slice(0, 64) || "devcommons-item";
}

function getExtension(language?: string | null): string {
  if (!language) return ".txt";
  const key = language.toLowerCase();
  const map: Record<string, string> = {
    typescript: ".ts",
    javascript: ".js",
    tsx: ".tsx",
    jsx: ".jsx",
    python: ".py",
    rust: ".rs",
    go: ".go",
    sql: ".sql",
    html: ".html",
    css: ".css",
    json: ".json",
    yaml: ".yaml",
    bash: ".sh",
    shell: ".sh",
    markdown: ".md",
    ".cursorrules": "",
  };
  return map[key] ?? ".txt";
}

function inferSnippetType(title: string, language?: string | null): RegistryPackageType {
  const lowerTitle = title.toLowerCase();
  const lowerLang = (language || "").toLowerCase();
  if (
    lowerLang === ".cursorrules" ||
    lowerLang === "cursorrules" ||
    lowerLang === "windsurfrules" ||
    lowerTitle.includes("cursorrules") ||
    lowerTitle.includes("claude.md") ||
    lowerTitle.includes("agents.md") ||
    lowerTitle.includes("windsurf")
  ) {
    return "rule";
  }
  if (lowerTitle.includes("skill")) return "skill";
  if (lowerTitle.includes("spec")) return "spec";
  return "snippet";
}

function inferSnippetFilename(title: string, language?: string | null): string {
  const lowerTitle = title.toLowerCase();
  const lowerLang = (language || "").toLowerCase();
  if (lowerTitle.includes("cursor") || lowerLang === ".cursorrules") return ".cursorrules";
  if (lowerTitle.includes("claude.md") || lowerLang === "claude") return "CLAUDE.md";
  if (lowerTitle.includes("agents.md")) return "AGENTS.md";
  if (lowerTitle.includes("windsurf")) return ".windsurfrules";
  return `${slugify(title)}${getExtension(language)}`;
}

interface RawBundleRow {
  id: string;
  title: string;
  description?: string | null;
  votes?: number | null;
  items?: { filename?: string; content?: string; type?: string }[] | null;
  created_at?: string | null;
}

interface RawSnippetRow {
  id: string;
  title: string;
  description?: string | null;
  code?: string | null;
  language?: string | null;
  tags?: string[] | null;
  view_count?: number | null;
  used_count?: number | null;
  votes?: number | null;
  created_at?: string | null;
}

interface RawPromptRow {
  id: string;
  title: string;
  description?: string | null;
  content?: string | null;
  category?: string | null;
  tags?: string[] | null;
  view_count?: number | null;
  used_count?: number | null;
  votes?: number | null;
  created_at?: string | null;
}

function mapBundle(row: RawBundleRow): RegistryPackage {
  const slug = slugify(row.title);
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const files: RegistryFile[] = rawItems
    .filter((item) => item?.filename && typeof item?.content === "string")
    .map((item) => ({
      path: String(item.filename),
      content: String(item.content),
      role:
        item.type === "rule" || item.type === "prompt" || item.type === "code"
          ? item.type
          : "manifest",
    }));

  const combinedContent = files
    .map((f) => `## ${f.path}\n\n${f.content}`)
    .join("\n\n---\n\n");

  return {
    schema_version: "1.0",
    id: row.id,
    slug,
    type: "workflow",
    title: row.title,
    description: row.description || "",
    version: "1.0.0",
    tags: ["bundle", "workflow"],
    content: combinedContent,
    files: files.length > 0 ? files : [{ path: `${slug}.md`, content: row.description || row.title, role: "manifest" }],
    metrics: {
      views: 0,
      used_count: 0,
      votes: row.votes || 0,
    },
    source_table: "skill_bundles",
    created_at: row.created_at ?? null,
  };
}

function mapSnippet(row: RawSnippetRow): RegistryPackage {
  const slug = slugify(row.title);
  const content = row.code || "";
  const type = inferSnippetType(row.title, row.language);
  const filename = inferSnippetFilename(row.title, row.language);

  return {
    schema_version: "1.0",
    id: row.id,
    slug,
    type,
    title: row.title,
    description: row.description || "",
    version: "1.0.0",
    tags: Array.isArray(row.tags) ? row.tags : row.language ? [row.language] : [],
    language: row.language ?? null,
    content,
    files: [
      {
        path: filename,
        content,
        role: type === "rule" ? "rule" : "code",
      },
    ],
    metrics: {
      views: row.view_count || 0,
      used_count: row.used_count || 0,
      votes: row.votes || 0,
    },
    source_table: "snippets",
    created_at: row.created_at ?? null,
  };
}

function mapPrompt(row: RawPromptRow): RegistryPackage {
  const slug = slugify(row.title);
  const content = row.content || "";
  const lowerTitle = row.title.toLowerCase();
  const type: RegistryPackageType = lowerTitle.includes("skill")
    ? "skill"
    : lowerTitle.includes("spec")
    ? "spec"
    : "prompt";

  return {
    schema_version: "1.0",
    id: row.id,
    slug,
    type,
    title: row.title,
    description: row.description || "",
    version: "1.0.0",
    tags: Array.isArray(row.tags) ? row.tags : row.category ? [row.category] : [],
    category: row.category ?? null,
    content,
    files: [
      {
        path: `${slug}.md`,
        content,
        role: "prompt",
      },
    ],
    metrics: {
      views: row.view_count || 0,
      used_count: row.used_count || 0,
      votes: row.votes || 0,
    },
    source_table: "prompts",
    created_at: row.created_at ?? null,
  };
}

function sanitizeSearchTerm(raw: string): string {
  return raw.replace(/[%_,()]/g, " ").trim().slice(0, 100);
}

function matchesQuery(pkg: RegistryPackage, term: string): boolean {
  const lower = term.toLowerCase();
  return (
    pkg.slug.toLowerCase().includes(lower) ||
    pkg.title.toLowerCase().includes(lower) ||
    pkg.description.toLowerCase().includes(lower) ||
    pkg.tags.some((t) => t.toLowerCase().includes(lower))
  );
}

/**
 * Looks up a canonical package by UUID, `registry:<slug>`, or slug/title
 * across curated Git-backed `registry/packages/` and Supabase tables.
 * Returns null when not found.
 */
export async function getRegistryPackage(idOrSlug: string): Promise<RegistryPackage | null> {
  const query = idOrSlug.trim();
  if (!query) return null;

  const lowerQuery = query.toLowerCase();
  const localPackages = loadLocalRegistryPackages();
  const normalizedSlug = lowerQuery.replace(/^registry:/, "");

  // 1. Exact curated registry match (fast, zero DB round-trip)
  const exactLocal = localPackages.find(
    (pkg) => pkg.id.toLowerCase() === lowerQuery || pkg.slug === normalizedSlug
  );
  if (exactLocal) return exactLocal;

  if (!isSupabaseConfigured) {
    const fuzzyLocal = localPackages.find((pkg) => matchesQuery(pkg, normalizedSlug));
    return fuzzyLocal ?? null;
  }

  const supabase = createSupabasePublic();

  if (isUuid(query)) {
    const [bundleRes, snippetRes, promptRes] = await Promise.all([
      supabase.from("skill_bundles").select("*").eq("id", query).maybeSingle(),
      supabase.from("snippets").select("*").eq("id", query).maybeSingle(),
      supabase.from("prompts").select("*").eq("id", query).maybeSingle(),
    ]);

    if (bundleRes.data) return mapBundle(bundleRes.data as RawBundleRow);
    if (snippetRes.data) return mapSnippet(snippetRes.data as RawSnippetRow);
    if (promptRes.data) return mapPrompt(promptRes.data as RawPromptRow);
    return null;
  }

  const term = sanitizeSearchTerm(query.replace(/-/g, " "));
  if (!term) return null;

  const [bundleRes, snippetRes, promptRes] = await Promise.all([
    supabase.from("skill_bundles").select("*").ilike("title", `%${term}%`).limit(1),
    supabase.from("snippets").select("*").ilike("title", `%${term}%`).limit(1),
    supabase.from("prompts").select("*").ilike("title", `%${term}%`).limit(1),
  ]);

  if (bundleRes.data?.[0]) return mapBundle(bundleRes.data[0] as RawBundleRow);
  if (snippetRes.data?.[0]) return mapSnippet(snippetRes.data[0] as RawSnippetRow);
  if (promptRes.data?.[0]) return mapPrompt(promptRes.data[0] as RawPromptRow);

  const fuzzyLocal = localPackages.find((pkg) => matchesQuery(pkg, term));
  return fuzzyLocal ?? null;
}

/**
 * Searches across curated Git-backed packages, skill_bundles, snippets, and prompts.
 */
export async function searchRegistryPackages(
  rawQuery: string,
  limit = 10
): Promise<RegistryPackage[]> {
  const term = sanitizeSearchTerm(rawQuery);
  if (!term) return [];

  const localMatches = loadLocalRegistryPackages().filter((pkg) =>
    matchesQuery(pkg, term)
  );

  if (!isSupabaseConfigured) {
    return localMatches.slice(0, limit);
  }

  const perTable = Math.max(1, Math.min(limit, 20));
  const supabase = createSupabasePublic();

  const [bundlesRes, snippetsRes, promptsRes] = await Promise.all([
    supabase.from("skill_bundles").select("*").ilike("title", `%${term}%`).limit(perTable),
    supabase
      .from("snippets")
      .select("*")
      .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
      .limit(perTable),
    supabase
      .from("prompts")
      .select("*")
      .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
      .limit(perTable),
  ]);

  const seen = new Set<string>(localMatches.map((p) => p.slug));
  const dbPackages: RegistryPackage[] = [
    ...((bundlesRes.data ?? []) as RawBundleRow[]).map(mapBundle),
    ...((snippetsRes.data ?? []) as RawSnippetRow[]).map(mapSnippet),
    ...((promptsRes.data ?? []) as RawPromptRow[]).map(mapPrompt),
  ].filter((pkg) => {
    if (seen.has(pkg.slug)) return false;
    seen.add(pkg.slug);
    return true;
  });

  return [...localMatches, ...dbPackages].slice(0, limit);
}

/**
 * Returns curated Git-backed + top Supabase packages for discovery endpoints like /llms.txt.
 */
export async function listFeaturedRegistryPackages(
  limitPerTable = 10
): Promise<RegistryPackage[]> {
  const localPackages = loadLocalRegistryPackages();

  if (!isSupabaseConfigured) {
    return localPackages;
  }

  const supabase = createSupabasePublic();

  const [bundlesRes, snippetsRes, promptsRes] = await Promise.all([
    supabase
      .from("skill_bundles")
      .select("*")
      .order("votes", { ascending: false })
      .limit(limitPerTable),
    supabase
      .from("snippets")
      .select("*")
      .order("votes", { ascending: false })
      .limit(limitPerTable),
    supabase
      .from("prompts")
      .select("*")
      .order("votes", { ascending: false })
      .limit(limitPerTable),
  ]);

  const seen = new Set<string>(localPackages.map((p) => p.slug));
  const dbPackages: RegistryPackage[] = [
    ...((bundlesRes.data ?? []) as RawBundleRow[]).map(mapBundle),
    ...((snippetsRes.data ?? []) as RawSnippetRow[]).map(mapSnippet),
    ...((promptsRes.data ?? []) as RawPromptRow[]).map(mapPrompt),
  ].filter((pkg) => {
    if (seen.has(pkg.slug)) return false;
    seen.add(pkg.slug);
    return true;
  });

  return [...localPackages, ...dbPackages];
}

/**
 * Atomically increments used_count via service_role RPC when applicable.
 */
export async function incrementPackageUsage(pkg: RegistryPackage): Promise<void> {
  if (pkg.source_table === "skill_bundles" || pkg.source_table === "registry") return;
  const admin = createSupabaseAdmin();
  if (!admin) return;
  const itemType = pkg.source_table === "snippets" ? "snippet" : "prompt";
  const { error } = await admin.rpc("increment_used_count", {
    item_id: pkg.id,
    item_type: itemType,
  });
  if (error) {
    console.error("increment_used_count failed:", error);
  }
}
