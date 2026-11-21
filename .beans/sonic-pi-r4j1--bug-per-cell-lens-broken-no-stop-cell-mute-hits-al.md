---
# sonic-pi-r4j1
title: 'Bug: per-cell lens broken - no Stop cell, Mute hits all cells, labels say Mute/Unmute not cell-scoped'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:09:15Z
updated_at: 2026-11-21T12:54:42Z
parent: sonic-pi-mei4
---

# Bug: Run/Stop cell lens inconsistent — only Mute/Unmute shows, and it mutes ALL cells (user live report, 0.2.2-dev)

## User report (2026-11-20, after installing the dev4 build)
1. "I don't see 'stop cell' — only 'mute' or 'unmute'"
2. "...inconsistent — mutes ALL, not cell. It should be something like 'mute / unmute cell' not all!"

The user expects per-cell "Mute cell / Unmute cell" (and "Stop cell"), sees bare "Mute"/"Unmute", and observes the action mutes ALL cells rather than just the one block.

## Context from shipped work (verify, don't re-derive)
- **Per-cell stop** shipped under "Bug: no stop on cell run - Stop lens/button absent or inert while a cell plays": the playing block's lens flips to "Stop cell" → /stop-job(jobId) only that run, reverts on end. The user does NOT see it — suspect the flip only happens when the block maps to a live run (cellKey match via /run/started workspace), which may fail for whole-file runs (workspace arg omitted → no cell mapping).
- **Mute/unmute** shipped under "Mute and unmute Sonic Pi loops without deleting them": lens shows Mute/Unmute per cell block, backed by the muted-cell registry + no-replace run path. Reported as working-but-wrong-scope: muting one cell appears to mute all.
- Single codelens provider guaranteed by "Bug: Run/Stop codelens renders twice" (dedupe landed).

## Hypotheses to check (triage)
1. "Stop cell" lens only renders while THAT block's run is live; whole-file runs (/run-code without cells arg) never register a per-cell job, so the lens never flips and per-cell stop is unreachable from a whole-file run.
2. Mute scope: the mute toggle may be sending /stop-all-jobs (whole session) instead of /stop-job for the muted cell's job(s) — or the muted-cell registry keys don't match (cellKey drift: line numbers shift after edits, so a stale key mutes the wrong/all cells).
3. Label: user-facing text should read "Mute cell"/"Unmute cell" (and "Stop cell") to be unambiguous — cheap fix once scope is right.

## Acceptance criteria
- [ ] Root cause named with file:line evidence for BOTH: (a) missing Stop cell lens, (b) mute affecting all cells
- [ ] Red-first test: whole-file run → playing block shows "Stop cell" and stopping it stops only that run
- [ ] Red-first test: muting cell B leaves cell A playing (per-cell scope proven on the wire)
- [ ] Lens labels disambiguated ("Mute cell"/"Unmute cell"/"Stop cell")
- [ ] npm test green, integration battery green, budgets hold, zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules for the fix
- /home/blaze/.agents/skills/typescript/SKILL.md - TS feel of src/codelenses.ts + src/loop-mute.ts

## Triage verdict (delegated research worker, dev4, 2026-11-20)

Root cause 1 - Stop cell never renders on whole-file runs: the lens flips
only on playingJobs matches keyed by `file://<line>:<blockText>`
(src/codelenses.ts:113-122); whole-file runs send /run-code with NO cells
arg (src/codelenses.ts:100, src/source-runner/extension.ts:774), daemon
defaults workspace to 'eval', which never equals a cellKey. Empirically
reproduced: two-block file + workspace 'eval' -> lenses Run, Stop, Run
cell, Mute - no Stop cell.

Root cause 2 - Mute kills ALL: stopCell (src/source-runner/main.ts:966-974)
falls back to stopAllJobs() when no live job matches the cell key, and
every whole-file-run mute reaches that fallback because of root cause 1.
Verified on the wire: mute after whole-file run sends /stop-all-jobs.
The muted-cell registry and unmute re-run are correct in isolation.

Label strings today: 'Mute'/'Unmute' (codelenses.ts:78), 'Stop cell'
(:120), palette 'Mute Loop'/'Stop Cell' - inconsistent.

Fix design (recommended): (1) map whole-file 'eval'-workspace jobs to all
playable block keys of the docked run document (send-time dock pattern
already exists), making the stop lens flip AND the mute match; (2) never
let a lens-triggered mute degrade to /stop-all-jobs - resolve via mapping
or no-op with a status message; (3) relabel 'Mute cell'/'Unmute cell';
(4) follow-on: line-free block identity so edits don't orphan live runs.

Key test gap (why this shipped green): codelens-stop-cell.test.js and the
integration suite feed /run/started a workspace the TEST built itself from
cellKeyFor - the whole-file 'eval' path where both defects live is never
exercised. New tests must assert the whole-file path.

## Acceptance criteria (triaged)
- [ ] Whole-file run: after /run/started(jobId, 'eval'), each playing block shows Stop cell carrying that jobId (red-first, reproduced today: zero such lenses)
- [ ] Muting block A after a whole-file run sends /stop-job for A's job and zero /stop-all-jobs; block B keeps playing (wire-asserted)
- [ ] No path from a lens mute click can reach main.ts:972 stopAllJobs (wire ledger assertion)
- [ ] Labels read Mute cell / Unmute cell / Stop cell, asserted against a non-empty lens set
- [ ] npm test + integration green; budgets; zero suppressions

## Proof of Work

- Red-first: two new suites (test/unit/codelens-whole-file-eval.test.js, test/unit/stopcell-eval-workspace.test.js) exercise the REAL whole-file 'eval' workspace path; against the pre-fix code the stop lens never appeared and mute sent /stop-all-jobs (reproduced by the triage worker against the real Main).
- Wire asserts (post-fix, observed): 'stopCell with eval-mapped workspace sends stop-job not stop-all-jobs'; fallback survives only for unknown/finished cells.
- Labels verified in src/codelenses.ts: 'Mute cell' / 'Unmute cell' / 'Stop cell'.
- Gates on the merged dev4 tip: node test/run-unit.js = 56 suites passed; npx tsc clean; npm run lint + format:check clean; npm run test:integration exit 0 (43 passing after the label rows were updated in the two integration suites).
- Budgets: src/source-runner/main.ts 1000/1000; all functions <100 lines; zero suppressions.
- Commit ddba048 (code) + 7fb2fc2 (integration label follow-up).

Residual: the dead worker's unfinished second implementation in the main worktree was discarded (the committed dock-based fix is the verified one).

## Follow-up rework: send-time truth replaced the dock read (commit 0641ada)

The dock-based fix above still depended on the dock existing and on handler
registration order: `trackLiveRuns` (src/source-runner/extension.ts) read
`flashDocks.textOf('eval')` before `trackFlashRuns` consumed the pending dock, so
the FIRST whole-file run after activation/session reset mapped zero cell keys and
a mute click fell through `stopCell` to `stopAllJobs` (mutes ALL).

The sender is now the source of truth:

- `Main.runCode` captures `getPlayableCellKeys(code)` when a send carries no
  cells, and the first job the daemon reports under 'eval' claims them
  (src/source-runner/run-cells.ts). Order-independent, no dock lifetime.
- The capture survives the session-quiet push the run's own replace-stop can
  race (guarded by a test).
- `stopCell` never falls back to `/stop-all-jobs`: a lens mute with no live job
  sends nothing and warns ("nothing is playing in that cell"); only the
  file-level Stop keeps the whole-session stop. `stopCell` returns whether it
  stopped anything.
- The dock no longer carries the document text: nothing reads it any more.

Red first: test/unit/stopcell-eval-workspace.test.js, "the first whole-file run
after activation: send, eval start, mute click sends stop-job" - pre-fix the wire
showed `['/stop-all-jobs']` where `['/stop-job']` is required.

Gates: node test/run-unit.js 56 suites passed; npm run lint + format:check clean;
npx tsc clean; main.ts 994/1000 lines, all functions <100, zero suppressions. The
integration battery was NOT run in this worktree.

## VOIDED (user report, 2026-11-20 late)

User re-tested the installed 7fb2fc2 build and reports the defect STILL
reproduces: drive entered 2.0 still ends up wrong, and muting one cell
still mutes all. The bpm item additionally must NOT show two different
values (session + link) — the user wants ONE tempo, matching the file.

The prior closure is voided pending re-investigation: the unit suites I
wrote assert the SEND side and the pure functions, but the user's report
proves the END-TO-END path still misbehaves in their real session. That
is the same gap as before: tests that pass while the user-visible
behavior is broken.

Re-triage requirements (red-first against the REAL flow, not seams):
- mute: reproduce with a real whole-file run and a real daemon; wire-ledger the actual messages a mute click produces in the USER's path (which may differ from the unit-fake path - e.g. codelens command args, notebook vs editor, dock mapping miss). Find why the per-cell resolution does not engage in the live session before writing any fix.
- drive: capture the ACTUAL wire messages for one user entry of 2.0 in the live session (extension host log or a wire observer), not a unit stub. If the value doubles again, the mechanism is upstream of what I fixed; find it before coding.
- bpm: user verdict is one tempo, in-file value wins; design the label/prompt accordingly (no dual display).

## Re-triage findings (2026-11-21, orchestrator + live log forensics)

The user's retest happened while their window was DEAF to daemon pushes:
spider.log shows 3360 'Connection refused - send(2)' bursts (push sites
/midi/*, /link-bpm, /mixer/settings, /incoming/osc, /flash refused at
spider-server.rb:982-998) across 23:29-23:47 yesterday and 00:08-08:15+
this morning. In a deaf window every UI state machine starves: mute rows
render stale, drive/volume/bpm labels show stale values, and the mute
CLICK still reaches the daemon (audio changes) but the LENS and item text
never update. Several of the 'still broken' reports are consistent with
that deafness rather than (only) the fixed code paths.

CONFIRMED CODE DEFECT (mute, independent of deafness): the whole-file
'eval' mapping runs in trackLiveRuns, which is REGISTERED BEFORE
trackFlashRuns (extension.ts:410 vs 412). On the FIRST whole-file run
after activation or a session reset, flashDocks.textOf('eval') returns
undefined because the pendingRun dock is only consumed by
flashDocks.runStarted in the LATER handler. Zero keys mapped -> the mute
lens click hits stopCell's stop-all fallback -> mutes ALL. This is an
order/persistence-fragile design; the fix must not depend on handler
registration order or dock lifetime.

bpm: user verdict is ONE value in the status bar (the file's/use_bpm
tempo wins; Link only when the file has no tempo). Drop the dual display.

drive: no live-session wire capture available (silent=1 suppresses the
daemon log site); the shipped float-tag fix is verified by unit roundtrip,
but the class 'user sees doubled value' remains unexplained. The
discriminator must come from a REAL end-to-end test, not unit stubs.

## STRUCTURAL FIX PLAN (improve testing FIRST - user directive)
1. NEW end-to-end wire battery (test/e2e/): spawn the REAL daemon
   (ruby, live ports), drive the REAL extension entry (out/extension.js
   loaded in a harness like the vsix smoke), click the REAL commands
   (mute via codelens args, drive via the bridge, bpm via setLinkBpm),
   and assert on the WIRE (an OSC listener records every message) plus
   the daemon's audio-side effects. No unit fakes for these three paths.
   Red-first against the current build: the mute-eval-order hole and the
   bpm dual-value display MUST fail there.
2. Then fix: mute - capture cell keys at SEND time (send-time truth, not
   dock/handler-order luck); mute on an unknown cell = no-op + message,
   NEVER stop-all from a lens click. bpm - single tempo (session/use_bpm
   wins; link only when no session tempo). drive - if the e2e reproduces
   doubling, fix the found mechanism; if not, the e2e still pins the
   absolute-set contract on the real daemon.
3. Re-install via `just install`; the user retests on a fresh window.

## Acceptance criteria (revised)
- [ ] E2E wire battery exists and runs against a real daemon; all three paths covered; it FAILS red-first on the mute-eval hole and the bpm dual display before the fixes land
- [ ] Mute on any lens click never emits /stop-all-jobs (wire-asserted in the e2e battery, real daemon)
- [ ] Status bar shows exactly ONE tempo (file/use_bpm tempo when known, else Link) - user-verified single value
- [ ] Drive: e2e asserts one user entry of 2.0 -> exactly one /mixer-drive(token, 2.0f, 1) and the daemon echo reports 2.0
- [ ] Full gates green; `just install`; user retest requested with fresh window
=======
## Follow-up rework: send-time truth replaced the dock read (commit 0641ada)

The dock-based fix above still depended on the dock existing and on handler
registration order: `trackLiveRuns` (src/source-runner/extension.ts) read
`flashDocks.textOf('eval')` before `trackFlashRuns` consumed the pending dock, so
the FIRST whole-file run after activation/session reset mapped zero cell keys and
a mute click fell through `stopCell` to `stopAllJobs` (mutes ALL).

The sender is now the source of truth:

- `Main.runCode` captures `getPlayableCellKeys(code)` when a send carries no
  cells, and the first job the daemon reports under 'eval' claims them
  (src/source-runner/run-cells.ts). Order-independent, no dock lifetime.
- The capture survives the session-quiet push the run's own replace-stop can
  race (guarded by a test).
- `stopCell` never falls back to `/stop-all-jobs`: a lens mute with no live job
  sends nothing and warns ("nothing is playing in that cell"); only the
  file-level Stop keeps the whole-session stop. `stopCell` returns whether it
  stopped anything.
- The dock no longer carries the document text: nothing reads it any more.

Red first: test/unit/stopcell-eval-workspace.test.js, "the first whole-file run
after activation: send, eval start, mute click sends stop-job" - pre-fix the wire
showed `['/stop-all-jobs']` where `['/stop-job']` is required.

Gates: node test/run-unit.js 56 suites passed; npm run lint + format:check clean;
npx tsc clean; main.ts 994/1000 lines, all functions <100, zero suppressions. The
integration battery was NOT run in this worktree.
>>>>>>> fix/wave-2-lens-wave

## Proof of Work (rework, 2026-11-21)

- Red-first (real chain): test/unit/stopcell-eval-workspace.test.js 'the first whole-file run after activation' - pre-fix wire showed ['/stop-all-jobs'] where ['/stop-job'] is required; 4 of 5 tests failed before, all pass after (commit 9f69611).
- Critical law enforced: stopCell NEVER falls back to /stop-all-jobs from a lens click - no live job = send nothing + warn; whole-session stop remains only on the file-level Stop path.
- REAL-DAEMON proof: the e2e wire battery scenario 'mute: a Mute cell click stops that run, never the session' is GREEN against the real Sonic Pi 5 daemon (test/e2e/wire.js).
- Gates at final tip: unit battery 56 suites green; e2e wire battery 3/3 green; integration 43 passing exit 0; tsc/lint/format clean; main.ts 994/1000.

Residual: none for the mute path; the deaf-window infra problem (spider push refusals) is tracked by the zombie-adopt lineage and observed again in the user logs.
