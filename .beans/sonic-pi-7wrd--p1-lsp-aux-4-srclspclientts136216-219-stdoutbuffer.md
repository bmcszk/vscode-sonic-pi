---
# sonic-pi-7wrd
title: 'P1 lsp-aux #4: `src/lsp/client.ts:136,216-219` — stdoutBuffer is never reset per spawn and stdout data is not filtered'
status: in-progress
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:01:07Z
parent: sonic-pi-on6u
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #4)

**Location:** `src/lsp/client.ts:136,216-219`
**Severity:** P1

`stdoutBuffer` is never reset per spawn and `stdout` `data` is not filtered by server identity (unlike `onServerExit`, `client.ts:263`): a half-received frame from the dying process survives into the respawn's stream; if its `Content-Length` exceeds what follows, `client.ts:229` breaks forever and all new replies are wedged behind stale bytes. **Fix:** reset `stdoutBuffer = Buffer.alloc(0)` next to `lastStderr = ''` and bind the `data` handler with `if (this.server === server)`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev
