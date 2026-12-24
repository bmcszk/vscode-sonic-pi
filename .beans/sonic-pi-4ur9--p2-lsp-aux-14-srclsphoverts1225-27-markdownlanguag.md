---
# sonic-pi-4ur9
title: 'P2 lsp-aux #14: `src/lsp/hover.ts:12,25-27` — markdown.language = item.language writes a property vscode.MarkdownStrin'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #14)

**Location:** `src/lsp/hover.ts:12,25-27`
**Severity:** P2

`markdown.language = item.language` writes a property `vscode.MarkdownString` does not have (silent no-op), and LSP `MarkupContent` `kind: 'plaintext'` is rendered as markdown. **Fix:** wrap `language` values in a fenced code block and honour `kind`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
