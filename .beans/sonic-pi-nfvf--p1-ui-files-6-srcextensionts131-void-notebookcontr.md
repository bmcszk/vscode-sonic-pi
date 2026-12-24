---
# sonic-pi-nfvf
title: 'P1 ui-files #6: `src/extension.ts:131` — void notebookController.playCellFromURI(...) discards a promise that can reje'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T01:35:25Z
parent: sonic-pi-on6u
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #6)

**Location:** `src/extension.ts:131`
**Severity:** P1

`void notebookController.playCellFromURI(...)` discards a promise that can reject (`notebook.ts:293` throws for a never-played cell, the exact case the keybinding hits on first play), so the user gets an unhandled rejection instead of the message — fix: catch and `showErrorMessage`, or make `playCellFromURI` show the message and return instead of throwing.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev

## Proof of Work

- RED (worker, 2026-12-24T01:29:35Z): the first-play hint was shown to the user - unhandled promise discarded the rejection.
- Fix (ccba2e5, parent-reviewed + gates re-run): runCell awaits playCellFromURI and routes rejection through showErrorMessage; the test asserts zero unhandled rejections.
- Parent verification on c827ee2 tip: battery 63/63, lint/tsc/format clean.
- Residual: none.
