---
# sonic-pi-bsl7
title: 'HIGH src-runner #10: src/source-runner/osc-handlers.ts:246-257 — Evidence: host.liveJobs.clear(); host.announcedRuns.c'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #10)

**Location:** src/source-runner/osc-handlers.ts:246-257
**Severity:** HIGH

Evidence: `host.liveJobs.clear(); host.announcedRuns.clear(); host.endedRuns.clear(); ... if (host.consumeShutdownReport()) host.onServerState.fire('stopped')` — unlike `/runs/all-completed`, no `onRunEnded` fires for open jobs, and the host has no hook to clear the keep-alive timer/socket, so live-run consumers never learn jobs ended and keep-alive keeps pinging after runtime exit. Fix: fire `onRunEnded` for the open set before clearing and route keep-alive teardown through the host.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
