---
# sonic-pi-hopl
title: 'P2 lsp-aux #5: `src/lsp/client.ts:312-320` — If ''exit'' already fired before dispose() runs (the ''close'' that clears th'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #5)

**Location:** `src/lsp/client.ts:312-320`
**Severity:** P2

If `'exit'` already fired before `dispose()` runs (the `'close'` that clears `this.server` arrives after stdio closes), both `server.once('exit', done)` attaches miss and the `SIGKILL` fallback re-attaches a listener that never fires: `dispose()` hangs forever. **Fix:** return early when `server.exitCode !== null || server.signalCode !== null`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
