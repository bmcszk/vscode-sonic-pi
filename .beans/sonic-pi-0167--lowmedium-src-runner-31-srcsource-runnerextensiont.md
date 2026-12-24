---
# sonic-pi-0167
title: 'LOW/MEDIUM src-runner #31: src/source-runner/extension.ts:370, 835-848 — Evidence: let isRecording = false is module s'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #31)

**Location:** src/source-runner/extension.ts:370, 835-848
**Severity:** LOW/MEDIUM

Evidence: `let isRecording = false` is module state toggled by the command and never reset on server restart/stop — after a restart the daemon is not recording, but the next click sends `stopRecording()` and opens the save dialog. Fix: reset `isRecording` when a generation ends/restarts.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
