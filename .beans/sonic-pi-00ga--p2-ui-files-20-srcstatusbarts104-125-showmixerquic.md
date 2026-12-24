---
# sonic-pi-00ga
title: 'P2 ui-files #20: `src/statusbar.ts:104-125` — showMixerQuickPick re-derives defaults after the pick; rememberVolume is'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #20)

**Location:** `src/statusbar.ts:104-125`
**Severity:** P2

`showMixerQuickPick` re-derives `defaults` after the pick; `rememberVolume` is a one-line field setter promoted to an arrow property — fix: inline `{ lastSetPercent: this.lastSetVolume, onVolumeSet: (p) => (this.lastSetVolume = p) }` and drop the property.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
