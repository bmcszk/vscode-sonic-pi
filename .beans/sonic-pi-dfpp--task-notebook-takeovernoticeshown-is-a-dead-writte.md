---
# sonic-pi-dfpp
title: 'Task: notebook takeoverNoticeShown is a dead written-never-read field (pi-lens hint)'
status: completed
type: task
priority: normal
created_at: 2026-12-21T20:03:17Z
updated_at: 2026-12-21T20:56:40Z
parent: sonic-pi-yo74
---

## Finding (pi-lens LSP diagnostics pass on merged master 906b77e)

src/notebook.ts:343 declares `private takeoverNoticeShown = false`; :350 sets it `true`; nothing ever reads it (grep src/ test/: two hits, both writes). The surrounding comment says "one notice tells them why nothing is playing" - the notice-gating idea never landed, leaving a dead write that reads like a safety mechanism.

## Fix direction

Delete the field + the .350 assignment (dead state), or implement the once-only notice the comments promise (decide by the ponytail rule: current UX shows the takeover error every time it fails, which is arguably correct without gating).

## Acceptance criteria

[ ] grep takeoverNoticeShown -> zero matches (or the once-only notice with a unit test)
[ ] npm test green

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md (comments none by default; dead code deleted)
- /home/blaze/.agents/skills/ponytail/SKILL.md (smallest complete change: delete the field, do not implement once-gating)

## Proof of Work

- Before (worker): grep -rn takeoverNoticeShown src/ test/ = 2 writes (src/notebook.ts:343 declaration, :350 assignment); after = zero matches.
- Fix (b0fd5ae, parent-reviewed + merged via PR #6, https://github.com/bmcszk/vscode-sonic-pi/pull/6): dead field + assignment deleted from src/notebook.ts; comments stay accurate (the promised once-only notice is the live notRunningNoticeShown mechanism at :177, read-gated at :358 - parent-verified); no behavior change, no gating added.
- Gates (worker + parent on merged master 1bd70eb): tsc clean; unit battery 63/63; lint 0 issues; format clean; master CI success on the landing run.
- Residual: none.
