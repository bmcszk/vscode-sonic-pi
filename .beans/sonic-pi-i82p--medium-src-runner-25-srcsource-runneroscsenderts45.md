---
# sonic-pi-i82p
title: 'MEDIUM src-runner #25: src/source-runner/oscsender.ts:45-49; src/source-runner/main.ts:689-692 — Evidence: this.socket'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #25)

**Location:** src/source-runner/oscsender.ts:45-49; src/source-runner/main.ts:689-692
**Severity:** MEDIUM

Evidence: `this.socket.on('error', (error) => { for (const handler of this.errorHandlers) handler(error) })` with `armSendQueue` creating `new OscSender(port)` and registering no `onError` — socket errors on the run-code sender are silently swallowed (no log, no user feedback). Fix: attach an error handler that logs/surfaces unexpected socket errors.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
