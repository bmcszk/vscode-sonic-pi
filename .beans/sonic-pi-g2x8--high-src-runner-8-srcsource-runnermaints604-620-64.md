---
# sonic-pi-g2x8
title: 'HIGH src-runner #8: src/source-runner/main.ts:604, 620, 646, 695-699 — Evidence: reportDaemonRetired() is called insid'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:07Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #8)

**Location:** src/source-runner/main.ts:604, 620, 646, 695-699
**Severity:** HIGH

Evidence: `reportDaemonRetired()` is called inside `shutdownManagedDaemon` and again by `restartServer`/`stopServer`; the second call executes `this.portsInitialized = new Promise(...)` in `resetSendQueue`, orphaning the promise created before the graceful wait, so sends queued during the wait (user Play mid-restart) are lost. Fix: retire/reset exactly once per shutdown.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
