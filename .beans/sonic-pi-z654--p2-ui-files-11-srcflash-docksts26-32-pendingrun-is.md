---
# sonic-pi-z654
title: 'P2 ui-files #11: `src/flash-docks.ts:26-32` — pendingRun is a single slot: two file runs sent back-to-back before the '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #11)

**Location:** `src/flash-docks.ts:26-32`
**Severity:** P2

`pendingRun` is a single slot: two file runs sent back-to-back before the daemon's first `/run/started` overwrite the first dock silently — fix: make `pendingRun` a FIFO queue (`pendingRuns: FlashDock[]`, shift on `runStarted`), matching `RunResolvers.pending`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
