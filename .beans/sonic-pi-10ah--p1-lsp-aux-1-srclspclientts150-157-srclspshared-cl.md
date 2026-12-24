---
# sonic-pi-10ah
title: 'P1 lsp-aux #1: `src/lsp/client.ts:150-157` + `src/lsp/shared-client.ts:64` — A first spawn whose handshake fails (5 s '
status: in-progress
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:01:07Z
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
