---
# sonic-pi-inkt
title: 'P2 test-suites #2.1: `notebook.test.js:124-236` `FakeMain` replaces a runnable `Main` for the whole suite (15 tests). '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #2.1)

**Location:** `notebook.test.js:124-236` `FakeMain` replaces a runnable `Main` for the whole suite (15 tests).
**Severity:** P2

Evidence: `Module._load` intercept at `:262-264`; `runCode` records into `this.runs` (`:233`), `stopCell` into `this.events` (`:203`), `startServer` resolves on a `setImmediate` (`:216-224`). The unit `run-selected.test.js:118-127` already shows the lighter pattern — subclass the real `Main` to capture the instance — and the real `Main` with `helpers/fake-osc.js` is enough for every assertion here (`main.runs` → `fakeOsc().sent`, `events` → `sentAddresses()`).
Fix: replace `FakeMain` with the `run-selected` capture pattern and assert on `/run-code`/`/stop-job`/`/stop-all-jobs` addresses on the fake osc ledger. Keep `startServer` overridden on the instance (it's the one seam that would spawn).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
