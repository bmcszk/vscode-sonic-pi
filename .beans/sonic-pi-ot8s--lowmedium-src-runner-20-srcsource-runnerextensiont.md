---
# sonic-pi-ot8s
title: 'LOW/MEDIUM src-runner #20: src/source-runner/extension.ts:727-740 — Evidence: .filter((tab) => tab.input.uri.path.ends'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #20)

**Location:** src/source-runner/extension.ts:727-740
**Severity:** LOW/MEDIUM

Evidence: `.filter((tab) => tab.input.uri.path.endsWith('.pi'))` — `.pibook` notebook tabs are excluded from the remaining-editor count, so closing the last `.pi` tab while a notebook is open can trigger `stopServer()`. Fix: count Sonic Pi notebook tabs (or visible Sonic Pi documents) alongside `.pi` text tabs.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
