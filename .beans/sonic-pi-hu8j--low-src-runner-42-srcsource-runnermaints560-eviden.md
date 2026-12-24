---
# sonic-pi-hu8j
title: 'LOW src-runner #42: src/source-runner/main.ts:560 — Evidence: resolve() // Assume stuff is ok instantly.... — vague na'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #42)

**Location:** src/source-runner/main.ts:560
**Severity:** LOW

Evidence: `resolve() // Assume stuff is ok instantly....` — vague narration restating the branch instead of recording a contract (e.g. boot promise resolves on the ports line, not on daemon readiness). Fix: replace with a contract line or delete.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
