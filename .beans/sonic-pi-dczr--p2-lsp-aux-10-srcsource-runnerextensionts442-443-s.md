---
# sonic-pi-dczr
title: 'P2 lsp-aux #10: `src/source-runner/extension.ts:442-443` + `src/lsp/shared-client.ts:119` — ensureLspClient is called '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #10)

**Location:** `src/source-runner/extension.ts:442-443` + `src/lsp/shared-client.ts:119`
**Severity:** P2

`ensureLspClient` is called by both registrars; the `started` flag stops the double boot but not the second `onDidOpenTextDocument` subscription and document replay. **Fix:** guard the subscription with the same `started` flag (or a `bootStrapped` flag).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
