---
# sonic-pi-yy8l
title: 'MEDIUM src-runner #16: src/source-runner/main.ts:257-272 — Evidence: if (!customExtension) { void vscode.window.showEr'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #16)

**Location:** src/source-runner/main.ts:257-272
**Severity:** MEDIUM

Evidence: `if (!customExtension) { void vscode.window.showErrorMessage('Launch is set to custom, but custom extension is empty.', ...)` sits inside the per-editor `for` loop — every visible-editors change shows the error once per open editor. Fix: validate the custom extension once outside the loop and return early.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
