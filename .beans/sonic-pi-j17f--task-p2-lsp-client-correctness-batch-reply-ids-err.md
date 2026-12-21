---
# sonic-pi-j17f
title: 'Task P2: LSP client correctness batch (reply ids, error replies, stderr reset, capability settle, version guard)'
status: in-progress
type: task
priority: normal
created_at: 2026-12-21T13:06:46Z
updated_at: 2026-12-21T14:28:44Z
parent: sonic-pi-hzc0
blocked_by:
    - sonic-pi-qavv
---

# Task (P2): LSP client correctness batch - id-matched replies, error replies, spawn classification

## Findings (reviewer, file:line evidence)
1. src/lsp/client.ts:161-165 - replies matched by ARRIVAL ORDER, not id; a timed-out request
   leaves its closure queued so the next reply is swallowed and the live request cascades into
   timeout. Fix: store {id, resolve}, dispatch on message.id, delete on timeout.
2. src/lsp/client.ts:161-165 - JSON-RPC {id, error} replies resolve as if results (squiggles
   silently CLEARED on a server error). Fix: resolve undefined on error + one log line.
3. src/lsp/client.ts:203-212/232-243 - bundler-missing classification is a fixed 25ms
   stderr-drain race; lastStderr never resets between spawns (once any spawn logged it, every
   later crash is classified bundler-missing). Fix: reset lastStderr per spawn; classify on
   stream close.
4. src/lsp/shared-client.ts:61-68 - settleCapability is one-shot on 'starting'; a first-spawn
   crash before the handshake leaves capability stuck 'starting' forever, readyListeners never
   fire, diagnostics/hover stay on the null client even after a good respawn. Fix: per-spawn
   ready signal; make settleCapability idempotent on client identity.
5. src/lsp/client.ts:141-143 - initialize result discarded; no capability check before pull
   diagnostics / full-text didChange. Fix: read capabilities.diagnosticProvider /
   textDocumentSync, log once when absent.
6. src/lsp/diagnostics.ts:117-125 - no version guard after the await; a slow v2 pull can
   overwrite v3 diagnostics. Fix: capture version, return if changed.

## Acceptance criteria
- [ ] Red-first unit per fix (reply-id match, error reply, stderr reset, capability settle, version guard)
- [ ] npm test green; budgets; zero suppressions
