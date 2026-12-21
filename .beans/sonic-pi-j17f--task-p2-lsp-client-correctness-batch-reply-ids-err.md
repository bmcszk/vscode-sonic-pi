---
# sonic-pi-j17f
title: 'Task P2: LSP client correctness batch (reply ids, error replies, stderr reset, capability settle, version guard)'
status: completed
type: task
priority: normal
created_at: 2026-12-21T13:06:46Z
updated_at: 2026-12-21T15:04:39Z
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

## Proof of Work

- RED/GREEN per item (worker, dated 2026-12-21 on base 7a504e6 / committed tip): (1) reply-id match + timeout deletion - out-of-order and timeout reds {which:'second'}/{which:'live'} wrong, green; (2) error replies resolve undefined + one log line - red 0 warnings, green 1; (3) per-spawn stderr reset + close-based classification - red spawnCount 3 !== 1, green; (4) per-spawn onReady + idempotent capability settle on client identity - red 0 !== 2, green (fires once per spawn, later respawn settles ready); (5) initialize capability warning for missing diagnosticProvider/textDocumentSync - red 0, green 1; (6) diagnostics version guard after await - red 'v2 stale', green 'v3 fresh'.
- Commits: 3077374, 19789e2, d53e88b on fix/lsp-correctness (fast-forwarded onto bb20443); hook-protected commits (full lint inside).
- Parent verification on merged dev4: unit battery 61/61 (after npm run build - the parent's first direct run was against a stale out/ and red 3 LSP suites; rebuilt, all green), npm test full chain green (lint 0, format clean, build, battery, vsix smoke), budgets main.ts 980 / extension.ts 988, zero suppressions.
- Residual: live-server behavior (real ruby-lsp respawn classification) is covered by the lsp-crash bean's patterns and integration; no separate real-daemon probe for reply-id ordering (unit-pinned at the client seam).
