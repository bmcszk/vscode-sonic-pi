---
# sonic-pi-tlap
title: 'MEDIUM src-runner #24: src/source-runner/main.ts:645-646, 699; src/source-runner/oscsender.ts:86-90 — Evidence: sender'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #24)

**Location:** src/source-runner/main.ts:645-646, 699; src/source-runner/oscsender.ts:86-90
**Severity:** MEDIUM

Evidence: `senders.exitGracefully(...)` followed immediately by `reportDaemonRetired()`/`resetSendQueue`, while `dispose()` does `this.pending = []; this.socket.close()` — if the queue socket has not finished connecting, the queued `/exit` datagram is discarded and shutdown degrades to the 2s SIGTERM fallback; `armSendQueue` also disposes its predecessor synchronously. Fix: flush pending datagrams / await connect before disposing.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
