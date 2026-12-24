---
# sonic-pi-2ywy
title: 'P2 ui-files #21: `src/cue-inspector.ts:14-65` — setFilter/getFilter/setPaused/isPaused/clear are five pass-throughs to'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:57Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #21)

**Location:** `src/cue-inspector.ts:14-65`
**Severity:** P2

`setFilter/getFilter/setPaused/isPaused/clear` are five pass-throughs to `CueStore`; the tree view could hold the store directly — fix: expose `readonly store` and delete the pass-throughs (callers in `source-runner/extension.ts:610-635` update mechanically).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
