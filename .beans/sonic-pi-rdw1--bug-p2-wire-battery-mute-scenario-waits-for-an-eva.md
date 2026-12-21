---
# sonic-pi-rdw1
title: 'Bug P2: wire battery mute scenario waits for an eval workspace that per-block runs never announce'
status: draft
type: bug
created_at: 2026-12-21T14:22:46Z
updated_at: 2026-12-21T14:22:46Z
parent: sonic-pi-hzc0
blocked_by:
    - sonic-pi-4tgt
---

## Finding (parent-verified by probe during wave-A collection)

test/e2e/wire.js mute scenario waits for `/run/started` with `entry.args[1] === 'eval'` and PASSES on the merged dev4 tip. Parent probe (/tmp/diag-runstarted.js, real daemon) proves a two-block whole-file run via scriptRunEnsuresServer announces ONLY per-block cell-key workspaces: "file://0:live_loop :a do..." (job 0) and "file://5:live_loop :b do..." (job 1). No 'eval' workspace is ever announced for this run shape - the scenario's wait must be matching a ledger entry that is not the scenario's run (synthetic push, earlier generation, or the returned 'eval' workspace of a different path). The mute-per-loop behavior itself is real (the scenario's stop-A/keep-B evidence held), but the scenario does not pin the actual run-start shape it claims to.

## Acceptance criteria

[ ] The mute scenario waits for the per-block cell-key workspace shape (args[1] startsWith 'file://') instead of 'eval', and still passes on the real daemon
[ ] A negative check: with the correct wait, an injected fake /run/started('eval') no longer satisfies the scenario
[ ] Wire battery 5/5 green after the change

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
