---
# sonic-pi-1ej4
title: 'P2 test-suites #3.2: `per-block-split.test.js:47-63` and `run-replaces.test.js:19-35` stub `child_process.spawn` with '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #3.2)

**Location:** `per-block-split.test.js:47-63` and `run-replaces.test.js:19-35` stub `child_process.spawn` with an `EventEmitter` and hand-type the ports line.
**Severity:** P2

Evidence: `booted()` (`:71-78`) emits `3888… 734224295` into a fake `stdout`. `boot-failure.test.js:84-104` and `graceful-exit.test.js:236-262` prove the real spawn path is cheap (a `process.exit(1)` / stand-in script); `main.ts:754` only needs `serverStarted`, which the real `applySpiderPorts` sets from a real stdout line.
Fix: replace `booted()` with the `graceful-exit` stand-in (`spawnedServers` + real stdout), or — smaller — keep the fake stdout but drop the `child_process` stub by setting `main.rubyPath` to a one-line script that prints the ports line and `setInterval`s. The latter also removes the "booted" fabrication for the 12 suites that copy this pattern.

## 4. Missing coverage for user-visible behaviour

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
