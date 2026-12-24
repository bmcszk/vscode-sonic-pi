---
# sonic-pi-jyfv
title: 'P2 lsp-aux #8: `src/lsp/diagnostics.ts:170-176` — clearDocument never sends textDocument/didClose, so the server keeps'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #8)

**Location:** `src/lsp/diagnostics.ts:170-176`
**Severity:** P2

`clearDocument` never sends `textDocument/didClose`, so the server keeps every closed document and a reopen sends a second `didOpen` for a doc the server still holds. **Fix:** `this.client.sendNotification('textDocument/didClose', { textDocument: { uri } })` in `clearDocument`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
