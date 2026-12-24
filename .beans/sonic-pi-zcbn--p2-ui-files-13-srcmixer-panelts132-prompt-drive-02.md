---
# sonic-pi-zcbn
title: 'P2 ui-files #13: `src/mixer-panel.ts:132` — prompt: ''Drive (0.25-4.0, out of range clamps)'' but the error message at :'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #13)

**Location:** `src/mixer-panel.ts:132`
**Severity:** P2

`prompt: 'Drive (0.25-4.0, out of range clamps)'` but the error message at `:139` says only "Drive must be a positive number"; `0` and negatives are rejected while `0.1` silently clamps — fix: say "0.25-4.0 (clamps)" in the error too.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
