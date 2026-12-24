---
# sonic-pi-dywi
title: 'P1 test-suites #1.2: `run-selected.test.js:249` "Yes, once" never proves the answer branch ran. — Evidence: warningAns'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T01:53:05Z
parent: sonic-pi-on6u
blocked_by:
    - sonic-pi-98si
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #1.2)

**Location:** `run-selected.test.js:249` "Yes, once" never proves the answer branch ran.
**Severity:** P1

Evidence: `warningAnswer = 'Yes, once'` (`:231`), but the `.then((item) => …)` at `extension.ts:886-900` is not awaited by the handler and `flush()` is 10 ms; the assertion that would fail if the branch didn't run (`warnings.length === 1`, `flashPaintCount === 1`) only proves the modal opened and the default answer resolved. There is no negative twin ('No, never' sends nothing, 'Yes, always' persists the setting), so a handler that ignores `item` and always runs passes both tests.
Fix: add two tests — `warningAnswer = 'No, never'` → `addresses('/run-code').length === 0`; `warningAnswer = 'Yes, always'` → `settings.runFileWhenRunSelectedIsEmpty === 'always'` after the dispatch (the `update` spy at `:33-36` already supports it).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev

## Proof of Work

- Effective red-first twins (worker): "No, never" sends zero /run-code (modal shown once); "Yes, always" persists the setting after dispatch (71af48a). A handler ignoring the answer fails both.
- Parent verification: battery 63/63; the modal tests pass against the current correct handler.
- Residual: none - the answer-branch gap is closed.
