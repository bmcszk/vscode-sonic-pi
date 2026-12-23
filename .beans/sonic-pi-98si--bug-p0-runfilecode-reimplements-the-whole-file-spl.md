---
# sonic-pi-98si
title: 'Bug P0: runFileCode reimplements the whole-file split - single-block runs send nothing, N stop-alls kill earlier blocks, selection offsets wrong'
status: in-progress
type: bug
priority: critical
created_at: 2026-12-21T22:18:53Z
updated_at: 2026-12-23T13:23:27Z
parent: sonic-pi-on6u
---

## Root cause (parent-verified against code during re-evaluation)

src/source-runner/extension.ts runFileCode (~:380-395) reimplements the whole-file split instead of delegating to Main.runCode:
1. `cellBlocksOf` returns [] for documents with fewer than two blocks (codelenses.ts:147-153), so a single-block file run through runselected (empty selection + 'always', or a single-block selection) sends NOTHING - dead click.
2. Each per-block call `main.runCode(paddedCode, 0, [cellKey])` uses default replaceSession, so main.ts:758 fires /stop-all-jobs PER BLOCK: block B's stop kills block A. The whole-file path (main.ts:754-763) correctly stops once and passes replaceSession:false.
3. A non-empty selection is sent as an offset-0 pseudo-file: padding and cellKeyFor lines are selection-relative, so flashes/errors point at wrong document lines and cell keys do not match the editor's.
4. runFileCode's padded payloads skip the safeMode `use_arg_checks true` prefix (main.ts:778 prefixes only its own path), while per-block-split.test.js:365 pins the prefix for whole-file runs.
5. run-selected.test.js:210 pins `stop-all-jobs === 2` - blessing the divergent shape (the Run command sends exactly 1).

## Fix direction

Delete runFileCode's split loop; call main.runCode(code, 0, []) (or carry the selection start line as offset); update run-selected.test.js to assert 1 stop + safeMode prefix; add a non-empty-selection test and a Run-command integration test (editor-controls) asserting 1 stop / 2 blocks / prefix on the wire.

## Acceptance criteria

[ ] runselected on a single-block file runs that block (red-first)
[ ] multi-block runselected: exactly one /stop-all-jobs, safeMode prefix on every block payload (red-first)
[ ] non-empty selection: flashes/errors at document-absolute lines (unit-pinned)
[ ] run-selected.test.js and per-block-split.test.js agree on the stop shape
[ ] npm test + integration + wire 5/5 green

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md (one path owns the split)

Estimate: 3h human dev

## Proof of Work

- RED-first (worker, dated UTC 2026-12-23 13:17:09, before src edits): single-block runselected 0!==1 sends; multi-block 2!==1 stop-alls; non-empty selection 0!==1; stop-shape pin 2!==1.
- Fix (067ab2d, parent-reviewed diff + gates re-run): runFileCode deleted its split loop and delegates to main.runCode(code, offset, cells) - one path owns the split (settings carry, safeMode prefix, ONE stop-all, per-block jobs via wholeFileBlocks); runselected passes selection.start.line so non-empty selections get document-absolute padding + cell key; the divergent :210 pin updated 2->1 with the reason recorded; cellBlocksOf import dropped.
- Parent verification on 067ab2d: unit battery 63/63, lint 0, tsc clean, format clean, budgets extension.ts 955 / main.ts 983.
- Residual: a multi-block non-empty selection executes as one block at its document-absolute offset (contract-permitted fallback; per-loop split inside one selection not applied).
- Landing: PR #11 (https://github.com/bmcszk/vscode-sonic-pi/pull/11) OPEN, CI green, mergeable CLEAN - awaiting the human merge.
