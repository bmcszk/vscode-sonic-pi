---
# sonic-pi-flwx
title: 'P1 lsp-aux #2: `src/lsp/shared-client.ts:64,69` + `src/source-runner/extension.ts:585-590` — readyListeners.splice(0) '
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:24:45Z
parent: sonic-pi-on6u
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #2)

**Location:** `src/lsp/shared-client.ts:64,69` + `src/source-runner/extension.ts:585-590`
**Severity:** P1

`readyListeners.splice(0)` and the `settledClient === client` guard make the didOpen replay a once-ever event: after a crash + respawn the new server process has zero open documents, every `didChange`/`textDocument/diagnostic` targets an unopened doc, and squiggles silently die until files are reopened. No test for ready-after-respawn on the registrar side. **Fix:** do not `splice` the listeners (or re-run `handleOpenedDocument` sweep on every `onReady`).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev

## Proof of Work

- RED (worker): ready-after-respawn did not replay didOpen for open documents (diagnostics died after any respawn).
- Fix (13dab8e, parent-reviewed + gates re-run): ready listeners retained (no splice); duplicate ready deduped per (client, spawnCount); the replay re-runs the didOpen sweep on each respawned server.
- Parent verification on 73bbe88 tip: battery 63/63, lint/tsc/format clean.
- Residual: none.
