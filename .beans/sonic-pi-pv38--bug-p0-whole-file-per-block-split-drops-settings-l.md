---
# sonic-pi-pv38
title: 'Bug P0: whole-file per-block split drops settings lines - use_bpm 90 plays at 60'
status: completed
type: bug
priority: critical
created_at: 2026-12-21T13:06:02Z
updated_at: 2026-12-21T14:23:02Z
parent: sonic-pi-hzc0
---

# Bug (P0): whole-file per-block split drops settings lines - use_bpm 90 plays at 60

## Root cause (verified by orchestrator, 2026-11-22, dev4 tip 46c7cb4)
The wave-3 per-block split (wholeFileBlocks, src/source-runner/run-cells.ts:32-40) filters
blocks by hasPlayableLine && !isAssignmentOnly, and hasPlayableLine (src/codelenses.ts:156-161)
excludes SETTING_LINE matches (use_*, set_*!). Master sent the whole document (settings
included); dev4 sends only playable blocks - so `use_bpm 90` at the top of a file NEVER reaches
the daemon and the loop plays at the default 60 bpm.

Reproduced locally (node, compiled build): wholeFileBlocks('use_bpm 90\n\nlive_loop :a...')
returns 1 block starting at line 2 with NO use_bpm line.

User-facing: the exact scenario the user reported for the bpm bug. The wave-3 split made the
FILE's own tempo binding disappear.

## Fix direction
Prefix the FIRST block's payload with the file's leading settings lines (or send one settings
run before the blocks): per-block jobs keep their independence and use_*/set_*! top-level
settings apply as a whole-document run did on master. Pad counts must keep the first block's
line numbers file-absolute.

## Acceptance criteria
- [ ] Red-first unit: the split path carries use_bpm 90 (first block payload or settings preamble) - fails today
- [ ] Red-first e2e wire: whole-file play of a use_bpm 90 file -> the daemon executes at 90 bpm (/use-bpm push)
- [ ] Per-block mute/stop behavior unchanged (e2e mute-per-loop stays green)
- [ ] npm test + integration + e2e wire battery green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules
- /home/blaze/.agents/skills/typescript/SKILL.md - TS feel

## Proof of Work

- RED (worker, 2026-12-21T13:50:55Z, before source changes): per-block-split "a whole-file run with leading settings carries them in the first block payload" and "a settings-only file with no playable block sends its settings exactly once" both failed (2 of 10 tests).
- GREEN (parent re-run on merged dev4 tip d5144ec): npm test green (lint 0 issues, prettier clean, build OK, unit battery 59 suites, vsix smoke); integration 43 passing; e2e wire battery 5/5 on the real daemon; npx tsc clean; budgets main.ts 1000, extension.ts 998; zero suppressions.
- Real-daemon PoW probe (parent, throwaway script): whole-file run of "use_bpm 90" + a silent live_loop (cue :tick, sleep 4) via scriptRunEnsuresServer; measured /incoming/osc cycle gaps 2.67s x5 (mean 2.67s = exactly 4 beats at 90bpm; the bug's 60bpm default would read 4.00s). The tempo line demonstrably retunes the live daemon.
- Fix review (parent): leading settings/comment/blank region rides the first block payload with non-settings lines as '#' pads so every block line stays file-absolute; settings-only files send one settings run; main.ts sends split payloads with offset 0 (the padding bean's identical hunk).
- Residual: settings-only-file behavior is unit-pinned only (no separate daemon probe).
