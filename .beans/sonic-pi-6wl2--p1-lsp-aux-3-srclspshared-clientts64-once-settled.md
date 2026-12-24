---
# sonic-pi-6wl2
title: 'P1 lsp-aux #3: `src/lsp/shared-client.ts:64` — Once settled as ''ready'', a later respawn-exhausted crash (client.ts:283'
status: in-progress
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:01:07Z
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
