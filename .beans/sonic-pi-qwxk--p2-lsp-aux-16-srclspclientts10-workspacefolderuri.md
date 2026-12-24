---
# sonic-pi-qwxk
title: 'P2 lsp-aux #16: `src/lsp/client.ts:10` — workspaceFolderUri: string is actually a filesystem path (used as cwd and in '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #16)

**Location:** `src/lsp/client.ts:10`
**Severity:** P2

`workspaceFolderUri: string` is actually a filesystem path (used as `cwd` and in `path.join` at `:140-141`). **Fix:** rename to `workspacePath`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
