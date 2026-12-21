---
# sonic-pi-qavv
title: 'Bug P1: LSP client crashes the extension host on malformed frames and spawn errors'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T13:06:30Z
updated_at: 2026-12-21T14:23:09Z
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
