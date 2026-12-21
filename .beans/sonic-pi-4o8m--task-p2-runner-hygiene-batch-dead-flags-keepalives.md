---
# sonic-pi-4o8m
title: 'Task P2: runner hygiene batch (dead flags, keepalive/socket teardown, duplicate handler, output-pane steal)'
status: completed
type: task
priority: normal
created_at: 2026-12-21T13:14:48Z
updated_at: 2026-12-21T16:02:57Z
parent: sonic-pi-hzc0
blocked_by:
    - sonic-pi-6irz
    - sonic-pi-0o2n
---

# Task (P2): runner hygiene batch - the src-runner audit's P2 findings

## Findings (src-runner reviewer, file:line evidence, verified where noted)
1. daemonExitRequested is written (main.ts:142,608,646,658 + osc-handlers.ts:43 interface) but
   never read; the /exited-during-shutdown guard actually works via consumeShutdownReport.
   Dead state that reads as a safety mechanism. Fix: drop the field + interface entry + 4
   assignments, or make stopForRuntimeExit consult it (one decision).
2. Keepalive timer + sender socket never torn down on stopServer/daemonDied paths that bypass
   takeOverConnection: after a deliberate Stop Server the 1s keepalive keeps erroring a dead
   port (3 strikes -> daemonDied logs 'Lost contact' after a deliberate stop); OscSender has no
   close() so the dgram socket leaks. Fix: clearKeepAlive() at the top of stopServer + in
   reportDaemonRetired; add OscSender.dispose() and call it where senders are dropped.
3. Main.onReplyPortTaken (main.ts:739-764) is a byte-for-byte duplicate of osc-handlers.ts:354-378
   and has no caller. Fix: delete (25 lines back under budget).
4. The receiver OSC socket leaks on every restart/takeover: registerOscHandlers (osc-handlers.ts:
   66-88) discards the instance; a re-bind with exclusive:true hits our OWN socket ->
   EADDRINUSE -> onReplyPortTaken -> the 'another window is showing the run logs' lie with no
   second window. receiver-recovery.test.js passes only because FakeOsc.open() is a no-op. Fix:
   return the osc instance, store it on Main, osc.close() before re-opening.
5. initializeOutputChannels (main.ts:194-195) .show()s both channels on every activation -
   pops the Output pane at VS Code startup for users who never started a server. Fix: drop the
   .show() calls (or gate on the first boot).
6. serverListenToGuiPort / scsynthPort / scsynthSendPort / serverSendToGuiPort are declared,
   initialised to -1, and never read (main.ts:101-105, 242-247). Fix: delete the four.

## Acceptance criteria
- [ ] Each numbered fix red-first where a test can reach it (keepalive teardown, socket reuse,
     channel show); the pure deletions prove zero callers by grep
- [ ] npm test + integration + e2e wire battery green; budgets hold (deletion of #3 helps); zero suppressions

## Proof of Work

- RED/GREEN per item (worker, dated 2026-12-21): (1) daemonExitRequested deleted, grep zero matches; (2) keepalive teardown red (dead keepalive socket closed false!==true; deliberate stop leaves timer) -> green; OscSender.dispose() closes the dgram socket idempotently; send-queue senders disposed after /exit leaves on the old queue (deferred microtask); (3) Main.onReplyPortTaken deleted, grep zero matches in main.ts; (4) receiver close-before-rebind red (previous receiver socket closed false!==true) -> green; registerOscHandlers returns the osc instance, stored and closed on Main; (5) output pane red (activation pops Output pane 2!==0) -> green; both .show() calls removed, grep zero matches; (6) four dead port fields deleted, grep zero matches.
- Commits: 7ecfffd + bb20443 (parent-ordered budget trims, extension.ts 988) + 427247a (six items).
- Parent verification: merged into dev4; full integration bisect attributed a restart regression to the batch (own bean), fixed red-first in f0fa60a; final merged tip: unit battery 62/62, npm test full chain green, integration 43+2 passing, wire battery 5/5 on the real daemon, budgets main.ts ~980 / extension.ts 990, zero suppressions.
- Residual: takeOverConnection keeps a short-lived /daemon/exit sender undisposed until delivery (worker-noted, deliberate).
