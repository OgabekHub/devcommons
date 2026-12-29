---
slug: nextjs-supabase-rls
title: Next.js + Supabase RLS Security Rules
type: rule
version: 1.0.0
description: Enforce strict Row Level Security, safe server/client boundaries, and validated API handlers in Next.js + Supabase apps.
tags: [nextjs, supabase, security, rls]
---

# Next.js + Supabase RLS Security Rules

- Enable Row Level Security (RLS) on every public table. Never leave `INSERT`, `UPDATE`, or `DELETE` open with `WITH CHECK (true)`.
- Keep `service_role` keys strictly inside server-only modules. Never expose them via `NEXT_PUBLIC_` env vars or client components.
- Validate all incoming API payloads and query parameters before passing them to Supabase.
- Derive authorization from `auth.uid()` inside RLS policies and server handlers — never trust client-sent `user_id` fields.
- Hash API keys with SHA-256 before storing or comparing against the database.
- Return `401` for unauthenticated requests, `403` for unauthorized access, and `404` for missing resources.
