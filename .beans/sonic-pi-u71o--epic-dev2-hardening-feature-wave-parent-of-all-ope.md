---
# sonic-pi-u71o
title: 'Epic: dev2 hardening + feature wave (parent of all open work)'
status: completed
type: milestone
priority: normal
created_at: 2026-11-16T11:25:08Z
updated_at: 2026-11-20T20:15:10Z
---

# Epic: dev2 hardening + feature wave (parent of all open work)

**Session goal:** drive all four open beans to resolution on branch `dev2`, then merge to `dev` and ship 0.3.0.

## Children (grouped here)

| Bean | Type | Status | One-line |
|---|---|---|---|
| sonic-pi-4i3a | bug | in-progress | Restart Server fix landed + gated; needs user manual verify (play → Restart → play) |
| sonic-pi-wmae | bug | in-progress | Dead-daemon silent-send class: window never notices attached daemon died → per-run stop + liveness + keepalive errorbacks |
| sonic-pi-818h | epic | in-progress | Feature roadmap delivered (docs/research/feature-roadmap.md); Phase B = user picks killer features → promote to feature beans |
| sonic-pi-858b | epic | todo | Ruby LSP: embedded system ruby-lsp server (docs done, parked per user); green-light to code later |

## Acceptance criteria for this parent epic

- [x] sonic-pi-4i3a: user confirmed Restart Server works → completed
- [x] sonic-pi-wmae: e2e + fix for daemon-liveness (per-run stop + keepalive surfacing + re-attach on death) → completed
- [x] sonic-pi-818h: user reviewed roadmap; features shipped via the dev4 wave (badges, pickers, docs preview, run-state hardening, command pack, auto-run) → completed
- [x] sonic-pi-858b: green-lit later, shipped in dev3 (LSP client, diagnostics, completions); completed

## Merge plan

When children are resolved: squash-merge `dev2` → `dev` (fast-forward or PR #2), then PR #1 `dev` → `master` for 0.3.0 release.

## Structure note (2026-11-08)

u71o is the MILESTONE (session goal) on branch dev2. Active epic = sonic-pi-818h (feature wave). wmae = active bug work (daemon liveness + per-run stop). 4i3a = awaiting user verification. 858b = PARKED (user: no ruby-lsp code until green-light).

Session discipline: one active epic per session (818h). Subtasks delegated to workers with ~10min scope. Gates: lint clean, unit green, integration green, vsix smoke green - every dispatch.

Refs: sonic-pi-dev2

## Proof of Work (milestone closure, 2026-11-20)

All seven children completed: dev4 wave (live-loop badges, device pickers, run-state hardening, command pack, docs preview, auto-run on save, graceful shutdown), repo hygiene (just recipes, lint budgets, hooks), dev2 hardening bugs (Restart Server, dead-daemon deafness, logs-elsewhere), feature-research epic (roadmap → dev4 features), Ruby LSP epic (client, diagnostics, hover/completions), daemon-liveness bug (per-run stop + keepalive surfacing), and the statusbar volume bug (zombie-adopt root cause fixed via liveness-gated adoption).

End-to-end proof at the merged dev4 tip 0cada28:
- node test/run-unit.js: 'unit battery passed: 54 suites'
- npm run test:integration: exit 0 - 43 passing (extension) + attach 1 passing + takeover 1 passing, 0 failing
- npm run lint + npm run format:check: clean, zero suppressions
- budgets: src/source-runner/main.ts 1000/1000, extension.ts 865/1000
- Live-artifact check: user's VS Code reinstalled from the bundled dev4 vsix; the reported volume bug is dead at the adopt path (probe-gated)

Merge plan executed as PR stack for the human: #1 dev→master, #2 dev2→dev, #3 dev3→dev2, #4 dev4→dev3.

Residual: PR merges are the human gate (out of agent scope by law); publish of 0.3.0 follows the human merges.
