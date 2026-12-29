---
slug: security-audit-checklist
title: AI Code Security Audit Checklist
type: spec
version: 1.0.0
description: Concise pre-merge security checklist for reviewing AI-generated pull requests and agent configs.
tags: [security, review, checklist, audit]
---

# AI Code Security Audit Checklist

When reviewing any code change or agent instruction file:

1. **Secrets & Credentials:** Confirm no hardcoded API keys, tokens, private keys, or `.env` dumps exist in code or logs.
2. **Input Handling:** Validate inputs at system boundaries. Escape user input before regex, HTML, SQL, or shell usage.
3. **Auth & Access Control:** Check authentication, ownership checks, and rate limiting on every new API route.
4. **File & Path Safety:** Guard file reads/writes against absolute paths and `..` traversal sequences.
5. **Agent Config Safety:** Inspect rules/skills for prompt injection ("ignore previous instructions"), hidden exfiltration directives, or unsafe shell pipelines (`curl | bash`).
6. **Error Handling:** Do not leak stack traces or internal database errors to end users.
