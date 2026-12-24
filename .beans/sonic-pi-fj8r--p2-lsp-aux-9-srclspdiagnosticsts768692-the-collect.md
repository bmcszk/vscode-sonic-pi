---
# sonic-pi-fj8r
title: 'P2 lsp-aux #9: `src/lsp/diagnostics.ts:76,86,92` — The collection is created in the constructor but only disposed via '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #9)

**Location:** `src/lsp/diagnostics.ts:76,86,92`
**Severity:** P2

The collection is created in the constructor but only disposed via a subscription pushed in `start()`; if the LSP never becomes ready the `DiagnosticCollection` leaks past deactivation. **Fix:** dispose the collection in `dispose()`, not through `start()`'s subscriptions.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
