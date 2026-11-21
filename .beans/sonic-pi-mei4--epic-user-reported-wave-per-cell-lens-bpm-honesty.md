---
# sonic-pi-mei4
title: 'Epic: user-reported wave - per-cell lens, bpm honesty, drive truth, cue onboarding'
status: completed
type: epic
priority: normal
created_at: 2026-11-20T22:06:14Z
updated_at: 2026-11-21T12:54:59Z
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

## Proof of Work (wave-2 closure, 2026-11-21)

User retest reopened three bugs; this wave re-fixed all three with the
testing tier that was missing:

- e2e wire battery built (real daemon + real extension + real commands),
  RED 3/3 on the pre-fix build, GREEN 3/3 after (test/e2e/wire.js,
  `just test-wire`).
- mute: send-time cell capture; lens clicks can never /stop-all-jobs
  (9f69611) - proven on the real daemon.
- bpm: ONE tempo on the item (file wins; Link only when file has none),
  prompt prefill follows the same rule (8b9bc53) - proven on the real
  daemon.
- drive: ROOT CAUSE = upstream set_drive! is dB-linear (gain = 0.25 *
  16**amount); the extension now converts linear gain -> amount at the
  send seam (8b9bc53) - the REAL daemon echoes the entered value.

Final-tip gates (062b0d7): unit battery 56 suites green; e2e wire 3/3
green on the real daemon; integration 43 passing exit 0; tsc/lint/format
clean; zero suppressions; budgets hold.

Residual: the deaf-window infra class (spider push refusals seen in the
user's logs) can still surface stale UI; tracked by the zombie-adopt
lineage. User retest requested on the fresh install with a reloaded
window.
