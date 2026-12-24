---
# sonic-pi-dnce
title: 'P2 ui-files #15: `src/notebook.ts:281-299` — playCellFromURI mixes intent with mechanism (notebook lookup, server gate'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #15)

**Location:** `src/notebook.ts:281-299`
**Severity:** P2

`playCellFromURI` mixes intent with mechanism (notebook lookup, server gate, play, end) and is the only caller that throws; coding-rules "intent functions stay separate" — fix: extract `findCellByUri(cellUri)` and let the command own the error message (overlaps #6).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
