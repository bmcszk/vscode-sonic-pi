---
# sonic-pi-6irz
title: 'Bug P1: double line-padding on whole-file per-block runs shifts every flash/error line'
status: draft
type: bug
priority: high
created_at: 2026-12-21T13:14:36Z
updated_at: 2026-12-21T13:14:36Z
parent: sonic-pi-lvo0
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
