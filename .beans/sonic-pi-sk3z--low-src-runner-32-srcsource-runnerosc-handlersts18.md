---
# sonic-pi-sk3z
title: 'LOW src-runner #32: src/source-runner/osc-handlers.ts:185-191 — Evidence: host.cuesOutput.appendLine(message.args[2] +'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:49Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #32)

**Location:** src/source-runner/osc-handlers.ts:185-191
**Severity:** LOW

Evidence: `host.cuesOutput.appendLine(message.args[2] + ': ' + message.args[3])` logs raw args instead of the parsed `address`/`args`, and `time`/`id` are accepted without finiteness checks, so malformed packets log `undefined: undefined` and emit NaN cue fields. Fix: validate and log the parsed values.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
