# DevCommons Curated Starter Registry

All packages in `registry/packages/` are plain, portable Markdown files with YAML frontmatter — zero vendor lock-in.

## Submitting a Package via PR

1. Copy any existing file in `registry/packages/`.
2. Fill in the frontmatter:
   ```yaml
   ---
   slug: your-package-slug
   title: Short Clear Title
   type: rule # skill | rule | spec | workflow
   version: 1.0.0
   description: One-sentence description of what this package helps agents do.
   tags: [topic, framework]
   ---
   ```
3. Keep instructions concise, actionable, and free of hardcoded secrets or dangerous shell commands.
4. Open a Pull Request!
