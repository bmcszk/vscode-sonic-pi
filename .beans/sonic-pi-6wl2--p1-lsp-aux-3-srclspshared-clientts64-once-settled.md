---
# sonic-pi-6wl2
title: 'P1 lsp-aux #3: `src/lsp/shared-client.ts:64` — Once settled as ''ready'', a later respawn-exhausted crash (client.ts:283'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:24:45Z
parent: sonic-pi-on6u
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #3)

**Location:** `src/lsp/shared-client.ts:64`
**Severity:** P1

Once settled as `'ready'`, a later respawn-exhausted crash (`client.ts:283-287` → `disposed` resolves → `settleCapability`) is swallowed by the same guard, so `getLspCapabilityStatus()` keeps reporting `'ready'` for a dead client. **Fix:** let the guard suppress only re-`'ready'`/hint repeats, not `'degraded:*'`/`'unavailable:*'` transitions.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev

## Proof of Work

- RED (worker): post-ready crash left the capability status lying 'ready' (settle guard swallowed degraded transitions).
- Fix (5b599aa, parent-reviewed + gates re-run): the guard suppresses only repeat ready/hint settles; degraded/unavailable transitions always settle through.
- Parent verification on 73bbe88 tip: battery 63/63, lint/tsc/format clean.
- Residual: none.
