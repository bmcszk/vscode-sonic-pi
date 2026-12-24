---
# sonic-pi-k6wp
title: 'HIGH src-runner #9: src/source-runner/extension.ts:411-421, 461-464 — Evidence: main.onServerRestart.event(() => { mut'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #9)

**Location:** src/source-runner/extension.ts:411-421, 461-464
**Severity:** HIGH

Evidence: `main.onServerRestart.event(() => { muteRegistry.clear(); liveRuns.clear(); flashDocks.clear(); ... })` is the only cleanup hook, but `daemonDied` (main.ts:489), `stopServer` (main.ts:613), and `/exited` (osc-handlers.ts:246) never fire it — stale stop-cell lenses, muted titles, badges, playing lines and docks remain after the server dies or stops. Fix: clear client-side run/mute/badge state on a shared generation-ended signal emitted by all paths.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
