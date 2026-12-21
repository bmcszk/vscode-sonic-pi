---
# sonic-pi-ehgu
title: 'Bug P1: e2e wire harness fake vscode.workspace lacks textDocuments - didOpen fix crashes activation in the wire battery'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T14:30:34Z
updated_at: 2026-12-21T14:30:47Z
parent: sonic-pi-hzc0
---

## Root cause (parent-verified on merged tip 7a504e6)

The didOpen coverage fix (Bug P1: LSP didOpen covers only visible editors - background tabs get null hover) iterates vscode.workspace.textDocuments in ensureLspClient (src/lsp/shared-client.ts). The e2e harness's fake vscode.workspace in test/e2e/wire-vscode.js does not define textDocuments, so activation throws "TypeError: vscode.workspace.textDocuments is not iterable" and the wire battery fails:
  not ok - e2e wire battery
    TypeError: vscode.workspace.textDocuments is not iterable
    at ensureLspClient (out/lsp/shared-client.js:135)

## Fix direction

Add `textDocuments: []` to the fake workspace object in test/e2e/wire-vscode.js (mirroring the stub update the didopen worker applied to 8 unit suites); grep test/ for other fake vscode.workspace objects missing the field and patch those too.

## Acceptance criteria

[ ] node test/e2e/wire.js passes 5/5 on the real daemon
[ ] npm test green; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
