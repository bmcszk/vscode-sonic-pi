---
# sonic-pi-tlxg
title: 'MEDIUM src-runner #23: src/source-runner/main.ts:709-710 — Evidence: const sender = new OscSender(route.daemonPort); s'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #23)

**Location:** src/source-runner/main.ts:709-710
**Severity:** MEDIUM

Evidence: `const sender = new OscSender(route.daemonPort); sender.send(new OSC.Message('/daemon/exit', route.token))` — `takeOverConnection` never calls `sender.dispose()`, leaking a bound dgram socket on every takeover. Fix: dispose the sender after delivery.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
