---
# sonic-pi-b8fv
title: 'Bug: mixer drive set to 2.0 becomes 4.0 (double-application or unit confusion)'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:09:34Z
updated_at: 2026-11-20T22:47:42Z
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
