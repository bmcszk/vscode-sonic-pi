---
# sonic-pi-dseh
title: 'LOW src-runner #41: src/source-runner/extension.ts:597, 775-776 — Evidence: line 597 // Cue Inspector: TreeView over t'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #41)

**Location:** src/source-runner/extension.ts:597, 775-776
**Severity:** LOW

Evidence: line 597 `// Cue Inspector: TreeView over the cue store` repeats line 595, and line 775 `// Register the editor commands. For now, run, stop and recording. Those should be enough for some initial fun...` is stale narration about the code below. Fix: delete both archaic/narrating comments.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
