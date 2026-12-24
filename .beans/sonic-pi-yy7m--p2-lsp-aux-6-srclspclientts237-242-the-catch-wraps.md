---
# sonic-pi-yy7m
title: 'P2 lsp-aux #6: `src/lsp/client.ts:237-242` — The catch wraps dispatchMessage too (a resolver exception is mislabeled "'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #6)

**Location:** `src/lsp/client.ts:237-242`
**Severity:** P2

The catch wraps `dispatchMessage` too (a resolver exception is mislabeled "malformed message") and `return`s instead of `continue`, leaving any further complete frames already in the buffer unprocessed until the next chunk. **Fix:** narrow the try to `JSON.parse`, `continue` after logging.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
