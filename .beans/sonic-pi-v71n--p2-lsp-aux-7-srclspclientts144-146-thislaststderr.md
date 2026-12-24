---
# sonic-pi-v71n
title: 'P2 lsp-aux #7: `src/lsp/client.ts:144-146` — this.lastStderr += chunk is unbounded for the lifetime of a spawn; a chat'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #7)

**Location:** `src/lsp/client.ts:144-146`
**Severity:** P2

`this.lastStderr += chunk` is unbounded for the lifetime of a spawn; a chatty ruby-lsp grows memory indefinitely. **Fix:** keep only the tail (e.g. slice to last 8 KB) — only `isBundlerMissingError` reads it.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
