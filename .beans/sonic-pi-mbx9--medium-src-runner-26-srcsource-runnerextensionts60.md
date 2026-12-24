---
# sonic-pi-mbx9
title: 'MEDIUM src-runner #26: src/source-runner/extension.ts:600, 966; src/source-runner/main.ts:246-289, 481-484 — Evidence:'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #26)

**Location:** src/source-runner/extension.ts:600, 966; src/source-runner/main.ts:246-289, 481-484
**Severity:** MEDIUM

Evidence: `export function deactivate() {}` while Main owns a `setInterval` keep-alive, OSC receiver socket, senders, editor/configuration watchers and a decoration type; `registerCueInspector` creates `vscode.window.createTreeView` without registering it in `context.subscriptions` — deactivation/reload leaks timers, sockets and the tree view. Fix: add `Main.dispose()` and register it plus the cue tree view in subscriptions.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
