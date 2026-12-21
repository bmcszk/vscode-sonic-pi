---
# sonic-pi-lvo0
title: 'Epic: wave 3 - per-loop mute scoping + honest bpm coupling'
status: completed
type: epic
priority: normal
created_at: 2026-11-21T15:14:35Z
updated_at: 2026-11-30T15:52:53Z
---

# Epic: wave 3 - per-loop mute scoping + honest bpm coupling (user retest round 2, 2026-11-21)

## User report (verbatim, on the 062b0d7/dbdab67 build)
1. "mute cell, mutes all - it should only mute one cell"
2. "changing bpm in status bar doesnt change bpm if you play whole file with use bpm, it should be coupled somehow or disabled for file, idk"

## Root-cause analysis (orchestrator, code-level)
1. MUTING ALL: a whole-file run is ONE daemon job that plays BOTH live_loops. The per-cell
   mute now correctly resolves to that run's job and sends /stop-job(jobId) - but stopping
   the job stops the RUN, and the run IS both loops. Per-RUN scoping is what shipped; per-
   LOOP scoping is what the user needs. Two viable designs:
   a. Split whole-file runs into per-block jobs (each playable block gets its own /run-code
      with its own workspace key). Each loop then owns a job and per-cell stop/mute works
      natively. Risk: changes run semantics (jobs appear/disappear differently; the replace-
      session prelude interplay; notebook path unaffected). Needs an upstream check that a
      job per live_loop block is how the GUI manages sessions... the GUI runs per-buffer.
   b. Keep one job but mute via upstream loop control: Sonic Pi has no OSC verb to kill ONE
      loop inside a running job (jobs are the kill unit). NOT viable without upstream changes.
   => Design (a) is the only honest path; it must be scratch-verified against the REAL
      daemon before any wave dispatch (per-block /run-code, scope pushes per job, stop-job
      kills one loop, others keep playing).
2. BPM: the set is a Link-clock set; a file holding numeric use_bpm cannot be retuned by it
   (upstream thread-locals re-assert every loop cycle). User's direction: "coupled somehow
   or disabled for file". Honest options:
   a. DISABLE the item when a numeric session tempo is live: tooltip explains (set_link_bpm!
      cannot retune loops holding use_bpm), item visually disabled but still shows the file
      tempo. Click opens a message, not a dead input box.
   b. COUPLE: send use_bpm <bpm> to the NEXT run only - does not change the playing file.
      Misleading; rejected.
   c. For files WITHOUT use_bpm (or use_bpm :link), the set already works - keep it live.
   => (a)+(c): the item disables exactly when the set cannot work.
## Acceptance criteria
- [ ] Scratch-verified design: a probe against the real daemon proves per-block jobs + per-loop stop before implementation waves dispatch
- [ ] Mute cell on a whole-file play stops ONLY that cell's loop; the other loops keep playing (real-daemon e2e scenario)
- [ ] BPM item: disabled (with tooltip) while a numeric use_bpm file plays; live when the file has no tempo or uses :link (real-daemon e2e scenarios)
- [ ] e2e wire battery extended with the two new scenarios; red-first on the current build
- [ ] Full gates + just install + user retest
## Children
- per-loop mute via per-block jobs (bug) - scratch probe first
- bpm item disabled for use_bpm files (bug)
- e2e battery wave-3 scenarios (task, blocks the fixes)

## Session note (2026-11-21)
The first scratch-probe attempt bound the real server's ports directly and
its cleanup pkill killed the user's live daemon. Lesson recorded: probes
must ONLY use the tap harness (isolated HOME + forwarded taps), never raw
binds on the user's session ports. The user's window self-heals (cold boot
on next play).

## Proof of Work (wave-3 closure, 2026-11-22)

All three children completed (scratch gate + two fixes + battery), each with red-first tests
and real-daemon e2e proof.

User-facing outcomes:
- Mute cell on a whole-file play stops EXACTLY that cell's loop; the other loops keep
  playing (per-block runs, proven on the real daemon: block B logged 36 more cycles while
  block A went silent).
- The tempo item explains itself instead of opening a dead input while a numeric use_bpm
  file plays; it stays live for files without one.

Final-tip gates (d620fd5): unit battery 57 suites green; e2e wire battery 5/5 green on the
real daemon; integration 43 passing exit 0; tsc/lint/format clean; zero suppressions.

Residual: the user retest is pending on the fresh install (just install runs next); the
deaf-window infra class remains tracked by the zombie-adopt lineage.

## Proof of Work (CI reliability, 2026-11-22)

The GHA failures the user reported were NOT flaky tests - two real defects
masked by a local Sonic Pi install:

1. THE 15-MINUTE HANG: startRubyServer settles only on stdout; a spawn
   that never starts (missing launcher - CI runners have no
   /usr/lib/sonic-pi) emits 'error' and nothing else, so the boot promise
   stayed pending forever and the job timeout cancelled it with the
   culprit anonymous. Fixed: 'error' + pre-stdout 'exit' now settle the
   boot promise (wireBootFailure in run-cells.ts, settled flag guards
   double settlement), startServer drops the serverStarted claim on an
   aborted boot, boot-failure.test.js pins both shapes red-first
   (4254562).

2. STRUCTURAL GUARD: the unit battery has a 60s per-suite watchdog that
   kills and NAMES a hung suite (kill-proven with a deliberate hang
   probe) - a stall can no longer eat the job anonymously.

3. FLAKES THE GUARD EXPOSED (each fixed immediately):
   - graceful-exit restart expected an exact state triple that raced the
     fresh daemon's own /spider/ready (duplicate ready is correctly
     deduped) - now asserts the invariant (26c4774).
   - the restart test's fresh boot reached the machine's real install -
     CI has none; the suite now boots a stand-in like bootedMain does
     (1bed8e2). No unit test touches the machine's real install anymore.

Verification: CI run 46455163304 on dev4 tip 1bed8e2 = SUCCESS (build +
test + vsix smoke). Local: unit battery 58 suites green, e2e wire 5/5,
tsc/lint/format clean, 6+ consecutive green runs on the previously flaky
suite.

Residual: the integration label self-skips while a real server runs on
the machine; the e2e wire battery is not yet in CI (it needs ruby on the
runner) - follow-up candidate.
