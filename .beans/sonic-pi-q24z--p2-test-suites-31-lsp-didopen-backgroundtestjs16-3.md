---
# sonic-pi-q24z
title: 'P2 test-suites #3.1: `lsp-didopen-background.test.js:16-33` still carries a private `FakeOsc` after the dedupe. — Evid'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #3.1)

**Location:** `lsp-didopen-background.test.js:16-33` still carries a private `FakeOsc` after the dedupe.
**Severity:** P2

Evidence: `grep '^class FakeOsc' test/unit` → this file only; 17 others use `fakeOscFor`. Drift already visible: its `plugin.socket.on` is a no-op, so a receiver `'error'` handler would never fire.
Fix: `const FakeOsc = fakeOscFor([])`; delete the class.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
