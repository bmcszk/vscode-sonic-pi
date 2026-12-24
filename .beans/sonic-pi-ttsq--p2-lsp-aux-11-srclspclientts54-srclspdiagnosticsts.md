---
# sonic-pi-ttsq
title: 'P2 lsp-aux #11: `src/lsp/client.ts:54`, `src/lsp/diagnostics.ts:179`, `src/lsp/hover.ts:64` — Three copies of the same'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #11)

**Location:** `src/lsp/client.ts:54`, `src/lsp/diagnostics.ts:179`, `src/lsp/hover.ts:64`
**Severity:** P2

Three copies of the same `percentEncodeUri` shape (Duplication rule: "extract the shared shape into one function"). **Fix:** one exported helper in `lsp/` taking `vscode.Uri | string`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
