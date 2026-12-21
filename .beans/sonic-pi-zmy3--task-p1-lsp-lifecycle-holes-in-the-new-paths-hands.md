---
# sonic-pi-zmy3
title: 'Task P1: LSP lifecycle holes in the new paths - handshake orphan, once-ever didOpen replay, ready lie, stale stdout buffer'
status: scrapped
type: task
priority: high
created_at: 2026-12-21T22:19:41Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (lsp-aux reviewer, parent spot-checks confirm the shape; BLOCK verdict)

Four lifecycle holes in the newly added LSP paths:
1. src/lsp/client.ts:150-157 + shared-client.ts:64 - a FIRST spawn whose handshake times out (5s initialize reject) or throws synchronously rejects start() while state stays 'starting': settleCapability early-returns on 'starting', so no respawn, no degraded transition, and the spawned ruby-lsp process is never killed (orphan). The respawn path has .catch(() => enterDegraded()); the first-spawn path has nothing. No test covers handshake timeout.
2. shared-client.ts:64,69 - readyListeners.splice(0) + settledClient guard make the didOpen replay a once-ever event: after any crash + respawn the new server has zero open documents, diagnostics silently die until files are reopened.
3. shared-client.ts:64 - once 'ready', a later respawn-exhausted crash is swallowed by the same guard: getLspCapabilityStatus() keeps reporting 'ready' for a dead client.
4. client.ts:136,216-219 - stdoutBuffer never reset per spawn and stdout data not filtered by server identity: a half-received frame from the dying process can wedge the framing parser for the respawn (client.ts:229 breaks forever).

## Fix direction

Wrap the handshake in spawnServer with try/catch -> killServer() + enterDegraded(); stop splicing readyListeners (or re-run the didOpen sweep on every onReady); let the settle guard suppress only repeat 'ready'/hints, not degraded/unavailable transitions; reset stdoutBuffer next to lastStderr and bind the data handler to server identity. Red-first unit per fix in lsp-client.test.js / lsp-shared-client.test.js (handshake-timeout and respawn-replay cases are untested today).

## Acceptance criteria

[ ] red-first: handshake timeout -> degraded state, no orphan process
[ ] red-first: ready-after-respawn replays didOpen for open documents
[ ] red-first: post-ready crash transitions the capability status out of 'ready'
[ ] red-first: stale stdout bytes do not wedge the new spawn's framing
[ ] npm test green; budgets; zero suppressions

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
