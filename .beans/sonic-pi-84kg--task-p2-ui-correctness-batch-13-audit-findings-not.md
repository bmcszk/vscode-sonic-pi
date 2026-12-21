---
# sonic-pi-84kg
title: 'Task P2: UI correctness batch (13 audit findings: notebook stop scope, badge races, stale tempo, silent no-ops)'
status: completed
type: task
priority: normal
created_at: 2026-12-21T13:07:05Z
updated_at: 2026-12-21T15:19:58Z
parent: sonic-pi-hzc0
blocked_by:
    - sonic-pi-s45n
---

# Task (P2): UI correctness batch - the audit's remaining user-visible gaps

## Findings (UI reviewer, file:line evidence, severity MEDIUM)
1. src/notebook.ts:286-300 - stopNotebook stops EVERY open notebook + the whole session even
   when the cell belongs to a known working copy. Fix: locate the single working copy containing
   the cell; stopAllScripts only when none does.
2. src/notebook.ts:252-262 - notebook interrupt marks EVERY cell ended but stops only the
   interrupted jobs (cells keep sounding while shown stopped). Fix: end only executions whose
   jobs are stopped.
3. src/live-loop-scope.ts:30-39 - end(name) ignores jobid: re-running a live_loop can delete
   its own NEW badge when the old thread's scope-ended arrives after the new scope push
   (core.rb:2436/2468 order). Fix: end(name, jobid) deletes only the matching entry.
4. src/statusbar.ts:76-87 - a stopped server keeps a stale Link/tempo item and old bpm values
   (never reset; clearSessionBpm fires only on /runs/all-completed). Fix: hide linkItem + clear
   the three fields in the not-running branch.
5. src/device-ports.ts:118 + MIDI equivalent - empty device state is a silent no-op (picker
   shows only Refresh). Fix: one showInformationMessage on each empty path.
6. src/docs-browser.ts:112-114 + src/extension.ts:56 - docs preview silently does nothing when
   the server stopped between the two picker steps. Fix: surface 'Preview needs a running
   Sonic Pi server'.
7. src/live-loop-badges.ts:33-39 + src/source-runner/extension.ts:463-472 - badges do not
   repaint on document edits (drift onto the wrong row after lines shift). Fix:
   onDidChangeTextDocument repaint + decoration range spanning the header line.
8. src/codelenses.ts:190-194 - lensTitle says 'Load def' for a block that also plays sound
   (define + live_loop in one block runs both). Fix: 'Load def' only for a single top-level
   definition.
9. src/mixer-panel.ts:100-108 - volume/drive silently clamp out-of-range input while the
   error text promises rejection. Fix: reject out-of-range volume; keep drive clamp but name
   it in the prompt.
10. src/audio-device-picker.ts:73-77 - the 'restarts your running code' warning fires
    unconditionally (even for reopen, even when nothing plays). Fix: isRunning on DevicePrompt.
11. src/lsp/hover.ts:21 - {...markdown, language, value} drops the MarkdownString prototype
    (hover content may not render). Fix: build a real vscode.MarkdownString.
12. src/HoverProvider.ts:9-10 - getWordRangeAtPosition can return undefined -> full-document
    getText on whitespace hovers. Fix: return null when !range.
13. src/lsp/shared-client.ts:88-92 - boot keyed on onDidOpenTextDocument misses already-open
    documents at activation. Fix: sweep workspace.textDocuments after registering.

## Acceptance criteria
- [ ] Each numbered fix lands with its red-first unit test; gates green per batch
- [ ] npm test + integration + e2e wire battery green; budgets; zero suppressions

## Wave note

Item 13 (boot sweep for already-open documents) is owned by the didOpen bean and lands with that fix; this batch skips item 13 (verify it exists instead).

## Proof of Work

- RED/GREEN per item (worker, dated 2026-12-21): all 12 scoped items with per-item red excerpts and green runs (notebook stop scope + interrupt-ended-jobs, scope-ended jobid match, statusbar stale-tempo clear, empty device messages, docs preview needs-server, badge repaint + header-line range, single-definition Load def, mixer volume reject + drive clamp naming, audio-device warning gated on isRunning incl. the parent-approved phase-2 call-site wiring, LSP hover MarkdownString prototype, HoverProvider null on missing range). Item 13 verified already present in shared-client and not reimplemented.
- Commits: 18bd70f..dd1ce68 (9 file-grouped commits) on fix/ui-correctness; hook-protected.
- Parent verification: merged into dev4; npm test full chain green (unit battery 62/62 incl. the new hover-provider suite, vsix smoke); budgets hold (extension.ts 990 after the phase-2 wiring); zero suppressions.
- Regression attribution (parent bisect, full integration on warm installs): base df22daf 43/43; base+hygiene 42+1 failing; base+UI-ONLY 43/43 - the UI merge is fully exonerated; the single integration failure belongs to the runner-hygiene teardown (own bean: Bug P1: runner-hygiene teardown regresses notebook restart abandonment - completed-run marks never clear).
- Residual: item 10's isRunning counts started jobs only (queued-not-started runs do not trigger the restart warning) - accepted as the worker noted, revisit if a user report lands.
