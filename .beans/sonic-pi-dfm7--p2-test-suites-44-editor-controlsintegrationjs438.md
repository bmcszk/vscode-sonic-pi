---
# sonic-pi-dfm7
title: 'P2 test-suites #4.4: `editor-controls.integration.js:438-441` "mute and unmute without error" asserts nothing observab'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:15Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #4.4)

**Location:** `editor-controls.integration.js:438-441` "mute and unmute without error" asserts nothing observable.
**Severity:** P2

Evidence: two `executeCommand` calls, no assertion. It passes if both commands are no-ops.
Fix: delete it — `:163-243` and `:245-341` already cover mute/unmute with wire assertions.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
