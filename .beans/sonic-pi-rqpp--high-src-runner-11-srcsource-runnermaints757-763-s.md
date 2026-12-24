---
# sonic-pi-rqpp
title: 'HIGH src-runner #11: src/source-runner/main.ts:757-763; src/source-runner/osc-handlers.ts:163-164; src/source-runner/r'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #11)

**Location:** src/source-runner/main.ts:757-763; src/source-runner/osc-handlers.ts:163-164; src/source-runner/run-cells.ts:14-16
**Severity:** HIGH

Evidence: `this.pendingRunCells = blocks.map((block) => block.cellKey)` while each per-block send passes `[block.cellKey]` as workspace; the eval fallback joins all pending keys onto the first `eval` job and clears them, so if the daemon reports `eval` for multiple per-block jobs only the first maps all keys and later jobs get literal `eval` (stop/mute broken); if it echoes cell keys, the eval/pending path is dead stale state. Fix: align sender and receiver on one model (drop `pendingRunCells`/eval fallback or bind keys per job).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
