---
# sonic-pi-98si
title: 'Bug P0: runFileCode reimplements the whole-file split - single-block runs send nothing, N stop-alls kill earlier blocks, selection offsets wrong'
status: todo
type: bug
priority: critical
created_at: 2026-12-21T22:18:53Z
updated_at: 2026-12-23T13:10:26Z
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
