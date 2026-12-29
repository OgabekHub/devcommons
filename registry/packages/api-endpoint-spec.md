---
slug: api-endpoint-spec
title: Minimal REST API Endpoint Spec
type: spec
version: 1.0.0
description: Consistent contract checklist for designing versioned, rate-limited, agent-friendly HTTP endpoints.
tags: [api, rest, spec, backend]
---

# Minimal REST API Endpoint Spec

Every new HTTP endpoint must define:

- **Method & Path:** Versioned path (e.g. `/api/v1/<resource>`).
- **Auth & Rate Limit:** Explicit authentication requirement and per-IP/user rate limit.
- **Request Validation:** Required vs optional fields, size limits, and `400` response format on invalid input.
- **Success Response:** Deterministic JSON schema (never silently return demo fallback data when a record is missing).
- **Error Responses:** Accurate HTTP status codes (`400`, `401`, `403`, `404`, `429`, `500`) with safe, user-facing messages.
- **Tests:** Cover happy path, invalid input, missing resource (`404`), and unauthorized access.
