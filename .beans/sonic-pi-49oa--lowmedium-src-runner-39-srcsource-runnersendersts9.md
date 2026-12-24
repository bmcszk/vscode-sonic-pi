---
# sonic-pi-49oa
title: 'LOW/MEDIUM src-runner #39: src/source-runner/senders.ts:9-16, 30-31 — Evidence: the doc block // Helper to force a flo'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #39)

**Location:** src/source-runner/senders.ts:9-16, 30-31
**Severity:** LOW/MEDIUM

Evidence: the doc block `// Helper to force a float OSC type tag ('f') ... We build a TypedMessage ...` is attached to `gainToDriveAmount` (the doc describes `buildDriveMessage`), and lines 30-31 narrate the code (`// TypedMessage extends Message, so this assignment is safe at runtime.` / `// The typeTag string is already correct ('ifi'), and args are [token, amp, 1].`); `amp` is also used for a linear gain converted by `gainToDriveAmount`. Fix: move the float-tag explanation to `buildDriveMessage`, delete narration lines, rename `amp` to `gain`/`amount` consistently.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
