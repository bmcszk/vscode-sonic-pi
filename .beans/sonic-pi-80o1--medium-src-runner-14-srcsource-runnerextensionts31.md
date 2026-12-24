---
# sonic-pi-80o1
title: 'MEDIUM src-runner #14: src/source-runner/extension.ts:313 — Evidence: main.runCode(entry.code, 0, entry.cells, { repla'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #14)

**Location:** src/source-runner/extension.ts:313
**Severity:** MEDIUM

Evidence: `main.runCode(entry.code, 0, entry.cells, { replaceSession: false })` — unmute re-runs the stored block with offset 0, losing the block's file line; flashes/errors from an unmuted block report from line 1. Fix: store the block's start line (or padded code) in the mute entry and pass it as the offset.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
