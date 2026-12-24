---
# sonic-pi-1yp5
title: 'MEDIUM src-runner #28: src/attach.ts:78-86 — Evidence: lastPort = portMatches[portMatches.length - 1] and lastToken = '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #28)

**Location:** src/attach.ts:78-86
**Severity:** MEDIUM

Evidence: `lastPort = portMatches[portMatches.length - 1]` and `lastToken = tokenMatches[tokenMatches.length - 1]` are taken independently — a log with a newer ports line whose Token line has not landed yet pairs the new daemon port with the previous generation's token, so `/daemon/exit` fails token validation. Fix: pair port and token from the same boot record/generation.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
