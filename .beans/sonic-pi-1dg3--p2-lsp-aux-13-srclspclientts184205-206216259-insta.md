---
# sonic-pi-1dg3
title: 'P2 lsp-aux #13: `src/lsp/client.ts:184,205-206,216,259` — Instance fields (capabilityWarningLogged, pendingReplies, ne'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #13)

**Location:** `src/lsp/client.ts:184,205-206,216,259`
**Severity:** P2

Instance fields (`capabilityWarningLogged`, `pendingReplies`, `nextRequestId`, `stdoutBuffer`, `lastStderr`) are declared between methods mid-file, against the File structure rule (fields with the class). **Fix:** hoist them to the field block at the top of `LspClient`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
