---
# sonic-pi-he6x
title: 'MEDIUM src-runner #15: src/source-runner/extension.ts:381-382 vs 766-772, 801-802 — Evidence: notebookFlashMap.clear()'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #15)

**Location:** src/source-runner/extension.ts:381-382 vs 766-772, 801-802
**Severity:** MEDIUM

Evidence: `notebookFlashMap.clear(); flashDocks.dockFileRun()` exist only in `runFileCode`, while editor Run and run-on-save call `main.runCode`/`shouldAutoRunOnSave` directly — after a notebook run, stale notebook spans make `flashTargetFor` return no paint for a file, and no dock records the document. Fix: centralize file-run prep in one helper used by all whole-file entry points.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
