---
# sonic-pi-cc9c
title: 'LOW src-runner #30: src/source-runner/main.ts:648-650 — Evidence: setTimeout(resolve, Main.GRACEFUL_EXIT_DEADLINE_MS).'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #30)

**Location:** src/source-runner/main.ts:648-650
**Severity:** LOW

Evidence: `setTimeout(resolve, Main.GRACEFUL_EXIT_DEADLINE_MS).unref()` — the deadline timer is not cleared when the daemon exits before 2s, leaving an armed timer/closure for the remainder of the window. Fix: store the timeout and clear it when the `exit` event wins the race.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
