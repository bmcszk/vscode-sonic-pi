---
# sonic-pi-uhlw
title: 'P2 test-suites #4.5: Unmute on a real daemon never asserts the re-run actually started under the block''s key in the `m'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:15Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #4.5)

**Location:** Unmute on a real daemon never asserts the re-run actually started under the block's key in the `mute` scenario.
**Severity:** P2

Evidence: `wire.js:225-234` asserts `/run-code` was sent and `ended.length === 0`, but `mutePerLoop:505-514` is the only scenario that waits for the daemon's `/run/started` reply. The two scenarios overlap ~80%; `mute` adds only the "ended.length === 0" check.
Fix: keep one scenario. Move the `/run/ended`-absence assertion into `mutePerLoop` after the unmute and delete `mute()`/`unmute()`.

## Summary

- **Must fix (P1):** 1.1 (source divergence + wrong pin — needs `node test/unit/run-selected.test.js` and `node test/unit/per-block-split.test.js` run by the supervisor to confirm both currently pass), 4.1, 4.2.
- **Should fix (P2):** 1.2–1.5, 2.1–2.4, 3.1–3.2, 4.3–4.5.
- **Limitation:** no test was executed; finding 1.1 is proven from source (`extension.ts:380-395` vs `main.ts:754-763`), not from a red run.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
