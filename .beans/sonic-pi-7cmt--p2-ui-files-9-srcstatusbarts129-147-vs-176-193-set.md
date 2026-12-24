---
# sonic-pi-7cmt
title: 'P2 ui-files #9: `src/statusbar.ts:129-147` vs `176-193` — setLinkData and clearSessionBpm duplicate the label/tooltip/'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:57Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #9)

**Location:** `src/statusbar.ts:129-147` vs `176-193`
**Severity:** P2

`setLinkData` and `clearSessionBpm` duplicate the label/tooltip/show block verbatim (12 lines); also `linkItem.hide()` on `label === undefined` skips `renderTempoTooltip`, leaving a stale tooltip if a tempo was previously shown and later peers cleared — fix: extract `renderLink()` used by both, and clear the tooltip in the hide branch.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
