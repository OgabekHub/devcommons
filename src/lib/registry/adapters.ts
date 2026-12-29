import type {
  RegistryFile,
  RegistryPackage,
  RegistryTarget,
  TargetAdapterInfo,
} from "./types";

/**
 * Single source of truth for supported AI tool / IDE output adapters.
 * Adding support for a future AI coding tool only requires adding an entry
 * here and a matching branch in `renderPackageForTarget`.
 */
export const TARGET_ADAPTERS: TargetAdapterInfo[] = [
  {
    id: "agents",
    label: "AGENTS.md",
    description: "Universal open instruction file used by Codex, OpenAI, and multi-agent tools.",
    defaultPath: "AGENTS.md",
  },
  {
    id: "claude",
    label: "CLAUDE.md",
    description: "Project instruction file for Claude Code and Claude agents.",
    defaultPath: "CLAUDE.md",
  },
  {
    id: "cursor",
    label: "Cursor Rules (.mdc)",
    description: "Scoped rule file placed under .cursor/rules/<slug>.mdc.",
    defaultPath: ".cursor/rules/<slug>.mdc",
  },
  {
    id: "windsurf",
    label: "Windsurf Rules",
    description: "Project rule file placed under .windsurf/rules/<slug>.md.",
    defaultPath: ".windsurf/rules/<slug>.md",
  },
  {
    id: "skill",
    label: "Agent Skill (SKILL.md)",
    description: "Portable skill package placed under .agents/skills/<slug>/SKILL.md.",
    defaultPath: ".agents/skills/<slug>/SKILL.md",
  },
  {
    id: "raw",
    label: "Raw Files",
    description: "Original package files without wrapping frontmatter.",
    defaultPath: "<slug>.md | <slug>.<ext>",
  },
];

const VALID_TARGETS = new Set<RegistryTarget>(
  TARGET_ADAPTERS.map((adapter) => adapter.id)
);

export function isValidTarget(value: string): value is RegistryTarget {
  return VALID_TARGETS.has(value as RegistryTarget);
}

/**
 * Parses a comma-separated list of targets (e.g. "cursor,claude").
 * Falls back to ["raw"] when empty or missing.
 */
export function parseTargets(raw?: string | null): RegistryTarget[] {
  if (!raw || !raw.trim()) return ["raw"];
  const parts = raw
    .split(",")
    .map((p) => p.trim().toLowerCase())
    .filter(isValidTarget);

  return parts.length > 0 ? Array.from(new Set(parts)) : ["raw"];
}

function escapeYamlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\r?\n/g, " ").trim();
}

function formatPackageBody(pkg: RegistryPackage): string {
  if (pkg.files.length > 1) {
    const sections = pkg.files.map((file) => {
      const fence = file.role === "code" ? getFenceFromPath(file.path) : "markdown";
      return `## ${file.path}\n\n\`\`\`${fence}\n${file.content.trim()}\n\`\`\``;
    });
    return `# ${pkg.title}\n\n${pkg.description ? `${pkg.description}\n\n` : ""}${sections.join("\n\n")}\n`;
  }

  const trimmed = pkg.content.trim();
  if (pkg.type === "snippet") {
    const fence = pkg.language ? pkg.language.toLowerCase() : "";
    return `# ${pkg.title}\n\n${pkg.description ? `${pkg.description}\n\n` : ""}\`\`\`${fence}\n${trimmed}\n\`\`\`\n`;
  }

  return `# ${pkg.title}\n\n${pkg.description ? `> ${pkg.description}\n\n` : ""}${trimmed}\n`;
}

function getFenceFromPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".ts") || lower.endsWith(".tsx")) return "typescript";
  if (lower.endsWith(".js") || lower.endsWith(".jsx")) return "javascript";
  if (lower.endsWith(".py")) return "python";
  if (lower.endsWith(".sql")) return "sql";
  if (lower.endsWith(".json")) return "json";
  if (lower.endsWith(".go")) return "go";
  if (lower.endsWith(".rs")) return "rust";
  return "";
}

function formatMetaComment(pkg: RegistryPackage): string {
  return `<!-- Source: DevCommons (${pkg.slug}, v${pkg.version}, type=${pkg.type}) -->\n`;
}

export function renderPackageForTarget(
  pkg: RegistryPackage,
  target: RegistryTarget
): RegistryFile[] {
  switch (target) {
    case "agents":
      return [
        {
          path: "AGENTS.md",
          content: `${formatMetaComment(pkg)}${formatPackageBody(pkg)}`,
          role: "rule",
        },
      ];

    case "claude":
      return [
        {
          path: "CLAUDE.md",
          content: `${formatMetaComment(pkg)}${formatPackageBody(pkg)}`,
          role: "rule",
        },
      ];

    case "cursor": {
      const desc = escapeYamlString(pkg.description || pkg.title);
      const frontmatter = [
        "---",
        `description: "${desc}"`,
        `alwaysApply: false`,
        "---",
        "",
      ].join("\n");
      return [
        {
          path: `.cursor/rules/${pkg.slug}.mdc`,
          content: `${frontmatter}${formatMetaComment(pkg)}${formatPackageBody(pkg)}`,
          role: "rule",
        },
      ];
    }

    case "windsurf":
      return [
        {
          path: `.windsurf/rules/${pkg.slug}.md`,
          content: `${formatMetaComment(pkg)}${formatPackageBody(pkg)}`,
          role: "rule",
        },
      ];

    case "skill": {
      const desc = escapeYamlString(pkg.description || pkg.title);
      const frontmatter = [
        "---",
        `name: ${pkg.slug}`,
        `description: "${desc}"`,
        "---",
        "",
      ].join("\n");
      return [
        {
          path: `.agents/skills/${pkg.slug}/SKILL.md`,
          content: `${frontmatter}${formatMetaComment(pkg)}${formatPackageBody(pkg)}`,
          role: "rule",
        },
      ];
    }

    case "raw":
    default:
      return pkg.files.map((file) => ({ ...file }));
  }
}

export function renderPackageForTargets(
  pkg: RegistryPackage,
  targets: RegistryTarget[]
): RegistryFile[] {
  const byPath = new Map<string, RegistryFile>();
  for (const target of targets) {
    for (const file of renderPackageForTarget(pkg, target)) {
      byPath.set(file.path, file);
    }
  }
  return Array.from(byPath.values());
}
