---
# sonic-pi-xnk8
title: 'LOW src-runner #47: src/source-runner/extension.ts:380-396 — Evidence: runFileCode reimplements whole-file block split'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #47)

**Location:** src/source-runner/extension.ts:380-396
**Severity:** LOW

Evidence: `runFileCode` reimplements whole-file block splitting (`cellBlocksOf`, padding, per-block loop) that already lives in `run-cells.ts:wholeFileBlocks`/`main.ts:runCode` — a second implementation with different semantics (findings 2-3). Fix: reduce `runFileCode` to the notebook-map/dock bookkeeping plus one `main.runCode(code)` call.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
