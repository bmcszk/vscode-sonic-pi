---
# sonic-pi-427x
title: 'P1 test-suites #4.2: `runselected` with a **non-empty** selection is untested. — Evidence: extension.ts:911-912 is the'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T01:53:05Z
parent: sonic-pi-on6u
blocked_by:
    - sonic-pi-98si
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #4.2)

**Location:** `runselected` with a **non-empty** selection is untested.
**Severity:** P1

Evidence: `extension.ts:911-912` is the primary branch (`flashCode(false)` + `runFileCode(code)`); `run-selected.test.js` covers only empty-selection. A regression that runs the whole file when a selection exists (the inverse of the bug the suite was written for) passes.
Fix: one test in `run-selected.test.js`: `getText(range)` returns `'play 60'` for a range → exactly one `/run-code`, `args[2]` absent or the selection, `flashPaintCount === 1`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev

## Proof of Work

- Coverage pin (worker, green on arrival): run-selected "non-empty selection sends its fragment once at its document-absolute offset and flashes once" - selects block B at line 5, asserts 1 /run-code at document-absolute offset 5 and flashPaintCount === 1 (08062c6).
- Parent verification: battery 63/63 on the P0-stacked tip.
- Residual: pins the P0's selection behavior against regression to whole-file running.
