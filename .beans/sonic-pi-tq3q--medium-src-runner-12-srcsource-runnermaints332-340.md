---
# sonic-pi-tq3q
title: 'MEDIUM src-runner #12: src/source-runner/main.ts:332-340, 539 — Evidence: this.daemonProcess = ruby_server is set befo'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #12)

**Location:** src/source-runner/main.ts:332-340, 539
**Severity:** MEDIUM

Evidence: `this.daemonProcess = ruby_server` is set before boot validation and the `startServer` catch only does `this.serverStarted = false` — a boot that fails after spawn (bad stdout line, later spawn error) leaks the detached daemon and leaves `daemonProcess` stale, so the next Play spawns a second daemon. Fix: kill/clear `daemonProcess` on failed boot.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
