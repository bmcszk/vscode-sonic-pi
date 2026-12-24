---
# sonic-pi-am4c
title: 'P2 lsp-aux #15: `src/lsp/shared-client.ts:67` — Dead branch: classifyCapability (:51-56) never returns ''unavailable:no'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #15)

**Location:** `src/lsp/shared-client.ts:67`
**Severity:** P2

Dead branch: `classifyCapability` (`:51-56`) never returns `'unavailable:no-binary'`, so the `NO_BINARY_HINT` line in `settleCapability` is unreachable (the hint is shown directly at `:108`). **Fix:** delete the branch.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
