---
# sonic-pi-f2nz
title: 'P2 test-suites #2.2: `statusbar.test.js` drives the popover through module-private `quickPickAction`/`inputBoxResponse'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #2.2)

**Location:** `statusbar.test.js` drives the popover through module-private `quickPickAction`/`inputBoxResponses` globals, not through a user answer.
**Severity:** P2

Evidence: `showQuickPick` returns `items.find(action === quickPickAction)` (`:56-59`); the non-reentrancy test then *replaces* `vscodeStub.window.showInputBox` mid-`given` (`:427`) — the restore is in `finally` now (good), but the stub is a module-level singleton shared by 20 tests and `quickPickAction`/`inputBoxResponses` leak from test to test (e.g. `'loud'` at `:328` is consumed by the next `showInputBox` call in any later test).
Fix: build the `window` stub per test (a `makeWindow(answers)` factory) so each test's answers are its own `given`; the module-level `item/deafItem/mixerItem/linkItem` stay.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
