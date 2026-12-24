---
# sonic-pi-dlvp
title: 'LOW src-runner #44: src/source-runner/main.ts:59-67, 219-229, 431-433 — Evidence: samplePath, spUserTmpPath, serverErr'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #44)

**Location:** src/source-runner/main.ts:59-67, 219-229, 431-433
**Severity:** LOW

Evidence: `samplePath`, `spUserTmpPath`, `serverErrorLogPath`, `serverOutputLogPath`, `guiLogPath`, `processLogPath`, `scsynthLogPath` are assigned in `initializePaths()` and never read anywhere; `cueLog(str: string)` is never called. Fix: delete the unused path fields/assignments and the `cueLog` method.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
