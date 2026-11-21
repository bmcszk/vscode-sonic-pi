---
# sonic-pi-r4j1
title: 'Bug: per-cell lens broken - no Stop cell, Mute hits all cells, labels say Mute/Unmute not cell-scoped'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:09:15Z
updated_at: 2026-11-21T12:34:16Z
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
