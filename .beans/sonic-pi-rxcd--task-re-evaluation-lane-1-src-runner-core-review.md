---
# sonic-pi-rxcd
title: 'Task: re-evaluation lane 1 - src-runner core review'
status: completed
type: task
priority: normal
created_at: 2026-12-21T21:51:40Z
updated_at: 2026-12-21T22:20:49Z
parent: sonic-pi-p1fk
---

## Scope

Read-only deep review of CURRENT master src/source-runner/ (main.ts, extension.ts, osc-handlers.ts, run-cells.ts, senders.ts, oscsender.ts, daemonstdout, attach-adjacent) plus src/attach.ts. Full files, no diff.

## Acceptance criteria

[ ] Report text returned (four categories, file:line + severity + evidence + fix per finding)
[ ] Parent verifies findings; confirmed ones filed as drafts
[ ] This bean closed with PoW

## Skills for coder

- reviewer-only lane; reviewer reads /home/blaze/.agents/skills/coding-rules/SKILL.md and /home/blaze/.agents/skills/ponytail/SKILL.md as the review standards

## Proof of Work

- Report delivered: reviews/re-master.src-runner.md (48 numbered findings, four categories, file:line + severity + evidence + fix each; worker lane, read-only, no edits). Tool-allowlist failure on first attempt corrected by resume.
- Parent verification: the 11 HIGH findings spot-checked against the tree before filing - the config-section watcher, the runFileCode reimplementation (single-block dead + per-block stop-alls + selection offset + safeMode divergence), the unguarded stdout re-parse, the shutdownReported one-shot, and the daemonDied/reportDaemonRetired/takeOver reset asymmetries all CONFIRMED by direct code reads (codelenses.ts:147-153, extension.ts:394 + main.ts:758, main.ts:541-561, :642/662-663, :489-503/:620-636/:700-730).
- 48 findings landed across: Bug P0 (runFileCode), Bug P1 mixer watcher, Bug P1 stdout re-parse, Task P2 runner hygiene batch (19 items). Refuted/withheld: none of the HIGHs; the wire-behavior-dependent claims carry explicit residuals in their beans.
- Residual: wire-behavior-dependent claims (e.g. /use-bpm semantics) rest on code comments + prior daemon probes, not a fresh live probe.
