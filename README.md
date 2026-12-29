<div align="center">
  <img src="public/new-logo.png" alt="DevCommons Logo" width="112" height="112">
  <h1 align="center">DevCommons</h1>
  <p align="center">
    <strong>The Open-Source Registry for Verified AI Agent Skills, Rules &amp; Specs</strong><br>
    <em>Write once. Audit automatically. Install into any AI coding agent via CLI or MCP.</em>
  </p>

  <p align="center">
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="MIT License"></a>
    <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-14-black?logo=next.js" alt="Next.js"></a>
    <a href="https://supabase.com"><img src="https://img.shields.io/badge/Supabase-Postgres%20%26%20Auth-3ECF8E?logo=supabase" alt="Supabase"></a>
    <a href="PLAN.md"><img src="https://img.shields.io/badge/Status-Open%20Source-10b981" alt="Open Source"></a>
  </p>
</div>

---

## Why DevCommons?

As AI coding agents take over boilerplate generation, developers no longer struggle to find code snippets — they struggle with **fragmented, unverified AI context** across tools (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/*.mdc`, `.windsurf/rules/*.md`, `SKILL.md`).

DevCommons solves this with a **future-proof, tool-agnostic registry**:

- **Canonical Package Format + Adapters** (`src/lib/registry/adapters.ts`): store knowledge once and render for any AI tool or future agent format.
- **Standard MCP JSON-RPC 2.0 Server** (`/api/v1/mcp`): supports `initialize`, `ping`, `tools/list`, and `tools/call` with `devcommons_search`, `devcommons_pull`, `devcommons_audit`, and `devcommons_list_targets`.
- **Universal CLI** (`packages/cli`): install into one or multiple IDE/agent targets with built-in path traversal protection.
- **Automated Security Scanner & Token Footprint** (`src/lib/registry/scanner.ts`): checks for prompt injection, secret leakage, dangerous shell commands, and estimates token budget (`compact` / `medium` / `heavy`).
- **Agent-First Discovery** (`/llms.txt`): machine-readable index with safety status and token tiers.

---

## Quick Usage

### CLI
```bash
# List supported target adapters
devcommons targets

# Search the registry
devcommons search "nextjs rls"

# Install into one or multiple AI tool formats
devcommons add nextjs-rls --target agents,claude,cursor
```

### Supported Targets
| Target ID | Output Path | Purpose |
|:---|:---|:---|
| `agents` | `AGENTS.md` | Universal open instruction file |
| `claude` | `CLAUDE.md` | Claude Code project instructions |
| `cursor` | `.cursor/rules/<slug>.mdc` | Cursor scoped rules with YAML frontmatter |
| `windsurf` | `.windsurf/rules/<slug>.md` | Windsurf project rules |
| `skill` | `.agents/skills/<slug>/SKILL.md` | Portable Agent Skill package |
| `raw` | Original filename(s) | Unwrapped package files |

### MCP Endpoint
- `GET /api/v1/mcp` — server info, tools, and supported targets
- `POST /api/v1/mcp` — standard JSON-RPC 2.0 endpoint

---

## Contributing Packages (PR-First)

Curated, portable starter packages live under [`registry/packages/`](registry/packages/). See [`registry/README.md`](registry/README.md) to submit a new skill, rule, or spec via Pull Request.

See [`PLAN.md`](PLAN.md) for the multi-year architecture roadmap and progress checklist.

---

## Local Development

```bash
npm install
cp .env.example .env.local # configure Supabase credentials
npm run dev
```

Verify types and tests:
```bash
npx tsc --noEmit
npm test
```

## License

MIT License — 100% Free & Open Source.
