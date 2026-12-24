---
# sonic-pi-kpga
title: 'P2 test-suites #1.5: `loop-mute.test.js:188-201` "nothing playing" is a boolean the test sets itself. — Evidence: main'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #1.5)

**Location:** `loop-mute.test.js:188-201` "nothing playing" is a boolean the test sets itself.
**Severity:** P2

Evidence: `main.stopsCell = false` on a `FakeMain` whose `stopCell` returns that flag (`:112-115`). The real `Main.stopCell` (`stopcell-eval-workspace.test.js:139-150`) already returns `false` for a finished job and the file's own test 6 (`:243-256`) shows a real `Main` is constructible here with the shared fake osc.
Fix: install a real `Main` via `runner.setMainForTest(main)` (exists at `extension.ts:210`), fire `/run/started` then `/run/ended` for the cell key, dispatch `runner.muteCellByKeys`, assert the warning — no `stopsCell` flag.

## 2. Black-box / given-when-then violations

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
