---
# sonic-pi-zsy8
title: 'Bug P1: mixer settings watcher watches a nonexistent config section - invertStereo/forceMono never sent'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T22:19:06Z
updated_at: 2026-12-24T01:14:20Z
parent: sonic-pi-on6u
---

## Root cause (parent-verified)

main.ts:285 watches `event.affectsConfiguration('sonicpieditor')` but the extension's settings section is `vscode-sonic-pi` (every config read uses that prefix; package.json configuration title "Sonic Pi"), so the watcher never fires; :269 also references command id `sonicpieditor.launchSonicPiServerCustomExtension` (verify against package.json contributes.commands - likely a stale id). updateMixerSettings() (:667) is never invoked at boot either, so configured invertStereo/forceMono mixer settings never reach the daemon.

## Fix direction

Watch 'vscode-sonic-pi'; fix the openSettings command id if stale; invoke updateMixerSettings() once when the server connects (boot path) so persisted settings apply.

## Acceptance criteria

[ ] red-first unit: changing a vscode-sonic-pi mixer setting fires updateMixerSettings (spy seam)
[ ] server boot applies stored mixer settings once (red-first)
[ ] npm test green

Estimate: 1h human dev

## Proof of Work

- RED (worker, 2026-12-24T01:07:42Z): watcher call count 0 !== 1; boot apply 0 !== 1; stale sonicpieditor.launchSonicPiServerCustomExtension key vs the contributed vscode-sonic-pi.launchSonicPiServerCustomExtension.
- Fix (fd96f22, parent-reviewed diff + gates re-run): the watcher watches "vscode-sonic-pi"; the hint opens the contributed setting key; updateMixerSettings() runs once after the boot receiver setup, so stored invertStereo/forceMono reach the daemon.
- Parent verification on fd96f22: unit battery 63/63, lint 0, tsc clean, format clean.
- Residual: none.
