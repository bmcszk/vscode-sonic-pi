---
# sonic-pi-on6u
title: 'Epic: fix the re-evaluation findings'
status: in-progress
type: epic
created_at: 2026-12-23T13:10:13Z
updated_at: 2026-12-23T13:10:13Z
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
