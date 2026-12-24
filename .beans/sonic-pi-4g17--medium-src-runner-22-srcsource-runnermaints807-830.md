---
# sonic-pi-4g17
title: 'MEDIUM src-runner #22: src/source-runner/main.ts:807-830 — Evidence: this.pendingBeautify = { bufferId, resolve } over'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #22)

**Location:** src/source-runner/main.ts:807-830
**Severity:** MEDIUM

Evidence: `this.pendingBeautify = { bufferId, resolve }` overwrites any in-flight request, and `this.pendingBeautify.bufferId === bufferId` matches only buffer id — a second beautify on the same buffer lets the first 5s timer clear the newer pending entry and reject the first promise, while a different-buffer call leaves the first promise hanging forever. Fix: reject/supersede the previous request or identify requests by a unique token with each timer tied to its own pending record.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
