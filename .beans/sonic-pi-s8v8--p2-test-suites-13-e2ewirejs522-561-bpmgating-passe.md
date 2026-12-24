---
# sonic-pi-s8v8
title: 'P2 test-suites #1.3: `e2e/wire.js:522-561` `bpmGating` passes without the gate. — Evidence: infoMessages is computed ('
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #1.3)

**Location:** `e2e/wire.js:522-561` `bpmGating` passes without the gate.
**Severity:** P2

Evidence: `infoMessages` is computed (`:553`) and never asserted; the only positive assertions are `bpmRuns.length === 0` after a fixed `delay(500)` and a tooltip that `statusbar.ts:157-158` renders whenever `linkBpm !== undefined` — which `bpm()` set in the previous scenario regardless of the gate. A handler that silently `return`s on the gate (no feedback, the exact dead-click bug the gate was added to avoid) passes.
Fix: assert `host.ui.messages` contains one `info` whose text includes `use_bpm 90` (the stub at `wire-vscode.js:296` records it), and `host.ui.inputBoxAnswers` was not consumed.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
