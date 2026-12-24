---
# sonic-pi-fxct
title: 'Task P2: UI polish batch - broken .pibook link, dock FIFO, render dedupe, arg parser spam, pass-through cleanups'
status: scrapped
type: task
priority: normal
created_at: 2026-12-21T22:20:28Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (ui-files reviewer P2s; full evidence in reviews/re-master.ui-files.md)

device-ports empty message await blocks the picker (fix: void or return); notebook serializer header link missing closing paren (broken link in every saved .pibook); cue-inspector insertSync emits invalid Ruby for non-symbol addresses; statusbar setLinkData/clearSessionBpm duplicate the 12-line render block (extract renderLink; clear tooltip on hide); playing-lines endAllRuns leaves unpaintable ActiveLines until TTL; flash-docks pendingRun single slot silently drops the first of two back-to-back runs (make FIFO); live-loop-badges \n vs /\r?\n/ splitter mismatch (one shared splitter); mixer-panel drive error text omits the clamp range the prompt names; notebook playCellFromURI mixes intent + mechanism (extract findCellByUri); notebook workingCopy preamble copy-pasted x3 (one helper); argsParser findControl regex-from-varName + reachable console.error spam (word-boundary test, drop the error); dead NB_DEBUG env block (delete); notebookFlashMap constructed twice (drop the default parameter); statusbar rememberVolume one-line property (inline); cue-inspector five store pass-throughs (expose the store).

## Acceptance criteria

[ ] behavior-neutral unless noted (link fix, insertSync guard are behavior fixes - red-first); existing tests stay green or the edit is recorded
[ ] npm test green; budgets; zero suppressions

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
