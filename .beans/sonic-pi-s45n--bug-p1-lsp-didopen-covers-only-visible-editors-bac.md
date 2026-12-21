---
# sonic-pi-s45n
title: 'Bug P1: LSP didOpen covers only visible editors - background tabs get null hover'
status: completed
type: bug
priority: high
created_at: 2026-12-21T13:06:17Z
updated_at: 2026-12-21T17:12:36Z
parent: sonic-pi-hzc0
---

# Bug (P1): LSP didOpen covers only visible editors - background tabs get null hover/definition

## Root cause (reviewer, evidence from bean "Hover/definition pass-through" probe)
The only didOpen owner is the diagnostics controller (src/lsp/diagnostics.ts:96), which replays
vscode.window.visibleTextEditors (src/source-runner/extension.ts:602-604). Documents open in
background tabs are in workspace.textDocuments but never announced; hover/definition against
them returns null (the bean's own probe recorded "hover WITHOUT didOpen -> null").

## Fix
Replay over vscode.workspace.textDocuments (not visibleTextEditors) in the onLspClientReady
loop - one token change; both controllers share the client. Also sweep already-open documents
after registering the listener (activation via onLanguage:sonic-pi means the open event already
passed - reviewer finding 9, src/lsp/shared-client.ts:88-92).

## Acceptance criteria
- [ ] Unit: activating with a pre-opened document triggers didOpen (red-first)
- [ ] Unit: a background (non-visible) document gets didOpen (red-first)
- [ ] npm test green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md

## Proof of Work

- RED (worker): "activating with a pre-opened document triggers didOpen" and "a background (non-visible) document gets didOpen" timed out pre-fix.
- Fix (5a32164, parent-reviewed + merged): the diagnostics replay iterates vscode.workspace.textDocuments; ensureLspClient sweeps already-open documents at activation (onPiDocument applied to the existing sweep).
- Parent verification: lsp-didopen-background suite green on merged dev4 (its harness stub gap fixed by the ehgu bean); battery 63/63 across all subsequent full-stack runs.
- Residual: none.
