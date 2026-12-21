---
# sonic-pi-hc5j
title: 'Task P2: runner hygiene batch - boot-failure leak, generation resets, keep-alive/buffer races, cell-key separator, deactivate leaks'
status: scrapped
type: task
priority: normal
created_at: 2026-12-21T22:20:11Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (src-runner reviewer MEDIUMs 12-28, parent spot-checked; full evidence in reviews/re-master.src-runner.md)

1. daemonProcess set before boot validation; a failed boot (bad stdout line, later spawn error) leaks the detached daemon and leaves daemonProcess stale - next Play spawns a SECOND daemon, later shutdown targets the wrong child (main.ts:332-340,539).
2. Generation-reset cluster follow-ups: stale announcedRuns suppresses onRunStarted for a reused job id; takeOverConnection resets neither maps nor auto-start flags; reportDaemonRetired called twice per shutdown orphans the pre-wait send queue promise (user Play mid-restart never delivers) (main.ts:489-501,625-636,642,662,695-699).
3. osc-handlers /exited-during-shutdown (osc-handlers.ts:246-257) clears liveJobs without firing onRunEnded for the open set and has no hook to clear Main's keep-alive: run consumers never learn jobs ended; keep-alive keeps pinging after runtime exit.
4. onServerRestart fires only on takeover (main.ts:597): daemonDied, stopServer and runtime /exited leave stale stop-cell lenses, muted titles, badges, playing lines and flash docks (extension.ts:411-421,461-464 are the only cleanup).
5. Non-empty-selection unmute re-runs stored blocks at offset 0: unmuted-block flashes report from line 1 (extension.ts:305-313).
6. File-run prep (notebookFlashMap.clear + dockFileRun) lives only in runFileCode: editor Run and run-on-save skip it, so a notebook run's stale spans kill file flashes and no dock records the document (extension.ts:381-382 vs 766-772,785-803).
7. Custom-extension-empty error shows once per open editor (main.ts:257-272 - move out of the loop).
8. Windows path: daemonLauncherPathFor root-layout fallback overwritten for win32 (main.ts:216-218).
9. Receiver bind errors other than EADDRINUSE swallowed silently (main.ts:82-84).
10. bpm gate refuses to open on ANY /use-bpm push incl. Link-mode runs it exists to control (extension.ts:525-536; osc-handlers.ts:103-109 comment says the runtime reports the tempo the run holds, Link or not).
11. Editor-close counts only .pi tabs - closing the last .pi while a notebook is open stops the server (extension.ts:727-740).
12. keepAliveFailures never reset on success - three isolated hiccups over a session kill a healthy daemon (main.ts:107,471-479).
13. pendingBeautify: single slot + buffer-id-only timers reject the wrong promise / hang one forever (main.ts:807-830).
14. takeOverConnection /daemon/exit sender never disposed - one leaked bound socket per takeover (main.ts:709-710).
15. Send-queue dispose discards pending /exit if the socket has not finished connecting (main.ts:645-646; oscsender.ts:86-90); armSendQueue disposes its predecessor synchronously, dropping pending sends.
16. armSendQueue's OscSender registers no onError - run-code sender socket errors silently swallowed (oscsender.ts:45-49; main.ts:689-692).
17. deactivate() is empty while Main owns a keep-alive interval, sockets, watchers and a decoration type; registerCueInspector's createTreeView is never subscribed - reload leaks (extension.ts:966,600; main.ts:245-289,481-484).
18. CELL_KEY_SEPARATOR '|' corrupts keys for blocks containing '|' (Ruby block params do |x|) - stop/mute never match (run-cells.ts:10,20).
19. attach.ts takeOverRoute takes the LAST port/token match of the regex scan - wrong-route risk on multi-line daemon output (attach.ts:78-86,155-164).

## Acceptance criteria

[ ] Each numbered fix red-first where a test can reach it; grep proofs for pure deletions
[ ] npm test + integration + wire 5/5 green; budgets hold; zero suppressions

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
