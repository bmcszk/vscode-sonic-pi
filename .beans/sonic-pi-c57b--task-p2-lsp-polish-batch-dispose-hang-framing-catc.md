---
# sonic-pi-c57b
title: 'Task P2: LSP polish batch - dispose hang, framing catch width, didClose, collection leak, dedupe + naming'
status: scrapped
type: task
priority: normal
created_at: 2026-12-21T22:20:28Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (lsp-aux reviewer P2s; full evidence in reviews/re-master.lsp-aux.md)

dispose() hangs if exit already fired (return early on exitCode/signalCode); the catch wraps dispatchMessage too (resolver errors mislabeled malformed + return instead of continue); lastStderr unbounded per spawn (keep 8KB tail); clearDocument never sends textDocument/didClose (server keeps closed docs; reopen double-opens); DiagnosticCollection leaks if LSP never ready (dispose in dispose(), not start()); ensureLspClient double-registers onDidOpenTextDocument when both registrars boot (started flag guards the boot, not the subscription); percentEncodeUri duplicated x3 (one helper); shouldAutoRunOnSave named like a pure decision but performs I/O and its return is discarded (split or rename); LspClient instance fields declared mid-file (hoist); hover drops plaintext kind + language property no-op (fence language values, honour kind); dead NO_BINARY_HINT branch in shared-client (delete); workspaceFolderUri is a path (rename workspacePath); completionItems substring test offers synth/sample completions on use_*_defaults lines (word-boundary guard); shared-client refactor-history comment (keep the invariant clause only).

## Acceptance criteria

[ ] behavior fixes red-first (didClose, hover kinds, completions guard); cleanups neutral
[ ] npm test green; budgets; zero suppressions

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
