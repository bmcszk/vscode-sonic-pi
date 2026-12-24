---
# sonic-pi-5yxc
title: 'LOW src-runner #43: src/source-runner/main.ts:399-405 — Evidence: inside if (route) return undefined, the code still h'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #43)

**Location:** src/source-runner/main.ts:399-405
**Severity:** LOW

Evidence: inside `if (route) return undefined`, the code still has `route === undefined ? 'Adopted ... carried no daemon port ...' : 'Adopted ... no daemon port is known: ...'` — the `:` branch is unreachable dead code and duplicates the same message. Fix: log the single message unconditionally and delete the ternary.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
