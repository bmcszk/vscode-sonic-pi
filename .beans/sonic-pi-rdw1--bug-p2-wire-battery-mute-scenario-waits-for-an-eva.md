---
# sonic-pi-rdw1
title: 'Bug P2: wire battery mute scenario waits for an eval workspace that per-block runs never announce'
status: completed
type: bug
priority: normal
created_at: 2026-12-21T14:22:46Z
updated_at: 2026-12-21T17:00:26Z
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

## Proof of Work

- Diagnostic (worker, real daemon): whole-file scriptRunEnsuresServer emits only per-block cell-key /run/started pushes (file://2:..., file://7:...); the only args[1]==='eval' wait in wire.js belonged to the mute helper deregistered since f59ff37 - the bean's original premise described a dead wait, and the battery had been registering 4 scenarios while its strings claimed 5.
- Fix (commit ee372af, parent-reviewed + merged): the registered mutePerLoop wait and the revived mute scenario both bind on isBlockARunStarted (startsWith 'file://' && includes BLOCK_A); mute re-registered as the 5th scenario, restoring real-daemon coverage for the mute->unmute restore path (previously zero); count strings now honest.
- Parent verification on merged dev4: wire battery 5/5 on the real daemon incl. the revived "mute: a Mute cell click stops that run, never the session"; worker gates npm test + integration 43+ green.
- Residual: the negative check (injected fake 'eval' run/started satisfies nothing) is asserted by the wait shape itself (startsWith 'file://'); no separate injection test was added - the predicate cannot match 'eval'.
