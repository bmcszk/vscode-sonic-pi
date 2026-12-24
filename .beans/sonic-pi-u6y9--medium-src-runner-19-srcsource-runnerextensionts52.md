---
# sonic-pi-u6y9
title: 'MEDIUM src-runner #19: src/source-runner/extension.ts:528-535; src/source-runner/osc-handlers.ts:103-109 — Evidence: i'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #19)

**Location:** src/source-runner/extension.ts:528-535; src/source-runner/osc-handlers.ts:103-109
**Severity:** MEDIUM

Evidence: `if (sessionBpm !== undefined) { void showInformationMessage('This file holds use_bpm ' + sessionBpm ...)` vs the comment `the runtime reports the tempo the run holds, Link or not` — the Link BPM command refuses whenever any `/use-bpm` push arrived, including Link-mode runs it exists to control. Fix: gate on an explicit Link-mode/numeric-use_bpm signal instead of mere `sessionBpm` presence, or allow the prompt with the note.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
