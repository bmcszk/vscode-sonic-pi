---
# sonic-pi-4xvz
title: 'P1 ui-files #2: `src/cue-inspector.ts:11` (class), no `onDidChangeTreeData` — cues are added by cueStore.add (source-r'
status: in-progress
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T01:01:07Z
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
