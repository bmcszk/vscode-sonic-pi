---
# sonic-pi-4uja
title: 'P2 ui-files #3: `src/device-ports.ts:131` — if (deviceItems.length === 0) await notify(...) shows the empty message an'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:57Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #3)

**Location:** `src/device-ports.ts:131`
**Severity:** P2

`if (deviceItems.length === 0) await notify(...)` shows the empty message *and still opens* the pick with only Refresh; fine as a choice, but the `await` blocks the picker on the toast's dismissal — fix: `void notify(...)` or return after the message.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
