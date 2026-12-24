---
# sonic-pi-5vpe
title: 'P2 test-suites #2.3: `lsp-client.test.js`, `daemon-liveness.test.js`, `receiver-recovery.test.js`, `per-run-stop.test.'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:14Z
updated_at: 2026-12-24T02:28:55Z
parent: sonic-pi-p1fk
---

## Finding (test-suites lane, re-evaluation report reviews/re-master.test-suites.md, finding #2.3)

**Location:** `lsp-client.test.js`, `daemon-liveness.test.js`, `receiver-recovery.test.js`, `per-run-stop.test.js`, `mixer.test.js`, `link-status.test.js`, `codelens-whole-file-eval.test.js`: no phase markers.
**Severity:** P2

Evidence: `grep '// given' test/unit` → hits in only 2 of the suites sampled; `per-run-stop.test.js:61-80` has `runCode` → `runStarted` → `sent.length = 0` → `stopCell` → asserts with no `when`/`then`. SKILL.md Comments: markers are "required structure … add them when the three phases are not obvious from the test layout alone".
Fix: comment-only pass; in `per-run-stop.test.js:61-70` the first `runCode` is `given` ("a cell run the daemon named"), `stopCell` is `when`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
