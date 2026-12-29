# DevCommons — Long-Term Open-Source Plan

> **Vision:** 100% Free & Open-Source (MIT) — *"The Open Registry for Verified AI Agent Skills, Rules & Specs."*
> Built to evolve for 5+ years without being locked into any single IDE, model, or protocol.

## Core Architectural Principles

1. **Canonical Package Format + Adapter Pattern:**
   Core data is stored in a tool-agnostic `RegistryPackage` format. IDE/agent outputs (`AGENTS.md`, `CLAUDE.md`, `.cursor/rules/*.mdc`, `.windsurf/rules/*.md`, `.agents/skills/*/SKILL.md`, and future formats) are generated via small pluggable adapters in `src/lib/registry/adapters.ts`.
2. **Transport-Agnostic Core Service:**
   CLI, MCP Server, REST API, `llms.txt`, and future agent protocols are thin clients over `src/lib/registry/service.ts`.
3. **Backward Compatibility:**
   Existing Supabase tables (`snippets`, `prompts`, `skill_bundles`) remain intact while unified through the registry layer.
4. **Trust & Portability:**
   Every package is plain Markdown/JSON (zero lock-in) and designed to support automated security scanning, token footprint metadata, and versioning.

---

## Roadmap & Progress

### Phase 0 — Foundation (Canonical Spec & Adapters)
- [x] Save long-term plan (`PLAN.md`)
- [x] `src/lib/registry/types.ts` — canonical `RegistryPackage`, `RegistryTarget`, `RegistryFile`
- [x] `src/lib/registry/adapters.ts` — pluggable adapters (`agents`, `claude`, `cursor`, `windsurf`, `skill`, `raw`)
- [x] `src/lib/registry/service.ts` — unified Supabase lookup/search service across `skill_bundles`, `snippets`, `prompts`
- [x] `src/lib/registry/index.ts` — public barrel export

### Phase 1 — Real Distribution (DX & Agent-First)
- [x] `src/app/api/v1/mcp/route.ts` — standard MCP JSON-RPC 2.0 (`initialize`, `notifications/initialized`, `ping`, `tools/list`, `tools/call`)
- [x] `src/app/api/v1/cli/pull/route.ts` — canonical registry + `?target=...`, proper HTTP `404` (no fake demo fallback)
- [x] `src/app/llms.txt/route.ts` — dynamic machine-readable index for AI agents
- [x] `packages/cli/src/index.ts` — production default API (`https://devcommons.uz/api/v1/cli`), `add <id-or-slug> --target ...`, `targets`, `pull` alias

### Phase 2 — Trust & Quality Moat (Next)
- [x] Automated **Security Scanner** (prompt injection, secret access, dangerous shell commands)
- [x] **Token footprint** estimate & compatibility badges on every package
- [ ] Version history / diff and community *Works / Outdated* signals
- [x] Unit tests for `src/lib/registry/` (adapters, scanner, token estimator)

### Phase 3 — Open-Source Growth
- [x] Replace `Pricing` prominence with *"100% Free & Open Source / Contribute"* (`pricing/page.tsx`, `MarketingHeader.tsx`, `Sidebar.tsx`)
- [x] Update `README.md` to reflect the new Open Registry positioning (CLI, MCP, Security Scanner, `/llms.txt`)
- [x] Add GitHub-native starter registry packages under `registry/packages/` (`registry/README.md` + 5 curated packages)
- [x] Connect `registry/packages/` directly into Registry Service, CLI, MCP, and `/llms.txt` (`src/lib/registry/local.ts`)
- [x] Display Security Score & Token Footprint badges in UI (`TrustBadges.tsx` on snippet/prompt detail pages)
- [x] Remove temporary root scripts (`check_db.js`, `delete_orphans.js`, `fix_labels.js`, `test-prism.js`, `add_i18n.js`)
