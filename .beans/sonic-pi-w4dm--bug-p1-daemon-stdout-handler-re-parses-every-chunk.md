---
# sonic-pi-w4dm
title: 'Bug P1: daemon stdout handler re-parses every chunk - false aborts and mid-session send-queue/cue re-arms'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T22:19:06Z
updated_at: 2026-12-24T01:14:20Z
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

## Proof of Work

- RED (worker, 2026-12-24T01:07:42Z): daemon-start-guard "daemon port must stay on the boot value" 49990 !== 38880 and split-chunk buffering 10 !== 38880 (2 of 7 failed).
- Fix (937396e, parent-reviewed diff + gates re-run): settled.value checked before parsing (later chunks log-and-return); chunks split on newline with the partial tail carried between chunks; boot parse semantics preserved.
- Parent verification on 937396e: unit battery 63/63, lint 0, tsc clean, format clean; main.ts 994 <= 1000.
- Residual: none - the guard is permanent; re-parse of post-boot chunks cannot recur.
