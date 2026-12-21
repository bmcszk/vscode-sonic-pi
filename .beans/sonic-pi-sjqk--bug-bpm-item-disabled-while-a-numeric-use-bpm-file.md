---
# sonic-pi-sjqk
title: 'Bug: bpm item disabled while a numeric use_bpm file plays'
status: completed
type: bug
priority: normal
created_at: 2026-11-22T10:02:03Z
updated_at: 2026-11-22T11:42:35Z
parent: sonic-pi-lvo0
blocked_by:
    - sonic-pi-0nhr
---

# Bug: bpm item must disable itself while a numeric use_bpm file plays

## Root cause (triaged 2026-11-21)
The item drives set_link_bpm! (Link clock). A playing file with numeric
use_bpm re-asserts its own tempo every loop cycle - upstream has no wire
verb that retunes such loops. The user's direction: "coupled somehow or
disabled for file". Disabled is the honest option (coupling would require
retuning running loops, which is impossible upstream).

## Fix design
- When a /use-bpm push has named a numeric tempo for the session (and the
  file is playing), the tempo item renders the file tempo but its command
  is replaced by an explanation: clicking shows an info message ("This file
  holds use_bpm N - its loops set their own tempo. To control it, change
  use_bpm in the code. Link tempo control applies only to files running in
  Link mode (use_bpm :link).") instead of opening the input box.
- When no numeric session tempo is live (no tempo push, or :link mode), the
  item keeps its current set flow.
- The set command itself (set_link_bpm!) is unchanged; only the item's
  gating changes.

## Acceptance criteria
- [ ] Red-first unit: with sessionBpm set (numeric), clicking the item shows the explanation and opens NO input box; without a session tempo, the input flow still opens
- [ ] Red-first e2e wire scenario: whole-file play with use_bpm -> click tempo item -> zero /run-code with set_link_bpm!; tooltip states the use_bpm fact
- [ ] The disabled state clears when the run ends (scope/run-ended) or the file re-runs without use_bpm
- [ ] npm test + integration + e2e battery green; budgets; zero suppressions

## Proof of Work (2026-11-22)

- Red-first: statusbar/link-status unit tests - with a numeric session tempo live, the click shows the explanation and sends nothing; without one, the input flow opens as before. Failed pre-change, passes after (commit f1b6b92).
- REAL-DAEMON proof: e2e wire scenario 'bpm-gating: tempo click with use_bpm file sends ZERO set_link_bpm! and surfaces explanation' GREEN - zero /run-code carrying set_link_bpm! while the use_bpm file plays.
- Integration: server-lifecycle tempo test updated to the gate contract; full battery 43 passing exit 0.
- Gates at final tip: unit 57 suites, e2e 5/5, integration 43, tsc/lint/format clean.

Residual: the Link-tempo set itself is unchanged and still works for files without a numeric session tempo.
