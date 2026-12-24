---
# sonic-pi-91j6
title: 'P2 test-suites #2.4: `activation.test.js:190-212` restores the stub outside `finally`. — Evidence: vscodeStub.window.s'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #2.4)

**Location:** `activation.test.js:190-212` restores the stub outside `finally`.
**Severity:** P2

Evidence: `vscodeStub.window.showInputBox = originalInputBox` at `:207` runs only if the asserts above it pass; a failure leaves every later test with a counting input box. The two tests after it already use `try/finally`.
Fix: wrap in `try/finally` like `:231-246`.

## 3. Mock overuse (a real collaborator was runnable)

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
