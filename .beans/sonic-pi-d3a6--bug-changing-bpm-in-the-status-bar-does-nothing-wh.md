---
# sonic-pi-d3a6
title: 'Bug: changing bpm in the status bar does nothing when playing a file with use_bpm'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:09:26Z
updated_at: 2026-11-21T12:54:42Z
parent: sonic-pi-mei4
---

# Bug: changing bpm in the status bar does nothing when playing a file with use_bpm (user live report, dev4 build)

## User report (2026-11-20)
"changing bpm in status bar does nothing when playing file with use_bpm"

## Context from shipped work (verify, don't re-derive)
- **Bpm honest display** shipped under "Bug: status bar always shows 60 bpm (Link item stuck at default)": the item hides until a real /link-bpm or /use-bpm push arrives; click-to-set sends the BPM-set flow.
- The BPM-set path: setLinkBpm (src/source-runner/main.ts) sends /run-code with workspace 'link-bpm-set' + silent flag, calling set_link_bpm! — Link tempo ONLY, explicitly non-replacing, non-silent-to-effects.

## Hypotheses to check (triage)
1. **use_bpm precedence is the real semantics, not a bug in the setter**: a running live_loop that called use_bpm re-asserts its own bpm every loop iteration; set_link_bpm! changes Link's tempo, but any use_bpm in the playing code pins that thread's bpm. Verify what Sonic Pi 5 actually does: does set_link_bpm! override use_bpm threads or lose to them? If the latter, the honest fix is either (a) UI messaging ("beats overrun by use_bpm") or (b) a different set path (use_bpm! at the top-level run). Do NOT ship a fake fix.
2. The set may silently fail when a run is live: link-bpm-set goes out as /run-code — if runReplacesSession is on, does the bpm-set run replace/stop the playing session (stopAllJobs in runCode)? That would be destructive. Or conversely the send may be swallowed while jobs are live.
3. The item may be showing a STALE bpm after the set (display bug masking a working set) — check /link-bpm push-back after the set: does the item text update?

## Acceptance criteria
- [ ] Root cause named with evidence: what happens on the wire when clicking set-bpm while a use_bpm file plays (spider log / daemon log lines + the OSC the extension sent)
- [ ] The user-visible semantics decided and implemented honestly: either the set works with use_bpm playing (whatever upstream mechanism makes that true), or the UI says why it cannot
- [ ] Red-first test for the exact reported scenario (use_bpm file playing → set bpm → observed result asserted on the wire)
- [ ] npm test green, integration green, budgets, zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules
- /home/blaze/.agents/skills/typescript/SKILL.md - TS feel of src/link-label.ts + statusbar.ts

## Triage verdict (delegated research worker, dev4 + /usr/lib/sonic-pi 5.0, 2026-11-20)

NOT a wire bug - upstream semantics, verified in daemon source. The set
succeeds, the engine tempo changes, the label updates, and the music keeps
its old tempo, because:
- The item drives set_link_bpm! -> /clock/tempo/set (Link timeline tempo
  only). core.rb:3993-3996, link_api.rb:170-176.
- A live_loop holding numeric use_bpm re-asserts its own bpm every cycle
  (thread locals restored per loop iteration, runtime.rb:1594-1595);
  set_link_bpm! never rewrites mode to :link (core.rb:4005-4010 says it
  only affects threads IN Link BPM mode).
- The set is NOT destructive (replaceSession false bypasses stopAllJobs)
  and NOT swallowed - /run-code with workspace 'link-bpm-set', silent=1.
  Side effect: a phantom job id + cell key 'link-bpm-set' in liveRuns.

Root cause in one sentence: the status-bar item is a LINK tempo control
but presents as a SESSION tempo control; any numeric use_bpm file (the
common case) makes it a no-op by upstream design.

Honest fix = Option B (recommended by triage): keep the wire identical,
make the LABEL tell the truth: render both tempos when they differ
('90 bpm · link 124' via formatTempoLabel in link-label.ts), tooltip
states "playing code holds use_bpm 90 - only use_bpm :link code follows
this", one log line after the set naming the fact. Option A (make it
actually retune running use_bpm loops) has no known upstream mechanism
and needs a live experiment before shipping anything.

## Acceptance criteria (triaged)
- [ ] Wire regression pin: setting bpm from a numeric-use_bpm play emits exactly one /run-code [token, "set_link_bpm! N", "link-bpm-set", 1] and zero /stop-all-jobs (extend test/unit/link-status.test.js:130-149)
- [ ] Label renders BOTH tempos when both known and differing (link-label.ts pure function, new unit test); tooltip names the use_bpm fact
- [ ] Single-tempo case unchanged: only /use-bpm 90 -> one number, no false Link claim
- [ ] Input-box prefill unchanged (getCurrentBpm same value; integration suite untouched)
- [ ] main.ts:886-899 comment cites runtime.rb:115-117/310-317 + core.rb:3993-4010; npm test green, zero suppressions

## Proof of Work

- Verdict per triage: NOT a wire bug - upstream Link-vs-use_bpm semantics; fixed honestly per Option B.
- Wire regression pin (observed): test/unit/link-status.test.js 'setLinkBpm sends a silent no-replace run and never stops the session' - one /run-code [token, set_link_bpm! N, link-bpm-set, 1], zero /stop-all-jobs.
- Dual-tempo label verified: formatTempoLabel({linkBpm:122.5, sessionBpm:120, peers:3}) -> '$(watch) 120 bpm · link 122.5 · ⇄3' (rendered both, tooltip names the use_bpm fact).
- Gates on the merged dev4 tip: node test/run-unit.js = 56 suites passed; npx tsc clean; lint + format clean; npm run test:integration exit 0 (43 passing, including the updated dual-tempo assertion in server-lifecycle).
- Commit d32bcec (code) + 7fb2fc2 (integration label follow-up).

Residual: whether a run can ever retune numeric-use_bpm loops stays unproven (needs a live experiment); the label states the fact, not a promise.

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

## Proof of Work (rework, 2026-11-21)

- User rule implemented: ONE tempo on the item - the file's/use_bpm tempo wins (sessionBpm ?? linkBpm in formatTempoLabel and getCurrentBpm); Link's clock tempo shows only when the file reported none. The dual display was removed.
- Red-first: link-label.test.js + statusbar.test.js updated tests failed against the dual display ('$(watch) 90 bpm · link 124 · ⇄2' vs required single value), pass after.
- REAL-DAEMON proof: e2e wire battery 'bpm: one set_link_bpm! run and one tempo on the item' GREEN (asserts exactly one set_link_bpm! /run-code with the silent link-bpm-set workspace AND exactly one tempo value rendered).
- Integration: server-lifecycle tempo test updated to the one-tempo rule; full battery 43 passing exit 0.
- Gates at final tip: unit 56 green; e2e 3/3 green; tsc/lint/format clean.

Residual: retuning a RUNNING numeric-use_bpm loop from the item remains impossible upstream (no wire verb); the tooltip states the fact. A live experiment could revisit.
