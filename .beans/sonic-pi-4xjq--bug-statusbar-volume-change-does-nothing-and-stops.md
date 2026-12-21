---
# sonic-pi-4xjq
title: 'Bug: statusbar volume change does nothing and stops responding on second open (live report)'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T07:18:52Z
updated_at: 2026-11-20T20:14:07Z
parent: sonic-pi-6fiz
---

# Bug: statusbar volume change does nothing; not responding a second time

## User live report (this session, after the 988da58 install)
'changing volume on status bar does nothing, and it is not responding a second time'

## Research so far (orchestrator)
- Wire path verified in integration: mixer item -> popover -> Volume -> input box -> /mixer-output-volume(token, amp) reaches the daemon (ledger evidence in the extension-label run; suite asserts the send).
- Daemon path verified in 5.0.0 source: /mixer-output-volume -> set_volume!(vol, true, silent=false) -> studio.set_volume -> node_ctl amp + notify_mixer_settings -> /mixer/settings push (drive, output_volume) -> statusbar setMixerSettings merges volume + renderMixer. So on paper: change updates item text.
- 'Nothing' + 'second time unresponsive' suspects (need live evidence):
  1. REAL daemon token mismatch: senderContext token = ok on paper, but if the window ADOPTED (vs booted) your live daemon, guiUuid is from the booter log while set_volume is token-checked - a mismatch would print 'Invalid token' in spider-server stdout (~/.sonic-pi/log/spider-server.log). CHECK THE LOGS.
  2. modal chain: mixer QuickPick -> input box: in real VS Code (unlike the integration run's quickInput.accept driving), an InputBox opened while the QuickPick is disposing may not appear (known VS Code quick-input quirk); then the popover flow looks dead and 'second time' = still dead (the stuck QuickPick keeps modal focus). No ignoreFocusOut anywhere; no dispose-between.
  3. The daemon DID change master volume but the ITEM text kept the old value (push not arriving / push arriving before render) -> user perceives 'no change'.
- Reproduction need from user: what exactly happens step by step (item click -> popover appears? volume entry -> input appears? number typed -> item text changed? sound didn't change?) + which window state (daemon booted by this window? adopted? after Restart Server?).

## Fix direction (pending the live evidence; all unit/comm-proofed)
- If (2): between QuickPick dismissal and showInputBox add the exist+restore pattern (close the pick fully before opening the box; single chained flow preserved for the integration suite).
- If (1): adopt-mode token bug -> the volume send must ride the adopted daemon token (same fix class as the keepalive token work).
- If (3): render the volume optimistically on set (like the stereo/mono optimistic state in 5jo6) and reconcile on the push - honest + responsive regardless of push timing.

## Acceptance criteria
- [x] Live logs inspected; root cause named INSIDE this bean with evidence (spider-server.log lines / extension host log lines)
- [x] The exact broken step reproduces in a unit/integration test red-first
- [x] Fix green; npm test + run-unit + integration battery green; budgets; zero suppressions

## Orchestrator log forensics (the live session, ~08:12-08:15)

CHAIN OF EVENTS reconstructed from ~/.sonic-pi/log/{spider,daemon,gui}.log + window2 exthost output logs:
1. Daemon.log: kill-switch suicides at 08:13:48, 08:14:48, 08:15:42 (3 cycles, 45s each = the daemon kill switch with ZERO keep-alives ever arriving: 'Kill switch timed out').
2. Window2 log at 08:12: 'Attaching to running Sonic Pi server (ports 37374/37375)' -> '/proc' scan found a ZOMBIE spider cmdline from the 01:35 boot; 'keep-alive goes to its port 38986' = booter-log LAST 'Selected ports' - 38986 IS the 01:35:39 boot's daemon port. Both the stale /proc cmdline AND the stale booter log agree: the window adopted a 01:35-era daemon generation.
3. 'Lost contact' + 'reply port already bound' cycles; user's volume clicks landed on dead ports ('Setting volume' never appears in spider.log AT ALL - the OSC never reached a live spider).
4. At 08:13:16+ a window flow shows the CORRECT fresh path: 'Daemon Out: 38754 38750 38749 38751 38752 -1755798391' + keep-alive TO 38754 + /spider/ready + v5.0 welcome - the fresh-boot parse works (multi-port line parses, keepalive arms: no suicide in this window's cycle).
5. ROOT CHAIN: zombie spider process(es) in /proc (from 01:35 boots, kept alive via daemon detached+unref + TOMBS in /proc misleading the scanner) + stale booter-log tail raced the volume flow: attach adopts WRONG generation, keep-alive pings the wrong port, kill-switch suicides cascade, every volume target dead.
6. ALSO: window3's log shows THREE back-to-back adopt attempts of 37352/37353 with 'reply port already bound' - a second window (or a stale extension host adjacently) held the reply port - user had MULTIPLE windows open.

Fix direction (production, red-first): the adopt path must LIVENESS-CHECK the route before claiming it: ping daemonPort (/daemon/keep-alive ONCE or /version roundtrip) + verify the /proc spider pid is alive-cmdline-current; a dead adopt must fall through to managed boot (today the scanner returns zombie cmdlines). Also: on 'Lost contact', clear the stale booter log tail (or latch lastVerifiedToken) so repeated attach cycles don't re-adopt the same corpse.
Recording 4xjq fix scope; keep this bean's standalone nature (volume UX was a SYMPTOM, the zombie-adopt is the disease).

## Summary of Changes

Liveness-gated daemon adoption. The window no longer claims a /proc spider
route just because a cmdline exists: adoption probes the route with a
/version roundtrip on a bound ephemeral reply port and only adopts when the
spider answers; the booter-log keep-alive route only pairs when its ports
line names the scanned spider; a silent route falls through to the managed
boot. Landing in src/attach.ts (probeSpider, probeRoute) +
src/source-runner/main.ts (adoptRunningServer, maybeFireRunning, injected
spiderProber seam). Daemon-death now surfaces as a 'stopped' state push
through consumeShutdownReport so the mixer item cannot claim a live server
while writing to a corpse.

Volume was a symptom; zombie-adopt was the disease (as the bean's research
already suspected). Killing the zombie-adopt class removes the dead-port
targets every volume click landed on.

## Proof of Work

- Red-first: node test/unit/attach-liveness.test.js against pre-fix
  behavior - 6 of 6 failed (adoption happened on cmdline alone; probe
  unheard). Green with the fix: 'all attach liveness tests passed'.
- Unit battery: node test/run-unit.js - 'unit battery passed: 54 suites'.
- Integration: npm run test:integration - exit 0, 43 passing
  (extension label) + attach + takeover each 1 passing, 0 failing.
- attach suite asserts the wire evidence: the window probes /version with
  the app token before adoption, no second daemon boots, the play lands on
  the app's spider port, keep-alive reaches the app daemon port.
- Lint budgets: eslint clean (zero suppressions), prettier clean, tsc
  clean; src/source-runner/main.ts exactly 1000/1000 lines, all functions
  <100 lines.
- Merged dev4 (fast-forward) at 0cada28; gates re-run green on the merged
  tip.

Residual: none for the fix; the unit battery in a cold worktree can stall
on suites that boot the real harness (environmental, not fix-related -
suites pass individually and in the repo checkout).

## Summary of Changes

Liveness-gated daemon adoption. The window no longer claims a /proc spider route just because a cmdline exists: adoption probes the route with a /version roundtrip on a bound ephemeral reply port and only adopts when the spider answers; the booter-log keep-alive route only pairs when its ports line names the scanned spider; a silent route falls through to the managed boot. Landed in src/attach.ts (probeSpider, probeRoute) + src/source-runner/main.ts (adoptRunningServer, maybeFireRunning, injected spiderProber seam). Daemon-death now surfaces as a 'stopped' state push through consumeShutdownReport so the mixer item cannot claim a live server while writing to a corpse.

Volume was a symptom; zombie-adopt was the disease (as the bean's research suspected). Killing the zombie-adopt class removes the dead-port targets every volume click landed on.

## Proof of Work

- Red-first: node test/unit/attach-liveness.test.js against pre-fix behavior - 6 of 6 failed (adoption happened on cmdline alone; probe unheard). Green with the fix: 'all attach liveness tests passed'.
- Unit battery: node test/run-unit.js - 'unit battery passed: 54 suites'.
- Integration: npm run test:integration - exit 0, 43 passing (extension label) + attach + takeover each 1 passing, 0 failing.
- attach suite asserts the wire evidence: the window probes /version with the app token before adoption, no second daemon boots, the play lands on the app's spider port, keep-alive reaches the app daemon port.
- Lint budgets: eslint clean (zero suppressions), prettier clean, tsc clean; src/source-runner/main.ts exactly 1000/1000 lines.
- Merged dev4 (fast-forward) at 0cada28; gates re-run green on the merged tip.

Residual: none for the fix; the unit battery in a cold worktree can stall on suites that boot the real harness (environmental, not fix-related - suites pass individually and in the repo checkout).
