---
# sonic-pi-yo74
title: 'Epic: address the pi-lens findings'
status: completed
type: epic
priority: normal
created_at: 2026-12-21T20:44:31Z
updated_at: 2026-12-21T21:10:41Z
---

## Goal

Fix the two findings the pi-lens master test pass surfaced, red-first through the gates, landed on master with CI green.

## Children

- "Task: notebook takeoverNoticeShown is a dead written-never-read field (pi-lens hint)" (sonic-pi-dfpp) - delete the dead field (ponytail: the takeover error already shows every failure; no once-gating to implement)
- "Task: rename misspelled portsInitalized identifiers to portsInitialized in main.ts (pi-lens typos)" (sonic-pi-ln7d) - one-file rename, 6 identifier sites

## Acceptance criteria

[ ] Both children completed with PoW
[ ] grep takeoverNoticeShown src/ -> 0; grep portsInitalized src/ -> 0
[ ] npm test green at the landed master tip; master CI green on the landing PRs
[ ] Tracker empty (no draft/todo/in-progress children)

## Proof of Work

- Both children completed with PoW: "Task: notebook takeoverNoticeShown is a dead written-never-read field (pi-lens hint)" (PR #6, https://github.com/bmcszk/vscode-sonic-pi/pull/6) and "Task: rename misspelled portsInitalized identifiers to portsInitialized in main.ts (pi-lens typos)" (PR #7, https://github.com/bmcszk/vscode-sonic-pi/pull/7), both squash-merged with CI green.
- Numeric audit at master 1bd70eb: grep takeoverNoticeShown src/ test/ = 0; grep portsInitalized src/ test/ = 0; npm test full chain green (worker gates + CI success on both landing runs).
- Tracker: zero draft/todo/in-progress children remain.
- Residual: dev4 branch retains one ledger-prose section (Merge record) that master's epic file lacks - branch custody divergence only, no code impact.

## Master history rewrite (user-directed fix, 2026-12-21)

The original bottom-up squash chain had flattened all four wave squashes into one master commit (906b77e). The user directed a fix; the rewrite is landed and proven lossless: master now reads W1 dev wave (b489727) -> W2 dev2 wave (75bf96d) -> W3 dev3 wave (3f24b10) -> W4 dev4 wave (5d20da6) -> the five follow-up commits (#5..#9 replayed), and `git diff` of the new tip (fc59592) against the pre-rewrite tip (b63fedf) is EMPTY (byte-identical trees). Mechanics: wave commits built with commit-tree from the pre-merge wave tips (verified true merge-bases), the master ruleset was temporarily disabled and immediately re-enabled with its exact original config, force-with-lease only. The dev/dev2/dev3 lane branches were re-created at their wave commits (GitHub auto-delete had removed them at merge); dev4 keeps its granular history. Residual: PR #1-#4 merge records point at pre-rewrite SHAs; the hzc0 "Merge record" prose section remains dev4-only (the known ledger divergence, unchanged by the rewrite).
