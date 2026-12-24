---
# sonic-pi-w4dm
title: 'Bug P1: daemon stdout handler re-parses every chunk - false aborts and mid-session send-queue/cue re-arms'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T22:19:06Z
updated_at: 2026-12-24T01:01:07Z
parent: sonic-pi-on6u
---

## Root cause (parent-verified)

main.ts startRubyServer's stdout handler (~:541-561) parses parseDaemonStdout(data.toString()) on EVERY data chunk with no settled check and no line buffering: after boot, a later daemon line that fails to parse logs a false "aborting server start" (settled.value=true, reject no-op) and any later line ending in a number re-assigns daemonPort/guiListenToServerPort/guiUuid, re-arms the send queue via armSendQueue and re-creates the cue bench sender - orphaning in-flight sends and the bound cue socket mid-session.

## Fix direction

Check settled.value first (log-and-return), and parse line-buffered (split chunks on \n, carry the partial tail). A red-first unit: feed a valid ports line, then garbage, then another numeric line - assert daemonPort unchanged and one armSendQueue.

## Acceptance criteria

[ ] red-first unit pins: one parse, later chunks ignored (or only logged)
[ ] npm test green

Estimate: 2h human dev
