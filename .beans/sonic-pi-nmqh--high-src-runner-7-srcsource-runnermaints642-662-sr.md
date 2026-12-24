---
# sonic-pi-nmqh
title: 'HIGH src-runner #7: src/source-runner/main.ts:642, 662; src/source-runner/osc-handlers.ts:256 — Evidence: this.shutdow'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:07Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #7)

**Location:** src/source-runner/main.ts:642, 662; src/source-runner/osc-handlers.ts:256
**Severity:** HIGH

Evidence: `this.shutdownReported = false` is set only inside `shutdownManagedDaemon`, then `consumeShutdownReport()` sets it true; a newly booted generation never re-arms it, so its later `/exited` push or `daemonDied` gets `false` and never fires `onServerState.fire('stopped')`. Fix: re-arm the one-shot shutdown report when a fresh generation starts.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
