---
# sonic-pi-zsy8
title: 'Bug P1: mixer settings watcher watches a nonexistent config section - invertStereo/forceMono never sent'
status: draft
type: bug
priority: high
created_at: 2026-12-21T22:19:06Z
updated_at: 2026-12-21T22:19:06Z
parent: sonic-pi-p1fk
---

## Root cause (parent-verified)

main.ts:285 watches `event.affectsConfiguration('sonicpieditor')` but the extension's settings section is `vscode-sonic-pi` (every config read uses that prefix; package.json configuration title "Sonic Pi"), so the watcher never fires; :269 also references command id `sonicpieditor.launchSonicPiServerCustomExtension` (verify against package.json contributes.commands - likely a stale id). updateMixerSettings() (:667) is never invoked at boot either, so configured invertStereo/forceMono mixer settings never reach the daemon.

## Fix direction

Watch 'vscode-sonic-pi'; fix the openSettings command id if stale; invoke updateMixerSettings() once when the server connects (boot path) so persisted settings apply.

## Acceptance criteria

[ ] red-first unit: changing a vscode-sonic-pi mixer setting fires updateMixerSettings (spy seam)
[ ] server boot applies stored mixer settings once (red-first)
[ ] npm test green
