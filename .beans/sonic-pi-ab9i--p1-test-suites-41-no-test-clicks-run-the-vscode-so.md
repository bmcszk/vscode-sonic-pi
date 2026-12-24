---
# sonic-pi-ab9i
title: 'P1 test-suites #4.1: No test clicks **Run** (the `vscode-sonic-pi.run` command / Run lens) on a multi-block file and a'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T01:53:05Z
parent: sonic-pi-on6u
blocked_by:
    - sonic-pi-98si
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #4.1)

**Location:** No test clicks **Run** (the `vscode-sonic-pi.run` command / Run lens) on a multi-block file and asserts the stop count + safe-mode prefix on the wire.
**Severity:** P1

Evidence: `editor-controls.integration.js:55-60` dispatches `RUN` and asserts only `run.args[2]` for the *first* block; the whole-file `/stop-all-jobs` count and the per-block prefix are asserted only against `main.runCode` directly (`per-block-split`, `wire.js:172` `scriptRunEnsuresServer`). Finding 1.1 shows the command paths diverge, and nothing at the VS Code level would notice.
Fix: in `editor-controls.integration.js` add one test: two-block fixture, `executeCommand(RUN, ...)`, then `host.messages('/stop-all-jobs', mark).length === 1`, `host.messages('/run-code', mark).length === 2`, every `args[1]` starts with `use_arg_checks true`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev

## Proof of Work

- Coverage pin (worker, green on arrival - permitted for coverage additions): editor-controls "Run on a two-block file stops once and prefixes safe mode on every block" - two-block fixture, executeCommand(RUN), asserts 1 /stop-all-jobs, 2 /run-code, safeMode prefix on every payload (9fdc81f, stacked on the P0 fix 067ab2d).
- Parent verification: battery 63/63; integration 44+2 passing incl. the new test.
- Residual: the pin would have been red pre-P0 (2 stop-alls) - it documents the fixed shape.
