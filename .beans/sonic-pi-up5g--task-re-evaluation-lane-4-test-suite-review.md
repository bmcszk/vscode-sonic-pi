---
# sonic-pi-up5g
title: 'Task: re-evaluation lane 4 - test-suite review'
status: completed
type: task
priority: normal
created_at: 2026-12-21T21:51:41Z
updated_at: 2026-12-21T22:20:49Z
parent: sonic-pi-p1fk
---

## Scope

Read-only test-suite review of CURRENT master test/ tree: test/run-unit.js, test/e2e/wire.js + wire-daemon/wire-vscode, 63 unit suites (sample broadly incl. per-block-split, run-selected, lsp-client, daemon-liveness, graceful-exit, receiver-recovery, mixer, senders, helpers/fake-osc), integration suites, vsix-smoke. Standard: coding-rules Unit tests section (black box, given/when/then, no mocks beyond real seams).

## Acceptance criteria

[ ] Report text returned; parent verification; drafts filed; bean closed with PoW

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md (Unit tests section is the standard)

## Proof of Work

- Report delivered: reviews/re-master.test-suites.md (11 findings: 5 pass-while-broken, 4 b/w/t violations, 2 mock-overuse, 5 coverage gaps; Correct list confirms the prior reliability batch landed).
- Parent verification: the run-selected stop-count pin (run-selected.test.js:210 === 2) and the runFileCode default-replaceSession divergence (extension.ts:394 vs main.ts:754-763) read and confirmed - folded into the P0 bean.
- Findings landed: Task P1 test batch + Task P2 test-hygiene batch; the 1.1 divergence lives in the P0 bean.
- Residual: no tests executed by the lane (read-only); the named suites must be run red-first during the fix waves.
