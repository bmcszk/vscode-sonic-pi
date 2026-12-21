---
# sonic-pi-8wxu
title: 'Task P3: cleanup batch - coding-rules + ponytail findings (narration, dead exports, duplicate registries)'
status: completed
type: task
priority: normal
created_at: 2026-12-21T13:07:05Z
updated_at: 2026-12-21T17:12:42Z
parent: sonic-pi-hzc0
blocked_by:
    - sonic-pi-j17f
    - sonic-pi-84kg
    - sonic-pi-4tgt
    - sonic-pi-4o8m
---

# Task (P3): cleanup batch - coding-rules + ponytail findings (no behavior change)

## Findings (both reviewers; LOW/strict-style, evidence at file:line)
Coding-rules:
- src/playing-lines.ts:170-174 - three near-identical narration lines over one method.
- src/cell-flash-map.ts:1-3 + playing-lines.ts:11-13 - repeated TTL sentence (also :77-80).
- src/mixer-panel.ts:4-8 - parseDriveInput doc restates the code (keep the clamp clause).
- src/flash-docks.ts:1-8 - three-paragraph header narration.
- src/notebook.ts:376-377 - narration TODO on cancellation timing.
- src/statusbar.ts:44-46 + mixer-panel.ts:43-45 - the same lastSetVolume comment twice.
- src/codelenses.ts:84 codeLens() builder named like a noun; src/notebook.ts:126 getKey(thing).
- src/extension.ts:117 vs src/cell-flash-map.ts - two same-named noteFlash methods, different jobs.
- src/docs-browser.ts:83-115 showDocsBrowser mixes decision + two showQuickPicks (extract
  chooseDocsAction); src/cue-inspector.ts:70-79 insertSync belongs beside its command.
- Dead exports: statusbar.ts:21 parseVersionReply, codelenses.ts:152 getPlayableCellKeys,
  live-runs.ts:34 hasCellKey + :46 size(), loop-mute.ts size(), docs-browser.ts:34
  filterDocsEntries (prefix-match bug: 's' matches synths, hides others - delete or fix).
- src/lsp/hover.ts:110-115 + src/source-runner/extension.ts:589-594 - two identical
  NullLspClient classes (export one).
- src/source-runner/run-on-save.ts:15-32 - three exports for one decision; two have no callers.
- src/completionItems.ts:22-75 - three sibling providers with the same preamble (one helper).
- src/port-holder.ts:22 - cmdline.includes('code') misclassifies codium/code-oss (match argv[0]
  basename; keeps receiver-recovery.test.js:86 green).
- src/lsp/client.ts:52-57 - wire-format narration present, the non-obvious
  DUMMY_BUNDLE_GEMFILE why absent (swap them).
- src/lsp/client.ts:80-84 - nested conditional type for three defaults (one flat type).
- src/link-label.ts:30 - one-line wrapper used once (inline and delete).
- src/audio-device-picker.ts:58 - per-item description repeats the separator above it (drop).
- src/docs-preview.ts:8 - BARE_SYMBOL 'i' flag admits names that do not exist (drop).
- src/init-file.ts:10-23 - seed restates its own header comments (3 lines suffice).
Ponytail:
- src/cue-inspector.ts:13-66 vs src/cue-store.ts - two registries for one concept; inspector
  re-filters what store.list() filtered and the store's pause never engages (~25 lines deletable
  by delegating to the store).
- src/live-loop-badges.ts:44-52 + src/playing-lines.ts:21-24 - duplicate structural
  TextEditor types (one shared DecoratableEditor or Pick<vscode.TextEditor, ...>).
- src/source-runner/extension.ts:355-369 - confirmThenReopenAudioDevice fakes a QuickPick to
  reuse a confirm (export the 6-line confirm instead).
- src/source-runner/extension.ts:134-139 - flashTargetFor's fallback re-derives 'file run'
  that flashPaintFor already returned (collapses with the notebook-highlight fix).
- src/cue-bench.ts:54-61 - sendTestCue can hang forever if connect never fires (arm a timeout).

## Acceptance criteria
- [ ] Comment/narration deletions in one commit; behavior-neutral (build + full battery green)
- [ ] Dead exports deleted with a grep proving zero callers
- [ ] Each structural simplification keeps its existing tests green without edits, or its
      test edits are recorded with the reason
- [ ] npm test + integration + e2e wire battery green; budgets; zero suppressions

## Proof of Work

- 18 commits (6713f8b..b98329e) on fix/p3-cleanup, behavior-neutral, per-commit gates (tsc, 63-suite battery, lint, format, budgets).
- Applied: narration deletions (playing-lines TTL dup, cell-flash-map header, mixer-panel doc, flash-docks header, notebook TODO, dup lastSetVolume comment), wire-format/DUMMY_BUNDLE_GEMFILE comment swap, dead exports (LiveRuns.size, getPlayableCellKeys, hasCellKey, MuteRegistry.size - tests rewritten to keep coverage), filterDocsEntries exact-match fix + 's' regression assertion, shared NullLspClient, run-on-save single export, completionItems preamble helper, port-holder argv[0] basename match (+ codium assertions), flat ResolvedLspClientOptions, link-label inline, audio picker description drop, docs-preview bare-symbol drop, init-file seed trim, cue-inspector->cue-store delegation (~25 lines), shared DecoratableEditor, confirmRunningCode export, flashTargetFor collapse, sendTestCue 5s connect timeout, renames (makeCodeLens, uriKeyOf, noteFlashAndRefresh).
- Skipped-with-reason: parseVersionReply (its only callers are statusbar.test.js assertions - deletion would delete assertions; left as a recorded dead export), showDocsBrowser chooseDocsAction extraction (second step already isolated in picksPreviewStep), CueInspector.insertSync move (a unit test pins it as a method).
- Parent verification on merged dev4: npm test full chain green (63/63 + vsix), integration 43+2, wire 5/5 on the real daemon; budgets main.ts 983 / source-runner/extension.ts 966 / extension.ts 213; zero suppressions.
- Residual: cue-inspector pause now routes through CueStore.pause/resume (paused incoming cues dropped per the store's documented design - the finding intended the store pause to engage); the cue connect timeout has no direct unit test (dgram connect cannot be held pending without mocking dgram).
