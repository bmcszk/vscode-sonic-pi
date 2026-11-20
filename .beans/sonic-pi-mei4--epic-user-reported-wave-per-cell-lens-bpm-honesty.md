---
# sonic-pi-mei4
title: 'Epic: user-reported wave - per-cell lens, bpm honesty, drive truth, cue onboarding'
status: todo
type: epic
created_at: 2026-11-20T22:06:14Z
updated_at: 2026-11-20T22:06:14Z
---

# Epic: user-reported wave - per-cell lens, bpm honesty, drive truth, cue onboarding

## Session goal
Fix the four bugs the user hit in their first real session with the dev4 build, and close the test gap that let them ship green: tests must exercise the whole-file run path and the real input-box flow, not keys the test fabricates itself.

## Children
| Bean | Type | One-line |
|---|---|---|
| per-cell lens broken (no Stop cell, Mute kills all) | bug | whole-file runs carry no cell identity -> stop lens never flips, mute degrades to /stop-all-jobs |
| bpm does nothing under use_bpm | bug | item drives Link tempo; numeric use_bpm loops legally ignore it -> label must tell the truth (dual tempo) |
| drive 2.0 becomes 4.0 | bug | int-tagged wire amp (real bug) + unguarded input-box double-commit (probable doubling) |
| cue panel does nothing visible | bug | no onboarding: cues are signals not sounds, bench send with no syncer is silent - panel must explain |

## Acceptance criteria
- [ ] All four child bugs completed with red-first tests
- [ ] The test gap closed: codelens tests exercise the whole-file 'eval' workspace path; mixer panel tests exercise the real input flow (no fabricated cellKey workspaces, no box-bypassing)
- [ ] npm test + integration battery green at final tip; budgets hold; zero suppressions
- [ ] User gets a rebuilt + reinstalled vsix via `just install` (the only sanctioned path)
- [ ] Discriminator outcomes recorded in child bean bodies (spider.log drive line count; any live use_bpm experiment)
