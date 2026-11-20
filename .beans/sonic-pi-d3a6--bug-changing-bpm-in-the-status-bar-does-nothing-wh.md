---
# sonic-pi-d3a6
title: 'Bug: changing bpm in the status bar does nothing when playing a file with use_bpm'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:09:26Z
updated_at: 2026-11-20T22:47:41Z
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
