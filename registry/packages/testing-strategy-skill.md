---
slug: testing-strategy-skill
title: Focused Automated Testing Skill
type: skill
version: 1.0.0
description: Practical workflow for writing fast, deterministic unit tests that verify behavior rather than implementation details.
tags: [testing, jest, quality, skill]
---

# Focused Automated Testing Skill

1. Identify the highest-risk logic: pure business rules, parsers, security checks, and state transitions.
2. Write small, deterministic unit tests covering:
   - The happy path
   - Boundary values (empty, max, malformed input)
   - Security / failure cases (must fail loudly, not silently)
3. Avoid mocking the unit under test; keep fixtures minimal and readable.
4. Run the targeted test suite first, then run type-checking (`tsc --noEmit`).
5. Never skip or weaken a failing assertion just to make the suite pass.
