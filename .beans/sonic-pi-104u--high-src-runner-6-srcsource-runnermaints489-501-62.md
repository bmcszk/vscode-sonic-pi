---
# sonic-pi-104u
title: 'HIGH src-runner #6: src/source-runner/main.ts:489-501, 625-636, 719-720 — Evidence: daemonDied clears only liveJobs/pe'
status: draft
type: task
created_at: 2026-12-21T22:31:07Z
updated_at: 2026-12-21T22:31:07Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #6)

**Location:** src/source-runner/main.ts:489-501, 625-636, 719-720
**Severity:** HIGH

Evidence: `daemonDied` clears only `liveJobs`/`pendingRunCells`/queue, `reportDaemonRetired` omits `liveJobs`/`announcedRuns`/`endedRuns`/`pendingRunCells`, and `takeOverConnection` resets neither — a fresh generation reuses job ids, so stale `announcedRuns` suppresses `onRunStarted` (osc-handlers.ts:200), stale `runtimeReady` swallows `/spider/ready` (osc-handlers.ts:236), and auto-start flags plus daemon/cue sockets stay stale. Fix: one shared generation-reset helper clearing maps/sets/flags and disposing daemon/cue senders.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md
