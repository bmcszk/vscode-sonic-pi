---
# sonic-pi-4xvz
title: 'P1 ui-files #2: `src/cue-inspector.ts:11` (class), no `onDidChangeTreeData` — cues are added by cueStore.add (source-r'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T01:35:25Z
parent: sonic-pi-on6u
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #2)

**Location:** `src/cue-inspector.ts:11` (class), no `onDidChangeTreeData`
**Severity:** P1

cues are added by `cueStore.add` (`source-runner/extension.ts:607`) but the `TreeDataProvider` never fires a change, so the view shows `EMPTY_STATE` until an unrelated repaint — fix: give `CueStore` an `onChanged` callback and expose `onDidChangeTreeData` on the inspector (also fire on pause/resume/clear/filter).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev

## Proof of Work

- RED (worker, 2026-12-24T01:28:50Z): cue-store onChanged 0 !== 6; cue-inspector onDidChangeTreeData not a function.
- Fix (4470886, parent-reviewed + gates re-run): CueStore.onChanged fires on add/filter/pause/resume/clear; CueInspector exposes onDidChangeTreeData wired to it - the cue view repaints on every store change.
- Parent verification on c827ee2 tip: battery 63/63, lint/tsc/format clean.
- Residual: none.
