---
# sonic-pi-e8ou
title: 'LOW src-runner #46: src/source-runner/run-cells.ts:28-32 — Evidence: WholeFileBlock.line is populated by wholeFileBloc'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #46)

**Location:** src/source-runner/run-cells.ts:28-32
**Severity:** LOW

Evidence: `WholeFileBlock.line` is populated by `wholeFileBlocks`/`settingsOnlyBlocks` but no caller reads it (`main.ts:755-763` uses only `cellKey`/`paddedCode`). Fix: drop the `line` field unless a consumer is planned in the same change.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
