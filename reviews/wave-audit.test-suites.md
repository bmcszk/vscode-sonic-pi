# Test-suite review: `test/` on `dev4` (vs `origin/master`)

**Scope limitation (read this first).** No shell/git access was available in this run. `watchdog_diff` reports "No working-tree changes against reviewer-launch HEAD 46c7cb4" and does not inspect committed ranges, so the `master..dev4` diff itself could not be isolated. Everything below is a review of the suites **as they exist on `dev4`** (the working tree, HEAD = `dev4`). I could not verify which findings were introduced by the range vs. inherited from master; the supervisor should map file:line onto the range diff before triage. No tests were executed.

**Standard applied:** `/home/blaze/.agents/skills/coding-rules/SKILL.md` § "Unit tests: black box, given/when/then, no mocks" + `references/tdd-theory.md` (implementation-coupled, tautological, horizontal slicing).

**Read in full:** `test/run-unit.js`, `test/e2e/wire.js`, `test/e2e/wire-vscode.js`, `test/e2e/wire-daemon.js`, `test/e2e/protocol.js`, and 14 unit suites (attach-liveness, graceful-exit, boot-failure, per-block-split, mixer-panel, statusbar, link-label, codelens-whole-file-eval, stopcell-eval-workspace, link-status, loop-mute, codelens-single-provider, run-on-save, daemon-liveness, activation) plus 3 integration suites (editor-controls, attach, server-lifecycle) and the integration fake/harness.

---

## Correct (worth keeping as the pattern)

- `test/e2e/wire-daemon.js` + `test/e2e/wire-vscode.js`: the strongest seam in the repo. Real daemon, shipped `out/extension.js`, ledger of actual OSC datagrams, real UDP tap so a push cannot be "asserted" without crossing the wire. `replyPortBound()` reading `/proc/net/udp` is a correct fix for the lost-push race.
- `test/unit/graceful-exit.test.js:28-44` — the comment and the `FakeOscSender` that *actually transmits* over dgram to a stand-in daemon child. This is what attach-liveness and daemon-liveness should look like.
- `test/unit/attach-liveness.test.js` — real child processes answering `/version` over UDP; `given/when/then` markers present; asserts through `connectToServer()`/`startServer()` (public API).
- `test/unit/run-on-save.test.js` — proper given/when/then, drives `shouldAutoRunOnSave` (public), asserts on the wire.
- `test/integration/suite/editor-controls.integration.js:258-345` ("a playing cell offers a Stop lens…") — real VS Code, real CodeLens provider dispatch via `vscode.executeCodeLensProvider`, asserts only OSC on the fake daemon's record. Good.

---

## A. Tests that pass while the feature is broken (highest severity)

### A1. P1 — `setLinkBpm` click gate has no test that proves the user sees feedback
- **Where:** `test/integration/suite/server-lifecycle.integration.js:127-141`
- **Evidence:** After `executeCommand('vscode-sonic-pi.setLinkBpm')` the test asserts only `bpmRuns.length === 0`. It never asserts an information message was shown. A handler that `return`s silently on the gate (dead click, no feedback) passes identically. The harness has no information-message capture at all (`grep informationMessage test/integration/harness/host.js` → nothing).
- **Suggested fix:** Add `showInformationMessage` capture to the harness (same shape as `logLines`) and assert the `use_bpm` explanation text (`extension.ts:537-542`) lands. Also assert the input box was *not* opened.

### A2. P1 — Unit suites never exercise the gate; comments claim one does
- **Where:** `test/unit/statusbar.test.js:522-523` ("The click path itself is pinned in link-status.test.js against the real command handler") and `test/unit/link-status.test.js:134-181`.
- **Evidence:** `link-status.test.js` calls `main.setLinkBpm(...)` directly (`:140,155,159,173`), which is `main.ts:884` — the function *below* the gate. The gate lives in `extension.ts:529-542`. `grep getCommandHandlers test/` → zero hits; the only unit dispatch of the handler is the cold-window no-op in `activation.test.js:138`.
- **Suggested fix:** Delete the false comment. Add one unit test in `activation.test.js` (which already has `handlers[...]` + `getCommandHandlers`) that installs a `Main` via `setMainForTest`, sets `serverStarted=true`, pushes `/use-bpm`, dispatches `handlers['vscode-sonic-pi.setLinkBpm']`, and asserts `showInformationMessage` called + no input box + no `/run-code`. One test, both branches.

### A3. P1 — e2e `bpm` scenario drives the un-gated path
- **Where:** `test/e2e/wire.js:222-273`, specifically `:233` `host.runner.setLinkBpm(LINK_BPM_INPUT)` after `wire.push('/use-bpm', [90])`.
- **Evidence:** `extension.ts:328` `setLinkBpm = (bpm) => main.setLinkBpm(bpm)` bypasses the command handler gate at `extension.ts:535-542`. So this scenario proves `main.setLinkBpm` emits the right datagram — but it proves it for a user flow that, since the gate landed, a user with `use_bpm 90` in the file **cannot reach**. The scenario's own header (`wire.js:1-9`) says the battery exists to stop exactly this kind of seam bypass.
- **Suggested fix:** In `bpm()`, don't inject `/use-bpm`; dispatch `host.executeCommand('vscode-sonic-pi.setLinkBpm')` with `host.ui.inputBoxAnswers.push('124')` and keep all the wire assertions. That makes it the real click path. (The `bpmGating` scenario then correctly covers the other branch.)

### A4. P1 — e2e `mute` scenario is dead code with a stale `'eval'` precondition
- **Where:** `test/e2e/wire.js:151-220` (`mute`/`unmute`), not scheduled in `main()` (`:89-109` schedules only `bpm`, `drive`, `mutePerLoop`, `bpmGating`).
- **Evidence:** `mute()` waits for `/run/started` with `args[1] === 'eval'` (`:155`), which `run-cells.ts:32-40` (`wholeFileBlocks` sends one `/run-code` per block with its own cell key) makes unreachable — the daemon echoes the cell key, never `'eval'`. The summary string at `:121` says "5 scenarios" while 4 run. Also `mutePerLoop` has an unused variable `postMuteRuntimesA` (`:451`) and a garbled assertion message (`:426-437`).
- **Suggested fix:** Delete `mute()`/`unmute()` (superseded by `mutePerLoop`), fix the "5 scenarios" string to 4, delete the `postMuteRuntimesA` dead assignment and its dangling comment block (`:448-451`), and replace the garbled template literal at `:426-437` with a plain message.

### A5. P1 — `codelens-whole-file-eval.test.js` test 1 hand-fills the map it claims to test
- **Where:** `test/unit/codelens-whole-file-eval.test.js:89-121`.
- **Evidence:** The comment says "Our fix in trackLiveRuns maps 'eval' to all playable cell keys", but the test does `liveRuns.runStarted(1, cellKeyA); liveRuns.runStarted(1, cellKeyB)` by hand (`:102-103`). The fix under test is `workspaceCells(workspace, pendingRunCells)` at `run-cells.ts:13-16` consumed by `osc-handlers.ts:165`. If that function returned `'eval'` unchanged, this test still passes.
- **Suggested fix:** Delete the test. The `eval`-claim path is properly pinned by `stopcell-eval-workspace.test.js:157-183` (fires a real `/run/started` push with a cell-key workspace after `runCode(wholeFile)`) — but that suite also never fires the `'eval'` workspace, see A6.

### A6. P1 — No suite fires `/run/started` with workspace `'eval'` after a whole-file send
- **Where:** `grep "'eval'" test/` → only `wire.js:155` (dead, see A4), `flash-docks.test.js` (direct `runStarted(…,'eval')` on the docks, not through handlers), and `cell-flash-map.test.js` (pure function).
- **Evidence:** `osc-handlers.ts:165-166` has a two-line branch `if (workspace === DAEMON_DEFAULT_WORKSPACE) host.pendingRunCells = []` — the "only that claim consumes the captured keys" invariant — plus `workspaceCells()`'s `pending.length > 0 ? … : workspace` fallback. Neither branch is exercised by any unit suite through the real `/run/started` handler. The fallback (pending empty → job maps to literal `'eval'`) is exactly the shape a daemon that reports `'eval'` for a run sent *before* activation would produce, and no test pins what a mute does then.
- **Suggested fix:** Add one test to `stopcell-eval-workspace.test.js`: `main.runCode(DOC_TWO_BLOCKS)`, then `fakeOsc().fire('/run/started', {args:[1,'eval']})`, then `main.stopCell([cellKeyA])` → assert `/stop-job [token,1]` and no `/stop-all-jobs`; and a second: fire `'eval'` with empty pending (no prior send) → `stopCell` returns `false`, sends nothing. That pins both branches of `workspaceCells`.

### A7. P2 — `parseDriveInput` clamping is untested and the tests' naming contradicts it
- **Where:** `test/unit/mixer-panel.test.js:71-98` vs `src/mixer-panel.ts:9-19`.
- **Evidence:** Source clamps to `[0.25, 4.0]` and the comment explains why (upstream Drive band). Tests cover `'2.0'`, `'1.5'`, rejects — but no `'0.1'`, `'10'`, `'4'`, `'0.25'`. If the clamp were removed, every existing test still passes and the daemon would receive out-of-band gains.
- **Suggested fix:** Add one test `'parseDriveInput clamps to the upstream 0.25..4.0 band'` asserting `('0.1')→0.25`, `('10')→4`, `('0.25')→0.25`.

### A8. P2 — `mixer-panel` "sends setDrive" test would pass with the old int-tag bug
- **Where:** `test/unit/mixer-panel.test.js:214-230` (`sentDrive === 1.5`).
- **Evidence:** `1.5` is never int-tagged by osc-js; only whole numbers trigger the `'i'` tag bug that `senders.ts:8-16` fixes. The unit suite uses a spy bridge, so the fix (`buildDriveMessage` + `gainToDriveAmount`) is covered only by the e2e `drive` scenario (`wire.js:275-316`, correct: `tags === ',ifi'`, `args[1] === 0.75`). Unit gap: `senders.ts` has no unit test at all.
- **Suggested fix:** Add `test/unit/senders.test.js` asserting `gainToDriveAmount(2) === 0.75`, `(1) === 0.5`, `(4) === 1`, and that `buildDriveMessage(…,2).args[1]` is typed `'f'` — 4 lines, real `osc-js`, no mock.

---

## B. Black-box / given-when-then violations

### B1. P2 — `per-block-split.test.js`: no phase markers, fabricated boot line
- **Where:** `test/unit/per-block-split.test.js:71-78` (`booted()` emits a hand-typed ports string), and all 8 tests (`:98-235`) have zero `// given // when // then` markers.
- **Evidence:** SKILL.md: markers are "required structure"; `when` and `then` must be pointable. Here `main.runCode(...)` and `await flush()` sit between setup and assertions with no marker. `booted()` also sets `main.config` from `getConfiguration: () => ({ get: (_k, d) => d })` so `runReplacesSession` returns `undefined` → `main.ts:775` `replaceSession && undefined` is falsy → the `'runReplacesSession=true still sends stop-all-jobs'` test (`:184`) passes only because... let me re-check: `vscodeStub.workspace.getConfiguration` returns `get: (_k, d) => d` and the test never sets `showEditorControls`-style defaults, so `config.runReplacesSession()` returns `undefined`. Yet the test asserts `/stop-all-jobs` IS sent. That means the real config default (`package.json` default `true`) is NOT what the test exercises; the sender's `stopAllJobs` must come from somewhere else or `config` reads a different stub. **This needs the supervisor to run the suite** — if it passes, the assertion is satisfied by a path the test did not set up.
- **Suggested fix:** Add `// given // when // then` to all 8 tests. Replace the anonymous config stub with an explicit `{ runReplacesSession: () => true }` (and `false` for the layering test) so each test names its precondition instead of relying on a fallback chain.

### B2. P2 — `stopcell-eval-workspace.test.js`: markers absent; `given` setup mixed into `when`
- **Where:** `test/unit/stopcell-eval-workspace.test.js:96-113, 118-150`.
- **Evidence:** Tests 2 and 3 contain `// given a file Run…` then immediately `main.runCode(...)` (that *is* the first act), then more setup (`fakeOsc().fire('/run/started'…)`), then the real act (`main.stopCell`). Two acts, no `when`/`then` markers. tdd-theory.md: "One test, one act".
- **Suggested fix:** Mark `runCode` as `given` (setup: "a file Run whose jobs the daemon named"), `stopCell` as `when`, the address assertions as `then`. Comment-only change, but it also makes clear what the test is actually about.

### B3. P2 — `daemon-liveness.test.js`: shared-prototype state leaks between tests
- **Where:** `test/unit/daemon-liveness.test.js:29-32`.
- **Evidence:** `onError(cb){ this.errorHandlers.push(cb) }` but `errorHandlers` is only on `FakeOscSender.prototype` (`:33`). Every sender in every test pushes into the same array; `oscSenders.length = 0` resets the registry but not `errorHandlers`. Test 2 ("two failures keep the claim") therefore fires handlers registered during test 1 too. It passes today only because those handlers are bound to a `Main` nobody asserts on. No `given/when/then` markers in either test.
- **Suggested fix:** `constructor(){ …; this.errorHandlers = [] }`, add markers. Two-line change that removes a cross-test dependency.

### B4. P2 — `statusbar.test.js` non-reentrancy test mutates the shared stub and restores in the `then`
- **Where:** `test/unit/statusbar.test.js:425-480`.
- **Evidence:** Monkey-patches `vscodeStub.window.showInputBox` (`:447`) and restores at `:471` *after* the assertions; an assertion failure leaves the stub patched for every subsequent test in the same process. Also `// when` is placed before the stub patch (`:449`), so the patch is actually `given`.
- **Suggested fix:** Use `try/finally` for the restore; move the `// when` marker below the patch.

### B5. P2 — `codelens-single-provider.test.js` test 3 depends on test 1 having run
- **Where:** `test/unit/codelens-single-provider.test.js:142-152`.
- **Evidence:** Reads `registered.codeLenses[0]` which only exists after `activateExtension()` in test 1 (`:119`). Order-coupled tests; SKILL.md says each test reads as its own given/when/then. The `// given: the one registered provider` marker (`:145`) points at nothing.
- **Suggested fix:** Call `await activateExtension()` inside each test (it is idempotent in this stub: `registered.codeLenses.length` would then be 2 after the second call — so instead reset `registered.codeLenses.length = 0` at the top of each test and assert `=== 1` only in test 1). Or merge tests 2+3 into test 1 as a longer `then`.

---

## C. Mock overuse (a real collaborator was runnable)

### C1. P1 — 16 copy-pasted `FakeOsc` classes replacing the real `osc-js`
- **Where:** `grep "^class FakeOsc" test/unit/` → 16 files (stopcell-eval-workspace, run-on-save, link-status, lifecycle-pushes, timewarp, per-run-stop, run-state-pushes, graceful-exit, loop-mute, receiver-recovery, docs-preview-entry, audio-devices, osc-handlers-live-loop, mixer, device-pickers, midi).
- **Evidence:** Each is ~45 lines of `handlers` Map + `plugin.socket` stub, with per-file drift: `loop-mute.test.js:38-42` routes `'error'` to `handlers` while `stopcell-eval-workspace.test.js:56-61` routes it to `plugin.socket`; `per-run-stop`/`lifecycle-pushes`/`run-state-pushes` have no `fire()`. SKILL.md: "A unit test that needs a mock is usually an integration test in disguise". The real `osc-js` **is** runnable here — `graceful-exit.test.js:28-44` and `attach-liveness.test.js:81` prove it with dgram + a real child process.
- **Suggested fix:** Extract one `test/unit/helpers/fake-osc.js` exporting the `FakeOsc` from `stopcell-eval-workspace.test.js` (the most complete) and `fire()`. Mechanical dedupe across 16 files, no behavior change. Longer-term: replace with real UDP on `127.0.0.1:0` using the `graceful-exit` pattern where the suite asserts on *sends*.

### C2. P2 — `loop-mute.test.js` swaps `Main` for a `FakeMain` when the real one was runnable
- **Where:** `test/unit/loop-mute.test.js:88-137` (`FakeMain`), `:168-171` (Module._load intercept of `./main` for `extension.js` only).
- **Evidence:** The same file's test 6 (`:245-256`) constructs a real `Main` with a fake osc and it works. Tests 1–5 use `FakeMain` with `stopCell(){ return this.stopsCell }`, so the "a mute with nothing playing says so" test (`:196-211`) sets a boolean instead of actually having no run. Real path: `main.stopCell` → `cellsOfRun` → `liveJobs` → returns `false`.
- **Suggested fix:** Rewrite tests 1–5 against a real `Main` installed via `setMainForTest(main)` (the seam exists at `extension.ts:207`), with `/run/started` pushed through the fake osc. Keep `FakeMain` only if a test needs a `Main` state the real one can't reach.

### C3. P2 — `boot-failure.test.js` stubs `child_process.spawn` entirely
- **Where:** `test/unit/boot-failure.test.js:39-60`.
- **Evidence:** `'error'` mode is reachable for real: `spawn('/nonexistent/interpreter')` emits `error` ENOENT on every platform. `'exit'` mode is reachable with `spawn(process.execPath, ['-e','process.exit(1)'])`. Only `'silent'` (never used by a test — `spawnFailureMode` is set to `'error'` and `'exit'` only) needs a stub. The stub also means `wireBootFailure` (`run-cells.ts:46-57`) is tested against an `EventEmitter` rather than a `ChildProcess`, so e.g. a refactor to `child.once('exit')` vs `on('exit')` ordering is invisible.
- **Suggested fix:** Replace the `child_process` intercept with `main.rubyPath = '/nonexistent'` + real `spawn` for test 1 and `main.daemonLauncherPath` pointing to a `process.exit(1)` script for test 2 (the pattern `graceful-exit.test.js:238-242` already uses).

---

## D. Missing coverage for user-visible behaviour

| # | Sev | Uncovered path | Evidence | Suite that should cover it |
|---|-----|----------------|----------|----------------------------|
| D1 | P1 | **Whole-file Run via the Run lens, mute a block on a real daemon, assert block B still plays.** | `mutePerLoop` (`wire.js:348-483`) does this on the real daemon, but the *integration* mute test `editor-controls.integration.js:163-243` calls `runner.runScript(blockA+blockB, ['a','b'])` — hand-built workspace keys `'a','b'` that no user flow produces (`extension.ts:402` always sends `cellKeyFor(line, code)`). The wire.js header (`:5-7`) literally names this anti-pattern as the reason the battery exists. The unit `stopcell-eval-workspace.test.js:118-150` covers it with a fake osc, but no VS Code-level test dispatches `vscode-sonic-pi.run` on a two-block file and then clicks Mute on block A. | `editor-controls.integration.js`: replace `runScript(…, ['a','b'])` with `executeCommand(RUN, ...runLens.command.arguments)` on a two-block fixture and derive keys via `codeLensModule.cellKeyFor`. |
| D2 | P1 | **Settings-only / define / comment blocks are dropped from a whole-file Run — user-visible: `use_bpm 120` at the top of a file no longer applies.** | `run-cells.ts:35` filters `hasPlayableLine && !isAssignmentOnly`. `editor-controls.integration.js:44-48` *documents* this ("'use_bpm 120' is a settings line no block carries") and then asserts around it. No test asserts what happens to `use_bpm`, `use_cue_bars`, `set_mixer_defaults!`, or `define :foo` (a def with no `play` inside has no "playable line") when they are a standalone block. If the filter is intentional, it is a user-facing semantic change with zero pin; if not, it's a P0 regression hidden by the test's comment. | `per-block-split.test.js`: add `'a define block with no play is (sent|skipped) — pin the decision'` and `'a settings block (use_bpm) is (sent|skipped)'`. Whichever the product answer is, one test must say so. |
| D3 | P2 | **`setDrive` through the real status-bar popover → `/mixer-drive` with `'f'` tag.** | `statusbar.test.js` uses a spy bridge; `mixer.test.js` (not read in full) is the only candidate. The `gainToDriveAmount` conversion (`senders.ts:17`) has no unit test (A8). | new `test/unit/senders.test.js` (real `osc-js`), see A8. |
| D4 | P2 | **`unmuteCellByKeys` with a cell that was muted before a daemon restart (generation change).** | `loop-mute.test.js:236-241` proves the registry clears on `onServerRestart`, but nothing tests mute → daemon dies via keepalive strike (`daemon-liveness`) → unmute. Does `onServerRestart` fire on the keepalive death path, or only on `restartServer()`? Unverified. | `loop-mute.test.js` with a real `Main`: mute, fire 3 keepalive errors, then `unmuteCellByKeys` → expect `undefined`. |
| D5 | P2 | **Run with `runReplacesSession=true` where the *first* block's `/run-code` is preceded by exactly one `/stop-all-jobs` — not one per block.** | `per-block-split.test.js:184-201` asserts `stopIdx < runCodeIndices[0]` only; it would pass with N stop-alls. `main.ts:774-779` sends one before the loop, so the invariant is "exactly one". | `per-block-split.test.js`: `assert.strictEqual(stopCount, 1)`. |
| D6 | P2 | **`run-unit.js` itself.** | `test/run-unit.js:17-19` globs `*.test.js` — a suite named `*.test.js.bak` or in a subfolder silently drops out; the header comment says a missing suite is the exact failure it exists to catch. No test asserts the runner fails on a non-zero child. | `test/vsix-smoke.test.js` (already a meta-gate): add a case that runs `run-unit.js` against a temp dir containing one exiting-1 suite and asserts exit 1 + the `### name exited 1` line. |
| D7 | P2 | **`safeMode` prefix on per-block runs.** | `main.ts:789-791` prepends `use_arg_checks true…` per block. With N blocks, the prefix rides N times. `per-block-split` uses `getConfiguration → fallback`, so `safeMode()` is `undefined` → prefix never applied in tests. | `per-block-split.test.js`: set `config.safeMode = () => true` in one test and assert each `/run-code` code starts with the prefix and the padding line count still equals `block.line`. |

---

## E. Minor (report-only)

- **E1.** `test/e2e/wire.js:121` — `"5 scenarios"` string vs. 4 scheduled (covered in A4).
- **E2.** `test/unit/mixer-panel.test.js:16-18, 48` — the stub's `showInputBox` closes over `volumePrompt` declared with `let` at line 48; works only because of hoisting order at call time. Harmless but fragile; move `let volumePrompt` above `vscodeStub`.
- **E3.** `test/unit/mixer-panel.test.js:71-98` — four `parseDriveInput` tests have no markers while the rest of the file does; a table test with one `// when // then` would satisfy tdd-theory.md's "table-driven loops carry no marker scope of their own".
- **E4.** `test/integration/suite/editor-controls.integration.js:438-441` — "a window dispatches mute and unmute without error" asserts nothing observable; it passes if the commands no-op. Either assert the warning message (A1's harness capture) or delete.

---

## Summary for the supervisor

- **Must fix before release (P1):** A1, A2, A3, A5+A6 (pair), C1 (dedupe only; behaviour-neutral), D1, D2.
- **D2 is the one I'd escalate first**: the test comment at `editor-controls.integration.js:44-48` records a semantic change to what a whole-file Run executes, and no test pins whether that is intended.
- **Limitation to carry forward:** none of the above was mapped onto the actual `master..dev4` diff; a reviewer with git access should filter this list to lines the range touches.
