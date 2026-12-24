---
# sonic-pi-gr9v
title: 'MEDIUM src-runner #18: src/source-runner/osc-handlers.ts:82-84 — Evidence: if (error.code === ''EADDRINUSE'') onReplyPor'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #18)

**Location:** src/source-runner/osc-handlers.ts:82-84
**Severity:** MEDIUM

Evidence: `if (error.code === 'EADDRINUSE') onReplyPortTaken(host)` — receiver bind errors other than EADDRINUSE are swallowed with no log and no failure state (`receiving` may stay true forever). Fix: log and fire `onReceiverFailed` for other receiver errors.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
