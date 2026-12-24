---
# sonic-pi-p1fk
title: 'Epic: full master re-evaluation (wave-audit method on current master)'
status: completed
type: epic
priority: normal
created_at: 2026-12-21T21:51:09Z
updated_at: 2026-12-21T22:20:49Z
---

## Goal

Full re-evaluation of master code with the same four-lane review method as the opening wave audit (src-runner, ui-files, lsp-aux, test-suites), followed by parent verification and findings filed as draft beans. Master target: fc59592 (all waves integrated + the pi-lens fixes).

## Method (inherited from reviews/lane.js)

Four read-only review children over the CURRENT master files (no diff - review the tree as it stands): deep findings in four categories (functional gaps, potential problems incl. races/leaks/swallowed errors, coding-rules violations, ponytail over-engineering), every finding file:line + severity + one-line evidence + one-line fix, precision over volume. Parent verifies each candidate finding against the code before filing; findings become draft child beans.

## Acceptance criteria

[ ] Four lane reports collected (reviews/re-master.*.md)
[ ] Every reported finding parent-verified (confirmed / refuted with evidence)
[ ] Confirmed findings filed as draft beans under this epic with file:line evidence
[ ] Lane beans closed with PoW; known-informational items (Buffer.slice deprecation hints, ast-grep style-layer echoes) NOT filed

## Proof of Work

- Four lane reports collected at reviews/re-master.{src-runner,ui-files,lsp-aux,test-suites}.md (wave-audit method re-run on current master fc59592; read-only; no runtime reproduction).
- Parent verification: every P0/P1 claim read against the tree before filing; confirmed items filed, style-layer echoes and known-informational hints excluded as instructed.
- Confirmed findings filed as 10 draft child beans: 1 P0 (runFileCode split), 4 P1 bugs/batches (mixer watcher, stdout re-parse, UI batch, LSP lifecycle BLOCK, test batch), 4 P2 batches (runner hygiene, UI polish, LSP polish, test hygiene). Drafts await triage + fix-wave authorization.
- Lane beans all completed with PoW; tracker: this epic completed, 10 drafts open.
