---
slug: typescript-strict-rules
title: Strict TypeScript Engineering Rules
type: rule
version: 1.0.0
description: Guardrails for writing maintainable, null-safe TypeScript with zero `any` drift.
tags: [typescript, code-quality, architecture]
---

# Strict TypeScript Engineering Rules

- Avoid `any` and unsafe `as any` casts; model API responses and external inputs explicitly with interfaces or `unknown` + narrowing.
- Respect `noUncheckedIndexedAccess`: handle `undefined` when indexing arrays or records.
- Keep public function signatures explicitly typed and reuse shared domain types instead of duplicating inline shapes.
- Prefer discriminated unions over loosely typed optional flag bags.
- Always run `tsc --noEmit` before considering a change complete.
