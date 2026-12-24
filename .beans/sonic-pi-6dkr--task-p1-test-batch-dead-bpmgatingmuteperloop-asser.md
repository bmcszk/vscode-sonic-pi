---
# sonic-pi-6dkr
title: 'Task P1: test batch - dead bpmGating/mutePerLoop assertions, modal twins, Run-command and non-empty-selection coverage, mock/hygiene P2s'
status: scrapped
type: task
priority: high
created_at: 2026-12-21T22:19:55Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (test-suites reviewer; parent read-verified)

Test-only gaps (the run-selected divergence itself is filed in "Bug P0: runFileCode reimplements the whole-file split..."):
1. run-selected.test.js:249 - the "Yes, once" test never proves the answer branch ran; no 'No, never' (sends nothing) or 'Yes, always' (persists) twins, so a handler that ignores the answer passes.
2. e2e/wire.js bpmGating (:522-561) - infoMessages computed but never asserted; only positive check is bpmRuns.length === 0 after a fixed delay: a silently-returning handler (no feedback - the dead click the gate was built against) passes. Assert the use_bpm 90 info message reaches the stub and the input box was not consumed.
3. e2e/wire.js mutePerLoop (:396-404, 462) - "block A stops producing" is dead: preMute/postMute captures are assigned, never asserted; a mute that stops NOTHING still passes. Assert /run/ended for blockAJob after the mute.
4. loop-mute.test.js:188-201 - "nothing playing" is a boolean the test sets on FakeMain; install a real Main via setMainForTest and drive /run/started + /run/ended.
5. Missing coverage: no test clicks the RUN command on a multi-block file asserting 1 stop + 2 blocks + safeMode prefix at the VS Code level (editor-controls.integration); runselected with a NON-EMPTY selection is untested (inverse-regression blind spot).
6. P2 hygiene: notebook.test.js FakeMain replaces a runnable Main for 15 tests; statusbar.test.js module-level stub leaks answers between tests (per-test window factory); 7 suites lack given/when/then markers; activation.test.js:190-212 restores stubs outside try/finally; lsp-didopen-background keeps a private FakeOsc straggler; per-block-split/run-replaces stub child_process where the real-spawn stand-in is cheap; mute/unmute wire scenarios overlap ~80% (merge, keep one); editor-controls "mute and unmute without error" asserts nothing (delete).

## Acceptance criteria

[ ] red-first per numbered fix where a test changes; the coverage additions pinned before the code they cover changes
[ ] npm test + integration + wire 5/5 green

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
