---
# sonic-pi-2nln
title: 'P2 ui-files #16: `src/notebook.ts:322, 371, 409` — the same workingCopies.get(...) ?? { executionHistory: new Map(), n'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #16)

**Location:** `src/notebook.ts:322, 371, 409`
**Severity:** P2

the same `workingCopies.get(...) ?? { executionHistory: new Map(), notebook }` preamble is copy-pasted three times — fix: one `workingCopyFor(notebook)` method (duplication rule).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
