---
# sonic-pi-axyd
title: 'Bug: per-loop mute - split whole-file plays into per-block jobs'
status: completed
type: bug
priority: normal
created_at: 2026-11-22T10:01:48Z
updated_at: 2026-11-22T11:42:34Z
parent: sonic-pi-lvo0
blocked_by:
    - sonic-pi-0nhr
---

# Bug: Mute cell on a whole-file play stops all loops - split runs per playable block

## Root cause (scratch-probe verified, real daemon, 2026-11-21)
A whole-file play is ONE daemon job holding every live_loop. Per-cell mute
resolves to that job and /stop-job kills the RUN = all loops. Probe verdict
(PASS, evidence in "Task: scratch-verify per-block jobs against the real
daemon (wave-3 gate)"): sending each playable block as its OWN /run-code
with its own workspace key gives each loop its own job; /stop-job kills
exactly that loop and the others keep playing (36 further cycles for loop B
while loop A went silent after its backlog drained).

## Fix design
- runFileCode / whole-file run path: split the document into playable blocks
  (cellBlocksOf already exists) and send one /run-code per block with the
  block's cell key as workspace (skip blocks whose run would be empty).
- Keep send-time capture (run-cells.ts) for the mapping; each job now maps
  to exactly ONE cell.
- Mute lens flow unchanged (it already stops per matched job).
- Replace-session semantics: a new whole-file play should stop the previous
  generation's per-block jobs (the runReplacesSession prelude does that via
  stop-all; verify it still behaves and that unmute re-run of one block does
  not kill siblings).
- Restart/stop paths unchanged (whole-session stop still stops everything).

## Acceptance criteria
- [ ] Red-first e2e wire scenario: whole-file play -> Mute cell on block A -> /stop-job names ONLY block A's job; loop B keeps scoping for >2s after
- [ ] Red-first e2e: unmute re-runs only block A's code; block B unaffected (no /stop-all-jobs anywhere in the mute/unmute window)
- [ ] Replace-session play after a previous play stops all previous block jobs exactly once (no double /run/ended storms)
- [ ] Unit suites updated where the send shape changes; npm test + integration + e2e wire battery green; budgets; zero suppressions

## Proof of Work (2026-11-22)

- Red-first: test/unit/per-block-split.test.js - one /run-code per playable block with per-block workspaces, replace prelude once before the generation; failed before the change, passes after (commit 7a75294).
- REAL-DAEMON proof: e2e wire scenario 'mute-per-loop: Mute cell on whole-file play stops ONLY block A; block B keeps playing' GREEN - /stop-job names block A's job, /run/ended for it, block B's multi_message runtimes keep increasing through the post-mute window, zero /stop-all-jobs, unmute re-runs block A.
- Integration: editor-controls suite updated to the per-block send contract; full battery 43 passing exit 0.
- Gates at final tip: unit 57 suites, e2e 5/5, integration 43, tsc/lint/format clean, zero suppressions.

Residual: none for the mute path.
