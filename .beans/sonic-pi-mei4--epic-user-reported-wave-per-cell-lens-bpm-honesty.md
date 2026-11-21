---
# sonic-pi-mei4
title: 'Epic: user-reported wave - per-cell lens, bpm honesty, drive truth, cue onboarding'
status: in-progress
type: epic
priority: normal
created_at: 2026-11-20T22:06:14Z
updated_at: 2026-11-21T12:08:38Z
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
- [x] All four child bugs completed with red-first tests
- [x] The test gap closed: codelens tests exercise the whole-file 'eval' workspace path; mixer panel tests exercise the real input flow (no fabricated cellKey workspaces, no box-bypassing)
- [x] npm test + integration battery green at final tip; budgets hold; zero suppressions
- [ ] User gets a rebuilt + reinstalled vsix via `just install` (the only sanctioned path)
- [x] Discriminator outcomes recorded in child bean bodies (drive: zero log lines - silent=1 suppresses; bpm: no live use_bpm experiment, label states fact not promise)

## Proof of Work (epic closure, 2026-11-20)

All four children completed with red-first tests; PoW in each child body.

End-to-end proof at the merged dev4 tip 7fb2fc2:
- node test/run-unit.js: 'unit battery passed: 56 suites' (was 54; +2 whole-file-path lens suites)
- npm run test:integration: exit 0 - 43 passing (extension), attach + takeover suites skip by design while a real server runs
- npm run lint + npm run format:check: clean; zero suppressions
- npx tsc: clean
- Budgets: src/source-runner/main.ts 1000/1000

User-visible outcomes:
- per-cell lens: Stop cell flips on whole-file plays, mute stays per-cell (labels: Mute cell/Unmute cell/Stop cell)
- bpm item: honest dual-tempo label + tooltip naming the use_bpm fact
- drive: float-tagged wire + guarded input flow (no double-commit, no int-tag)
- cue panel: explains itself; bench send with no syncer says why instead of silence

Residual: rebuilt vsix install for the user lands via `just install` immediately after this closure; PR dev4->dev3 remains the human merge.
