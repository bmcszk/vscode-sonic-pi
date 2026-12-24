---
# sonic-pi-0d6o
title: 'P2 test-suites #1.4: `e2e/wire.js:396-404, 462` `mutePerLoop`''s "block A stops producing" is dead. — Evidence: preMute'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #1.4)

**Location:** `e2e/wire.js:396-404, 462` `mutePerLoop`'s "block A stops producing" is dead.
**Severity:** P2

Evidence: `preMuteRuntimesA/B` (`:402-403`) and `postMuteRuntimesA` (`:462`) are assigned and never asserted; the comment at `:463-464` says "This is the key assertion" and then no assertion follows. Only block B's liveness is proven, so a mute that stopped *nothing* (e.g. `/stop-job` with a stale job id the daemon ignores) would still pass, since the scenario never waits for `/run/ended` for `blockAJob` after the mute.
Fix: after the mute, `await wire.waitFor((e) => e.direction==='push' && e.address==='/run/ended' && e.args[0]===blockAJob, …, muteMark)`; then `assert.strictEqual(postMuteRuntimesA.length, 0, …)`. Delete the pre-mute captures.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
