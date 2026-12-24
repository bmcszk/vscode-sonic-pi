---
# sonic-pi-ofja
title: 'P2 ui-files #19: `src/cell-flash-map.ts:125-127` — module-level singleton notebookFlashMap is constructed in the modul'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #19)

**Location:** `src/cell-flash-map.ts:125-127`
**Severity:** P2

module-level singleton `notebookFlashMap` is constructed in the module *and* injected through `NotebookController`'s default parameter (`notebook.ts:201`); `extension.ts:98-107` passes it explicitly — fix: delete the default parameter so there is one construction site.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
