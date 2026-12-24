---
# sonic-pi-l38a
title: 'P1 ui-files #7: `src/notebook.ts:393-399` — onCancellationRequested runs this.runScript(silenceScript(...), true) whic'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T01:35:25Z
parent: sonic-pi-on6u
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #7)

**Location:** `src/notebook.ts:393-399`
**Severity:** P1

`onCancellationRequested` runs `this.runScript(silenceScript(...), true)` which calls `runScript(script, cells)` on the runner and enqueues a `pending` resolver; the daemon's `/run/started` for that stop-script then consumes the *oldest* pending entry via `executions.startRun` (`notebook.ts:152-155`), mis-attributing job ids when a real run is queued behind it — fix: register the cancellation resolver with an empty `cells` and have `startRun` skip entries flagged as cancellations, or don't route cancellations through `RunResolvers`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev

## Proof of Work

- RED (worker, 2026-12-24T01:31:18Z): job 5 belongs to the real run - [] vs ['real-cell'] (cancellation resolver consumed the oldest pending slot).
- Fix (60b3b95, parent-reviewed + gates re-run): RunResolvers.addPending flags cancellation entries; startRun skips flagged entries and maps the real run to its own cells.
- Parent verification on c827ee2 tip: battery 63/63, lint/tsc/format clean.
- Residual: none.
