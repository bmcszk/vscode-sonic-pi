---
# sonic-pi-qavv
title: 'Bug P1: LSP client crashes the extension host on malformed frames and spawn errors'
status: completed
type: bug
priority: high
created_at: 2026-12-21T13:06:30Z
updated_at: 2026-12-21T17:12:18Z
parent: sonic-pi-hzc0
---

# Bug (P1): LSP client crashes the extension host on malformed frames and spawn errors

## Root cause (reviewer, Node semantics)
src/lsp/client.ts:205 JSON.parse(body) is unguarded inside a stream data handler - a malformed
or truncated frame throws synchronously out of the listener and the extension host crashes.
src/lsp/client.ts:116-121 has no server.on('error') handler - a spawn error (ENOENT/EACCES,
binary vanished between discovery and spawn) is an unhandled 'error' event: the extension host
crashes before the 5s handshake timeout can reject.

## Fix
try/catch around the parse (one log line, return) and server.on('error', ...) routed to the
existing onServerExit cleanup. Red-first: lsp-client.test.js feeds a truncated frame and
asserts the client logs + survives instead of throwing.

## Acceptance criteria
- [ ] Red-first unit: a malformed/truncated LSP frame does not throw out of the handler (red today)
- [ ] Red-first unit: a spawn error triggers the exit cleanup instead of an unhandled event
- [ ] npm test green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md

## Proof of Work

- RED (worker): malformed frame threw "Unexpected end of JSON input" out of onServerStdout; spawn error raised an unhandled 'error' event on ChildProcess (both crashed the handler).
- Fix (5903b2d, parent-reviewed + merged): try/catch around JSON.parse (one log line, return) + server.on('error') routed to onServerExit cleanup.
- Parent verification: lsp-client suite (incl. the two new tests) green on merged dev4 through all subsequent full-stack runs (battery 63/63).
- Residual: none.
