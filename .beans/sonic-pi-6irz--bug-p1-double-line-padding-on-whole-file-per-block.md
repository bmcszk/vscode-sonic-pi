---
# sonic-pi-6irz
title: 'Bug P1: double line-padding on whole-file per-block runs shifts every flash/error line'
status: completed
type: bug
priority: high
created_at: 2026-12-21T13:14:36Z
updated_at: 2026-12-21T14:23:02Z
parent: sonic-pi-hzc0
---

# Bug (P1): double line-padding on whole-file per-block runs shifts every flash/error line

## Root cause (verified by orchestrator, dev4 tip; reviewer evidence with daemon source)
wholeFileBlocks (src/source-runner/run-cells.ts:48) builds paddedCode =
'#\n'.repeat(block.line) + block.text; the whole-file branch then calls
this.runCode(block.paddedCode, block.line, [key]) (src/source-runner/main.ts:777) and runCode's
offset branch pads AGAIN ('#\n'.repeat(offset) at main.ts:781). The daemon derives line numbers
from the Ruby source itself (runtime.rb:1395 eval firstline) - the padding IS the offset - so
every /flash, /error and live_loop/scope line for blocks after the first is shifted by
block.line. For block B at editor line 4 the wire code carries 8 comment lines.

Masked by tests: per-block-split and stopcell-eval-workspace assert only
args[1].includes('live_loop :b'), never the leading comment count; the fake daemon's flash is
suite-driven, not derived from the run code.

## Fix (smallest)
In the whole-file branch call this.runCode(block.paddedCode, 0, [block.cellKey], ...) - the
padding lives in run-cells.ts, drop the second offset. Same shape in extension.ts runFileCode
(:391-408). Red-first: per-block-split asserts the second block's args[1] starts with EXACTLY
block.line comment lines.

## Acceptance criteria
- [ ] Red-first unit: the second block's wire code starts with exactly block.line '#' lines (fails today: 2x)
- [ ] e2e wire mute-per-loop stays green (line positions of flashes unchanged for block A)
- [ ] npm test + integration + e2e battery green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md

## Proof of Work

- RED (worker): "the second block wire code starts with exactly its editor line count of pad lines" failed with 10 pad lines (double), 5 after the fix.
- GREEN (parent re-run on merged dev4 tip d5144ec): npm test green (59 suites incl. the pad-count pin), integration 43 passing, e2e wire battery 5/5 on the real daemon, tsc/lint/format clean, budgets main.ts 1000 + extension.ts 998, zero suppressions.
- Fix review (parent): both independent workers produced a byte-identical main.ts hunk (offset 0); extension.ts runFileCode offset also dropped; the wire mute-per-loop scenario (block A stops, block B keeps playing) passed post-merge, proving per-block line mapping stayed intact.
- Residual: flash line positions are pinned by the pad-count unit test; no separate daemon flash-position probe.
