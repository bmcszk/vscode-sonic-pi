---
# sonic-pi-lvo0
title: 'Epic: wave 3 - per-loop mute scoping + honest bpm coupling'
status: todo
type: epic
created_at: 2026-11-21T15:14:35Z
updated_at: 2026-11-21T15:14:35Z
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
