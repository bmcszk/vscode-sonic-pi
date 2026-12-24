---
# sonic-pi-10ah
title: 'P1 lsp-aux #1: `src/lsp/client.ts:150-157` + `src/lsp/shared-client.ts:64` — A first spawn whose handshake fails (5 s '
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:24:45Z
parent: sonic-pi-on6u
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #1)

**Location:** `src/lsp/client.ts:150-157` + `src/lsp/shared-client.ts:64`
**Severity:** P1

A first spawn whose handshake fails (5 s `initialize` timeout at `client.ts:193-196`, or a synchronous `spawn()` throw) rejects `start()` while `state` stays `'starting'`; `settleCapability` returns early on `'starting'`, so no respawn, no degraded transition, no hint, and the live ruby-lsp process is never killed (orphan). The respawn path has `.catch(() => this.enterDegraded())` (`client.ts:290`), the first-spawn path has nothing; no test covers handshake timeout. **Fix:** wrap the handshake in `spawnServer` with try/catch → `killServer()` + `enterDegraded()` (mirrors the respawn catch).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 2h human dev

## Proof of Work

- RED (worker, dated in original run): handshake-timeout case left state 'starting', no degraded transition, process alive.
- Fix (7e7c4be, parent-reviewed diff + gates re-run): spawnServer wraps spawn+handshake in try/catch -> killServer() + enterDegraded() on the FIRST-spawn path (mirroring the respawn catch).
- Parent verification on 73bbe88 tip: unit battery 63/63, lint 0, tsc clean, format clean.
- Residual: none - the orphan path cannot recur.
