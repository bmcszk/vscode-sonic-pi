---
# sonic-pi-c36s
title: 'MEDIUM src-runner #13: src/source-runner/extension.ts:789-799, 863-873 — Evidence: after doc = rubyEditors[0].document'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:51Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #13)

**Location:** src/source-runner/extension.ts:789-799, 863-873
**Severity:** MEDIUM

Evidence: after `doc = rubyEditors[0].document`, `main.flashCode(textEditor, true)` and `doc.getText(textEditor.selection)` still use the original non-Sonic-Pi editor — the flash decorates the wrong editor and Run Selected reads a selection range from another document. Fix: track one chosen `editor` and use it for document, selection and flash.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
