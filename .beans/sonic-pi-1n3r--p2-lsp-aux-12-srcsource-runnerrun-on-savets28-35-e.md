---
# sonic-pi-1n3r
title: 'P2 lsp-aux #12: `src/source-runner/run-on-save.ts:28-35` + `extension.ts:770` — shouldAutoRunOnSave is named like the '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #12)

**Location:** `src/source-runner/run-on-save.ts:28-35` + `extension.ts:770`
**Severity:** P2

`shouldAutoRunOnSave` is named like the pure `should*` decisions in `midi.ts`/`editor-close.ts` but performs I/O (`main.runCode`) and returns a boolean the only caller discards; intent and mechanism are fused. **Fix:** make it a pure `canAutoRunOnSave(document)` and let the caller `runCode` — or drop the return and rename.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
