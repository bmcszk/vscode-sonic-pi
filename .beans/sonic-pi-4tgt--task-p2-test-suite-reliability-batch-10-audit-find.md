---
# sonic-pi-4tgt
title: 'Task P2: test-suite reliability batch (10 audit findings: gate feedback, eval-branch pins, FakeOsc dedupe, real-spawn boot tests)'
status: completed
type: task
priority: normal
created_at: 2026-12-21T13:06:46Z
updated_at: 2026-12-21T16:29:11Z
parent: sonic-pi-hzc0
blocked_by:
    - sonic-pi-pv38
    - sonic-pi-6irz
    - sonic-pi-yshs
    - sonic-pi-84kg
---

# Task (P2): test-suite reliability batch - close the pass-while-broken gaps the audit found

## Findings (test reviewer, file:line evidence)
1. A1/A2: the setLinkBpm GATE has no test that a user sees feedback; unit suites claim to pin
   the click path but call main.setLinkBpm (below the gate). Fix: capture showInformationMessage
   in the harness; add one activation.test.js dispatch through getCommandHandlers asserting
   message + no input + no send.
2. A5/A6: codelens-whole-file-eval test 1 hand-fills the map it claims to test; NO suite fires
   /run/started with workspace 'eval' through the real handler (both branches of workspaceCells
   unpinned). Fix: delete the hand-filling test; add two stopcell-eval-workspace tests (eval +
   captured keys -> per-cell stop; eval + empty pending -> stopCell returns false, no send).
3. A7/A8: parseDriveInput clamping untested (0.1/10/0.25 cases); senders.ts has no unit test
   (gainToDriveAmount + float tag only covered by e2e). Fix: mixer-panel clamp cases + new
   senders.test.js (real osc-js, 4 lines).
4. B1/B2/B3: per-block-split + stopcell-eval tests lack given/when/then markers;
   daemon-liveness FakeOscSender shares errorHandlers via prototype (cross-test leak). Fix:
   markers + per-instance arrays.
5. B4/B5: statusbar non-reentrancy test restores the stub after assertions (leaks on failure);
   codelens-single-provider test 3 depends on test 1. Fix: try/finally; per-test activation reset.
6. C1: 16 copy-pasted FakeOsc classes with per-file drift (error routing differs). Fix: extract
   test/unit/helpers/fake-osc.js from the most complete variant; mechanical dedupe.
7. C3: boot-failure.test.js stubs child_process entirely; error + exit modes are reachable
   with REAL spawn (/nonexistent interpreter; process.exit(1) launcher - graceful-exit pattern).
   Fix: real spawn for both modes, keep the stub only for 'silent'.
8. D5: per-block-split asserts stopIdx < runCodeIndices[0] - passes with N stop-alls. Fix:
   assert exactly one.
9. D6: run-unit.js itself untested (a *.bak suite silently drops out of the glob). Fix: one
   meta-test with a temp dir + an exiting-1 suite asserting exit 1 + the named line.
10. D7: safeMode prefix on per-block runs untested (N blocks = N prefixes; padding interplay
    unverified). Fix: one test with config.safeMode = true.

## Acceptance criteria
- [ ] Each numbered item lands as its own red-first commit or small batch, gates green per batch
- [ ] npm test + integration + e2e wire battery green; budgets; zero suppressions

Wave note: the mixer.test.js FAIL-but-exit-0 lie discovered during wave-A gates is its own bean (Bug P1: mixer.test.js asserts the pre-wave-2 drive wire shape and exits 0 while printing FAIL); item 3 of this batch should reuse its derived-amount assertion fix for parseDriveInput coverage.

## Proof of Work

- All ten items landed as ten commits (7ba5e50..f27262a) on fix/test-reliability, test files only, per-item red/green excerpts dated (gate feedback through the real dispatch, stopcell eval branches replacing the hand-filled test with the deletion reason recorded, clamp cases + new senders.test.js on real osc-js, gwt markers + per-instance FakeOsc errorHandlers, try/finally + per-test resets, helpers/fake-osc.js mechanical dedupe across the copies, real-spawn boot-failure modes, exactly-one stop-all pin, run-unit meta-test (failing suite exits 1 and is named; .bak never runs), safeMode prefix pin incl. padding interplay).
- Parent verification on merged dev4: unit battery 63/63 (new senders suite), npm test full chain green, wire battery 5/5 on the real daemon, budgets main.ts 983 / extension.ts 990, zero suppressions.
- Residual: item 2 touches the same workspaceCells /run/started seam as the separate wire-wait bean (test/e2e/wire.js untouched by design).
