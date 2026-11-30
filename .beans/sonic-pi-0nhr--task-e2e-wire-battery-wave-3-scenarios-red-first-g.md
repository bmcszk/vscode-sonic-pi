---
# sonic-pi-0nhr
title: 'Task: e2e wire battery wave-3 scenarios (red-first gate for mute + bpm)'
status: completed
type: task
priority: normal
created_at: 2026-11-22T10:02:03Z
updated_at: 2026-11-22T11:42:34Z
parent: sonic-pi-lvo0
blocked_by:
    - sonic-pi-76hm
---

# Task: e2e wire battery wave-3 scenarios (blocks the wave-3 fixes)

## Scope
Extend test/e2e/wire.js with the two wave-3 scenarios, red-first against
the current build:
1. per-loop mute: whole-file play -> Mute cell on block A -> /stop-job
   names only block A's job; block B keeps scoping >2s; unmute re-runs
   only A; zero /stop-all-jobs in the window.
2. bpm gating: use_bpm file playing -> tempo item click -> zero
   set_link_bpm! /run-code; item tooltip/flow names the use_bpm fact.
Both must FAIL before the wave-3 fixes land and PASS after.

## Acceptance criteria
- [ ] Both scenarios added and red-first-verified (captured failing output recorded in this bean)
- [ ] Battery still under 90s; skip-loud behavior preserved
- [ ] Wired into just test-wire; gates green

## Proof of Work (2026-11-22)

- Two scenarios added and both phases verified: RED on the pre-fix build (captured: 'block B must continue producing /live_loop/scope pushes after mute'; 'ZERO /run-code carrying set_link_bpm! ... 1 !== 0'), GREEN after the fixes: 'wire battery passed: 5 scenarios on the real daemon'.
- Scenario corrections during bring-up (all recorded in commits 451ec7d + f59ff37): the per-block premise (runs report cell keys, not 'eval'), block-B liveness proven by the per-cycle log stream with numeric-parsed runtimes (scope pushes fire only at definition time), and the click path via the registered command (main.setLinkBpm alone bypasses the gate).
- Gates: node test/e2e/wire.js 5/5 green on the real daemon; npx tsc, lint, format clean; unit battery 57 suites green.
- Runtime: battery completes in under 60s.

Residual: none for the gate; the old whole-job mute scenario was superseded by mute-per-loop.
