---
# sonic-pi-0yg5
title: 'MEDIUM src-runner #38: src/source-runner/extension.ts:131-133; src/source-runner/run-cells.ts:1-6 — Evidence: // A fil'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #38)

**Location:** src/source-runner/extension.ts:131-133; src/source-runner/run-cells.ts:1-6
**Severity:** MEDIUM

Evidence: `// A file run carries no workspace of its own - the daemon reports it under 'eval'.` and `// A whole-file run carries no workspace and the daemon reports it under its own default...` — contradicts main.ts:759-763, which now sends every block with a cell-key workspace; the comments and the `pendingRunCells` mechanism are stale. Fix: update or delete the workspace/eval narration once the per-block contract is settled.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
