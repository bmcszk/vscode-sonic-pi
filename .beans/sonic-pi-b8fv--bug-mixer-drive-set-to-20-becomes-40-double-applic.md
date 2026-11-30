---
# sonic-pi-b8fv
title: 'Bug: mixer drive set to 2.0 becomes 4.0 (double-application or unit confusion)'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:09:34Z
updated_at: 2026-11-21T12:54:42Z
parent: sonic-pi-mei4
---

# Bug: changing drive in the mixer popover to 2.0 results in 4.0 (user live report, dev4 build)

## User report (2026-11-20)
"changing drive to 2.0 changes it to 4.0"

## Context from shipped work (verify, don't re-derive)
- Mixer popover shipped under "Mixer popover from the statusbar: volume, drive, LPF/HPF, mono/invert - live from /mixer/settings (F3)"; drive setter sends /mixer-drive(token, value, ?) — see the integration assertion: message.args[1] ≈ value, message.args[2] === 1.
- /mixer-drive daemon side → set_mix_drive! likely expects a LINEAR multiplier, and the daemon may apply or report it differently (e.g. amplitude-to-dB conversions in the mixer, or the push-back /mixer/settings reporting a different unit than the set).
- Suspect a unit/base confusion: 2.0 → 4.0 looks like a doubling of a doubling (2^2), i.e. the setter may be applied twice, or an amplitude→power (square) conversion on display, or the prompt flow re-sends the already-applied value which compounds (set(2) → state 2 → next set reads 2 and re-applies → 4).

## Hypotheses to check (triage)
1. Double-application: entry point sends /mixer-drive twice (e.g. optimistic update + the real send both driving), or the input box flow double-fires the commit.
2. Unit confusion: drive set as amplitude but reported as power (x²) — 2.0 → 4.0 could be the /mixer/settings push rendering amp²; check what value the daemon's set_mix_drive! expects (upstream sonic-pi source: app/server/ruby/mixer.rb get/set mixer drive semantics) and what the statusbar renders.
3. The prompt flow preselects the current value and a re-accept resends it — but user typed 2.0 once and SAW 4.0, so a pure resend of 2.0 would still show 2.0; the compound theory only holds if the value is APPLIED twice cumulatively.

## Acceptance criteria
- [ ] Root cause named with evidence: the exact OSC payloads on the wire (set + push-back) for one user action "set drive 2.0"
- [ ] Upstream semantics verified (sonic-pi mixer.rb drive units) and cited in the bean
- [ ] Red-first test: set drive 2.0 → item/push-back must read 2.0 (or the honest converted value with the unit shown)
- [ ] npm test green, integration green, budgets, zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules
- /home/blaze/.agents/skills/typescript/SKILL.md - TS feel of src/mixer-panel.ts + statusbar.ts

## Triage verdict (delegated research worker, dev4 + /usr/lib/sonic-pi 5.0, 2026-11-20)

Ruled out by evidence: a double SEND (single call path, single commit) and
an x2 push-back (/mixer/settings pushes the stored linear value verbatim;
notify_mixer_settings has exactly two callers; upstream synth is a linear
multiply, mixer.scd:65-66; no amplitude-power conversion exists).

Confirmed real defect (independent of the 4.0 symptom): whole-number drive
rides the wire as OSC int, not float - osc-js typeTag picks 'i' for 2.0
because parseFloat yields a whole JS number; upstream reads the arg as
Integer then to_f's it; also Int32-wraps huge entries (1e10 -> 1410065408).
The prompt itself advertises 2.0.

Most probable 4.0 mechanism (needs field confirmation): the box commits
twice - handleMixerQuickPick has no re-entry guard, an undefined input is
indistinguishable from cancel, and both suites bypass the input box so no
test can see it. One douBle commit of a pre-filled 2.0 = exactly the
reported 2.0 -> 4.0. It is the only doubling mechanism in this codebase.

DISCRIMINATOR for the user: check ~/.sonic-pi/log/spider.log for
'Studio - Setting drive to' lines around the report - ONE line means one
commit carried 4.0 (box pre-fetch bug); TWO identical lines means the
double-commit guard is the fix.

Fix design: (1) parseDriveInput helper - finite, strictly positive, no
optimistic state write; (2) force float on the wire (Math.fround or
explicit float arg) so whole numbers are 'f' tagged; (3) non-reentrant
showMixerQuickPick (inFlight flag) so a second dispatch cannot commit
twice; no main.ts/daemon contract changes.

## Acceptance criteria (triaged)
- [ ] parseDriveInput: '2.0'/'2'/'2.00'/' 2.0 ' -> one setDrive call with 2; '0'/'-1'/'abc'/'' -> no send, state unchanged (test/unit/mixer-panel.test.js)
- [ ] setDrive(2) packs /mixer-drive with a FLOAT tag for amp; roundtrip exact for 2, 1.5, 4 (test/unit/mixer.test.js)
- [ ] Double-dispatch guard: two showMixerQuickPick invocations while the first awaits -> exactly one setDrive (test/unit/statusbar.test.js)
- [ ] Integration: setDriveForTest(2) -> fake daemon sees [token, 2, 1] float-tagged; mixer-settings push renders 'drive 2.0'; one action = one wire message
- [ ] spider.log discriminator checked and its result recorded here; npm test green; budgets; zero suppressions

## Work log (worker)

Discriminator check: `~/.sonic-pi/log/spider.log` contains **zero** `Studio - Setting drive to` lines — this is structural (the extension sends `silent=1` which suppresses the only log site in `studio.rb:349`). The log presence/absence therefore cannot discriminate between the one-commit vs two-commit mechanisms; the unit tests for the non-reentrant guard are the real signal.

Starting RED phase: extending the three unit test files per acceptance criteria.

## Proof of Work

- Discriminator: ~/.sonic-pi/log/spider.log has ZERO 'Studio - Setting drive to' lines (silent=1 suppresses the only log site) - the log cannot discriminate; the non-reentrant guard tests are the real signal.
- Red-first (worker report, consistent with suite output): parseDriveInput tests (accept 2/2.0/2.00/' 2.0 '/1.5; reject 0/-1/abc/empty/NaN/Infinity), float-tag roundtrip exactness (2, 1.5, 4), double-dispatch guard (exactly one setDrive).
- Wire fix verified in src/source-runner/senders.ts: TypedMessage with explicit {type:'f'} for amp - whole numbers no longer ride as OSC int.
- Gates on the merged dev4 tip: node test/run-unit.js = 56 suites passed; npx tsc clean; lint + format clean; integration exit 0.
- Commit 9483992.

Residual: the 4.0 field incident's exact mechanism (double commit vs pre-filled value) is unprovable from logs (no log site); both contributing defects are fixed, so the class is closed.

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

## ROOT CAUSE FOUND (e2e wire battery, real daemon, 2026-11-21)

The extension's wire is CORRECT: /mixer-drive(token, 2.0 float, 1). The
REAL daemon echoes /mixer/settings [4, 1]. The doubling happens upstream:

set_drive!(amount) (sound.rb:2409-2416) is NOT a linear gain setter. It
clamps amount to 0..1 and converts dB-linear: gain = 0.25 * 16**amount.
The extension passes its linear amp (2.0) as that 0..1 amount; it clamps
to 1 -> gain = 0.25*16 = 4.0. EVERY entry above 1 becomes exactly 4.0
(the user's report, exactly). The GUI avoids this because its Drive
slider works in the 0..1 amount space.

FIX: the extension must convert linear amp <-> amount:
amount = log(gain/0.25) / log(16)  (inverse of the upstream mapping,
sound.rb:2324 documents the same inverse). Drive prompt/item should
speak the 0..1 amount scale (like the GUI), or accept gain and convert
before send. Decision recorded: convert at the seam (senders), keep the
0..1 user scale in the UI to match the real GUI's Drive control.

Evidence: e2e battery output (real daemon): gui->daemon /mixer-drive
[token,2,1] tags=,ifi; daemon->gui /mixer/settings [4,1].

## Proof of Work (rework, 2026-11-21)

- ROOT CAUSE (proven on the real daemon by the e2e battery): upstream set_drive! is dB-linear over a 0..1 amount - gain = 0.25 * 16**amount (sound.rb:2409-2416). The extension sent its linear gain as that amount; 2.0 clamped to 1 => 0.25*16 = 4.0. Exactly the user's report.
- Fix: senders convert linear gain -> amount (gainToDriveAmount, the exact inverse); parseDriveInput clamps to the 0.25..4.0 band the upstream Drive actually spans.
- REAL-DAEMON proof: e2e wire battery 'drive' scenario GREEN - user entry 2.0 rides the wire as amount 0.75 (float-tagged) and the REAL daemon echoes /mixer/settings [2, 1]: the item reads drive 2.0. This is the tier that found what unit fakes could not (their daemon-side semantics were fabricated).
- Integration drive assertion updated to the amount contract; full battery 43 passing exit 0.
- Gates at final tip: unit 56 green; e2e 3/3 green; tsc/lint/format clean.

Residual: the deaf-window infra class (spider push refusals observed in the user's logs) can still make ANY item show stale values; tracked under the zombie-adopt lineage.
