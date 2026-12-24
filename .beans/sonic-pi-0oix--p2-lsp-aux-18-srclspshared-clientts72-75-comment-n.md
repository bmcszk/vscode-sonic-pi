---
# sonic-pi-0oix
title: 'P2 lsp-aux #18: `src/lsp/shared-client.ts:72-75` — Comment narrates refactor history ("the per-registrar listeners ...'
status: draft
type: task
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-21T22:31:13Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #18)

**Location:** `src/lsp/shared-client.ts:72-75`
**Severity:** P2

Comment narrates refactor history ("the per-registrar listeners ... are gone") rather than a contract. **Fix:** keep only the invariant clause ("one LspClient per window; both registrars consume it via onLspClientReady").

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md
