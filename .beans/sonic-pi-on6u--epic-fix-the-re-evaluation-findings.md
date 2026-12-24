---
# sonic-pi-on6u
title: 'Epic: fix the re-evaluation findings'
status: in-progress
type: epic
priority: normal
created_at: 2026-12-23T13:10:13Z
updated_at: 2026-12-24T02:21:11Z
---

## Goal

Fix the confirmed re-evaluation findings red-first through the gates, landed as one PR per wave, each waiting for the human merge. Inherited from "Epic: full master re-evaluation (wave-audit method on current master)" whose lanes verified and filed the findings.

## Scope (triaged wave 1 - the urgent set)

Bug P0: runFileCode reimplements the whole-file split (3h) - blocks 3 test-coverage beans.
Bug P1: daemon stdout re-parse (2h); Bug P1: mixer settings watcher (1h); the 4 LSP lifecycle P1s (5h total); the 5 UI P1s (4.5h); the 2 unblocked test P1s ride the P0.

## Acceptance criteria

[ ] Wave-1 beans completed with PoW, red-first evidence dated
[ ] Gates at every landing: npm test (63+ suites), integration 43+, wire 5/5, budgets, zero suppressions
[ ] One PR per wave, CI green, merged by the human
[ ] Remaining drafts triaged in later waves

## Incident record (2026-12-24, parent-owned)

PR #12 (the 11 wave-H P1 fixes) was auto-closed by GitHub when the parent's cleanup sweep deleted the remote branch fix/wave-h-p1s while the PR awaited the human merge - the actor line read "bmcszk" (this machine's credential), which the parent first misread as a human rejection until the user said they had closed nothing. Recovery: branch rebuilt from the stacked tip 9b17b0c (objects intact), pushed, PR #12 reopened, CI green again; merge-base equals origin/master so the BEHIND flag after reopen is a stale recompute, mergeable=true. Structural cure recorded in the git skill: never delete a branch an open PR references - check `gh pr list --state open --head <branch>` before any branch deletion; cleanup of wave branches happens only after the PR's merge lands. Residual: none on content - all 11 fixes and their verified PoWs are unchanged.
