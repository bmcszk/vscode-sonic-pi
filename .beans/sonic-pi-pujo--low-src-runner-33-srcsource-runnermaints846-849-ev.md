---
# sonic-pi-pujo
title: 'LOW src-runner #33: src/source-runner/main.ts:846-849 — Evidence: const endPos = editor.document.positionAt(editor.doc'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #33)

**Location:** src/source-runner/main.ts:846-849
**Severity:** LOW

Evidence: `const endPos = editor.document.positionAt(editor.document.getText().length - 1)` — the whole-file flash range drops the final character and calls `positionAt(-1)` on an empty document. Fix: use `positionAt(editor.document.getText().length)` and handle empty documents.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
