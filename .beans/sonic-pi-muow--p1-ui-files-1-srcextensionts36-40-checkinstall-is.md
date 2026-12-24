---
# sonic-pi-muow
title: 'P1 ui-files #1: `src/extension.ts:36-40` — checkInstall is a stub that sets sonicPiInstalled true unconditionally and '
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T01:35:25Z
parent: sonic-pi-on6u
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #1)

**Location:** `src/extension.ts:36-40`
**Severity:** P1

`checkInstall` is a stub that sets `sonicPiInstalled` true unconditionally and reports "All Good!" — fix: call the runner's `checkSonicPiPath`/install probe and set the context key from its result (or delete the command).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev

## Proof of Work

- RED (worker, 2026-12-24T01:27:05Z): context key must follow probe result - ['sonicPiInstalled', true] vs expected false.
- Fix (f628f37, parent-reviewed diff + gates re-run): Main exposes the root check as a boolean probe (checkSonicPiPath); runner exports checkSonicPiInstall; extension.ts sets the context key from it and shows All Good! only when installed.
- Parent verification on c827ee2 tip: battery 63/63, lint 0, tsc clean, format clean.
- Residual: none.
