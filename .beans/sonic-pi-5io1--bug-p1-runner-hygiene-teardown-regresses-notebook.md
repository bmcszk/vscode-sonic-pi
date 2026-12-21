---
# sonic-pi-5io1
title: 'Bug P1: runner-hygiene teardown regresses notebook restart abandonment - completed-run marks never clear'
status: completed
type: bug
priority: high
created_at: 2026-12-21T15:18:28Z
updated_at: 2026-12-21T16:02:57Z
parent: sonic-pi-hzc0
---

## Root cause (parent-verified by full-integration bisect on 2026-12-21)

Merging the runner-hygiene batch (Task (P2): runner hygiene batch - dead flags, keepalives, socket reuse, output pane) regressed the integration test "Notebook run > a server restart abandons the runs in flight instead of leaving the cells spinning" (test/integration/suite/notebook-run.integration.js:210, "timed out waiting for the completed run to clear its mark"). Bisect evidence:
- dev4 base df22daf (LSP merges only): FULL integration 43 passing, 0 failing (warm install).
- dev4 + runner-hygiene merge 16904de: FULL integration 42 passing, 1 failing - this test.
- dev4 + hygiene + UI (current tip): same failure. UI merge exonerated.
Unit battery stays 62/62 green - only the integration restart path catches it. Suspects within the hygiene batch: keepalive/send-queue teardown with deferred-microtask dispose (so /exit leaves on the old queue first), reportDaemonRetired/stopServer clearKeepAlive+dispose ordering, or the receiver close-before-rebind gap dropping the completed-run push that clears the notebook marks.

## Acceptance criteria

[ ] Red-first: the failing integration test pinned/extended to catch the exact lost push (or a unit test at the teardown seam that reproduces the loss)
[ ] Fix keeps ALL six hygiene items intact (dead flags stay deleted, keepalive teardown stays, receiver close-before-rebind stays)
[ ] FULL npm run test:integration 43+ passing; unit battery 62/62; wire battery 5/5; npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md

## Proof of Work

- RED (parent, full-integration bisect): base df22daf 43 passing / 0 failing; base + runner-hygiene merge 16904de 42+1 failing (Notebook run > restart abandonment, timeout at notebook-run.integration.js:210 'completed run to clear its mark'); base + UI-only 43/43 - UI exonerated. Unit battery stayed green throughout.
- Root cause (worker, parent-confirmed): overlapping restart requests - a second restartServer saw daemonProcess already cleared and booted a second daemon ~2s later; with the hygiene batch's receiver close-before-rebind the second boot's reply-port switch dropped the in-flight run's /run/ended push, so the completed-run mark never cleared. Pre-hygiene the leaked old receiver received it by accident.
- GREEN (worker, parent re-run on merged dev4): restartServer returns immediately when restartInProgress (one fresh boot per in-flight restart); red-first unit at the restart seam ("a restart requested while another is in flight does not boot a second daemon", boots 2!==1 red, 1 green) in test/unit/graceful-exit.test.js. All six hygiene items intact. Final gates on the merged tip: unit 62/62, integration 43+2, wire 5/5, tsc/lint/format clean, zero suppressions.
- Residual: none - the guard is permanent; the double-boot race cannot recur through restartServer.
