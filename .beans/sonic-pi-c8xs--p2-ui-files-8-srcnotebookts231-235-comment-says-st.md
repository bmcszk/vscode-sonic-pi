---
# sonic-pi-c8xs
title: 'P2 ui-files #8: `src/notebook.ts:231-235` — comment says "stopping one cell stops the whole session''s jobs", but the h'
status: draft
type: task
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-21T22:31:11Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #8)

**Location:** `src/notebook.ts:231-235`
**Severity:** P2

comment says "stopping one cell stops the whole session's jobs", but the handler below it stops only the interrupted cells (`stopCellByKeys`); the comment is now false and contradicts the remediated behavior — fix: delete the last two sentences of the comment.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md
