---
# sonic-pi-5unv
title: 'LOW src-runner #45: src/source-runner/run-on-save.ts:13-35 — Evidence: documentCanAutoRunOnSave and runDocumentWholeFi'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #45)

**Location:** src/source-runner/run-on-save.ts:13-35
**Severity:** LOW

Evidence: `documentCanAutoRunOnSave` and `runDocumentWholeFileOnSave` each exist only to be called once by `shouldAutoRunOnSave`, splitting a five-line decision across three functions. Fix: collapse to one `shouldAutoRunOnSave` with the early-outs inline.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
