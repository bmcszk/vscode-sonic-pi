---
# sonic-pi-jjyv
title: 'LOW src-runner #48: src/source-runner/main.ts:604, 620, 646; 614, 626 — Evidence: reportDaemonRetired() is called both'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #48)

**Location:** src/source-runner/main.ts:604, 620, 646; 614, 626
**Severity:** LOW

Evidence: `reportDaemonRetired()` is called both inside `shutdownManagedDaemon` and again by its two callers, and `stopServer` calls `this.clearKeepAlive()` before `shutdownManagedDaemon` calls it again through `reportDaemonRetired` — redundant repeated teardown calls (and the root of finding 8). Fix: give shutdown one owner for retirement teardown and call it once.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
