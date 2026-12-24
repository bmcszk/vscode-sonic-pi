---
# sonic-pi-3ewc
title: 'MEDIUM src-runner #21: src/source-runner/main.ts:107, 471-479 — Evidence: daemonSender.onError(() => { this.keepAliveF'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #21)

**Location:** src/source-runner/main.ts:107, 471-479
**Severity:** MEDIUM

Evidence: `daemonSender.onError(() => { this.keepAliveFailures++` with `this.keepAliveFailures = 0` only in `startKeepAlive`, despite the comment “Consecutive keepalive send errors” — errors are never reset by a successful ping, so three isolated hiccups over a session kill a healthy daemon. Fix: reset the counter on successful keep-alive sends or scope failures to a time window.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
