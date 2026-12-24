---
# sonic-pi-jt7x
title: 'Bug P1: UI batch - lying checkInstall, cue tree never repaints, unhandled play rejection, cancellation id misattribution, undisposed codelens listeners'
status: scrapped
type: bug
priority: high
created_at: 2026-12-21T22:19:41Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (ui-files reviewer P1s, parent-verified where noted)

1. src/extension.ts:36-40 (VERIFIED) - checkInstall sets sonicPiInstalled true unconditionally and reports "All Good!": the command lies. Fix: call the runner's path probe or delete the command.
2. src/cue-inspector.ts (VERIFIED - no onDidChangeTreeData member) - cues land via cueStore.add but the tree never repaints until an unrelated event. Fix: CueStore onChanged callback -> onDidChangeTreeData (also fire on pause/resume/clear/filter).
3. src/extension.ts:131 - void notebookController.playCellFromURI(...) discards a promise that throws for a never-played cell (notebook.ts:293) - the exact first-play keybinding case gets an unhandled rejection instead of the message. Fix: catch + showErrorMessage (or move the message into playCellFromURI).
4. src/notebook.ts:393-399 - onCancellationRequested routes the silence script through RunResolvers; the daemon's /run/started for the stop-script consumes the OLDEST pending entry, mis-attributing job ids when a real run is queued. Fix: flag cancellation resolvers and skip them in startRun.
5. src/codelenses.ts:33-35 (VERIFIED shape) - the provider subscribes to onDidChangeConfiguration/onDidChangeTextDocument and never disposes them; the text-document event fires on every keystroke in ANY language, re-running provideCodeLenses for all documents. Fix: take disposables into subscriptions and filter by languageId === 'sonic-pi'.

## Acceptance criteria

[ ] red-first unit per fix; npm test green; budgets; zero suppressions

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
