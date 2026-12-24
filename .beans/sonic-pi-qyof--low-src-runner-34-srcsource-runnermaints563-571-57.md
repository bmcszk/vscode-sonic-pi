---
# sonic-pi-qyof
title: 'LOW src-runner #34: src/source-runner/main.ts:563-571, 576-587 — Evidence: ruby_server.stderr.on(''data'', (data) => thi'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #34)

**Location:** src/source-runner/main.ts:563-571, 576-587
**Severity:** LOW

Evidence: `ruby_server.stderr.on('data', (data) => this.onDaemonStderr(data.toString()))` passes raw chunks to `detectAudioServerLoss`, which requires both `/connection lost/` and `/reconnect/` in the same chunk — a line split across chunks misses the restart offer. Fix: line-buffer stderr before matching.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
