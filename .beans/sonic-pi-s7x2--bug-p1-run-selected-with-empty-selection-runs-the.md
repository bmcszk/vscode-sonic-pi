---
# sonic-pi-s7x2
title: 'Bug P1: Run selected with empty selection runs the file twice (setting ''always'')'
status: draft
type: bug
priority: high
created_at: 2026-12-21T13:14:36Z
updated_at: 2026-12-21T13:14:36Z
parent: sonic-pi-lvo0
---

# Bug (P1): Run selected with empty selection runs the file twice when the setting is 'always'

## Root cause (verified by orchestrator, src/source-runner/extension.ts:908-927)
In the runFileWhenRunSelectedIsEmpty === 'always' branch, runFileCode(code) runs the file and
control FALLS THROUGH (no return) to the unconditional main.flashCode(textEditor, false) +
runFileCode(code) at :929-930. With runReplacesSession on (default) the second run's
/stop-all-jobs kills the first run's jobs right after they start; with it off, every loop plays
doubled. The 'never' branch returns correctly; the modal branches ('Yes, once'/'Yes, always')
fall through too - harmless there only because code='' makes blocksOf('') empty, but flashCode
still fires. No test covers the runselected command at all (grep runselected test/ -> 0 hits).

## Fix (smallest)
return after the 'always' branch's runFileCode(code). Also return (or guard the fall-through)
after the modal branches. Red-first: a new unit suite dispatching the runselected handler with
an empty selection + 'always' asserting exactly N /run-code sends (N = blocks), not 2N.

## Acceptance criteria
- [ ] Red-first unit: empty selection + 'always' -> exactly one generation of per-block sends (fails today: 2x + stop-all storm)
- [ ] Modal path: 'Yes, once' -> exactly one generation, one flash
- [ ] npm test + integration green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md
