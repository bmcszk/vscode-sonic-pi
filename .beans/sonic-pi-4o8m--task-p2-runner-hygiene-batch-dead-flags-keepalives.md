---
# sonic-pi-4o8m
title: 'Task P2: runner hygiene batch (dead flags, keepalive/socket teardown, duplicate handler, output-pane steal)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-21T13:14:48Z
updated_at: 2026-12-21T14:28:45Z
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
