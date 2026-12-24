---
# sonic-pi-3po9
title: 'P2 ui-files #4: `src/notebook.ts:20` — serializer header Markdown link is missing its closing ) (...itemName=jakearl.v'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:57Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #4)

**Location:** `src/notebook.ts:20`
**Severity:** P2

serializer header Markdown link is missing its closing `)` (`...itemName=jakearl.vscode-sonic-pi\n`), so every saved `.pibook` renders a broken link — fix: append `)`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
