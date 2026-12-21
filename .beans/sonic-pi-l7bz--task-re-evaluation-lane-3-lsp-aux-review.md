---
# sonic-pi-l7bz
title: 'Task: re-evaluation lane 3 - LSP + aux review'
status: completed
type: task
priority: normal
created_at: 2026-12-21T21:51:41Z
updated_at: 2026-12-21T22:20:49Z
parent: sonic-pi-p1fk
---

## Scope

Read-only deep review of CURRENT master src/lsp/ (all files) plus midi.ts, init-file.ts, link-label.ts, editor-close.ts, completionItems.ts, HoverProvider.ts, run-on-save.ts. Full files, no diff.

## Acceptance criteria

[ ] Report text returned; parent verification; drafts filed; bean closed with PoW

## Skills for coder

- /home/blaze/.agents/skills/coding-rules/SKILL.md; /home/blaze/.agents/skills/ponytail/SKILL.md (review standards)

## Proof of Work

- Report delivered: reviews/re-master.lsp-aux.md (18 findings, BLOCK verdict on the four P1 lifecycle holes, plus a Correct list confirming the wave-B/LSP-batch fixes hold).
- Parent verification: the first-spawn handshake timeout path (client.ts:188-200 reject; the :290 catch exists only on the respawn path) read and confirmed structurally.
- Findings landed: Task P1 LSP lifecycle holes (4 items) + Task P2 LSP polish batch (14 items).
- Residual: no runtime ruby-lsp reproduction (static review; the P1s derive from control flow + the missing test cases).
