---
# sonic-pi-2n5v
title: 'P2 test-suites #4.3: `server-lifecycle.integration.js:127-141` gate test still asserts only `bpmRuns.length === 0`. — '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #4.3)

**Location:** `server-lifecycle.integration.js:127-141` gate test still asserts only `bpmRuns.length === 0`.
**Severity:** P2

Evidence: no info-message capture exists in the harness (`grep informationMessage test/integration/harness` → none); the unit test (`activation.test.js:214`) covers it, but the integration comment says "the wave-3 gate makes the click an explanation" and never checks the explanation reaches a real `window`.
Fix: add `showInformationMessage` wrap to `host.js` (same shape as `createOutputChannel` at `:46-60`) and assert the `use_bpm 120` text.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
