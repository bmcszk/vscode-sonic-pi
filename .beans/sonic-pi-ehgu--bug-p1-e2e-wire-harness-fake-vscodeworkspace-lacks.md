---
# sonic-pi-ehgu
title: 'Bug P1: e2e wire harness fake vscode.workspace lacks textDocuments - didOpen fix crashes activation in the wire battery'
status: completed
type: bug
priority: high
created_at: 2026-12-21T14:30:34Z
updated_at: 2026-12-21T15:01:48Z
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

## Proof of Work

- RED (worker, real daemon): node test/e2e/wire.js failed with "TypeError: vscode.workspace.textDocuments is not iterable" at ensureLspClient (out/lsp/shared-client.js:135) during activate; test/unit/run-selected.test.js independently reproduced the same TypeError; test/unit/lsp-didopen-background.test.js failed on base with registerDefinitionProvider missing.
- GREEN (parent re-run on merged dev4 tip): unit battery 61/61 suites; integration 43 passing (worker); wire battery 5/5 on the real daemon (worker, re-proven pre-merge); tsc + format clean.
- Fix review (parent): exactly three one-line stubs (textDocuments x2, registerDefinitionProvider x1) in test fakes only - no production code touched; commit 70ec8f7 merged into dev4.
- Residual: none - the sweep covered all activation-reaching fakes.
