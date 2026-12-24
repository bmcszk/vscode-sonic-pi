---
# sonic-pi-hjpq
title: 'MEDIUM src-runner #36: src/source-runner/extension.ts:785-803, 859-875 — Evidence: both command handlers repeat the sa'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #36)

**Location:** src/source-runner/extension.ts:785-803, 859-875
**Severity:** MEDIUM

Evidence: both command handlers repeat the same `if (doc.languageId !== 'sonic-pi') { ... rubyEditors ... }` preamble, each carrying `// TODO: if no ruby editors, show a warning to indicate that this will not have effect` (lines 795, 869) — duplication plus obvious TODO narration. Fix: extract one `resolveTargetEditor(textEditor)` helper and delete the TODOs (or implement the warning).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
