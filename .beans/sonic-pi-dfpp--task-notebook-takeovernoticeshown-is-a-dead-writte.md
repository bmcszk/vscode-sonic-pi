---
# sonic-pi-dfpp
title: 'Task: notebook takeoverNoticeShown is a dead written-never-read field (pi-lens hint)'
status: draft
type: task
created_at: 2026-12-21T20:03:17Z
updated_at: 2026-12-21T20:03:17Z
---

## Finding (pi-lens LSP diagnostics pass on merged master 906b77e)

src/notebook.ts:343 declares `private takeoverNoticeShown = false`; :350 sets it `true`; nothing ever reads it (grep src/ test/: two hits, both writes). The surrounding comment says "one notice tells them why nothing is playing" - the notice-gating idea never landed, leaving a dead write that reads like a safety mechanism.

## Fix direction

Delete the field + the .350 assignment (dead state), or implement the once-only notice the comments promise (decide by the ponytail rule: current UX shows the takeover error every time it fails, which is arguably correct without gating).

## Acceptance criteria

[ ] grep takeoverNoticeShown -> zero matches (or the once-only notice with a unit test)
[ ] npm test green
