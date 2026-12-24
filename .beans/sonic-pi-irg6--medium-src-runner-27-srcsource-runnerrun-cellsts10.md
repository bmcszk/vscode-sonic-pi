---
# sonic-pi-irg6
title: 'MEDIUM src-runner #27: src/source-runner/run-cells.ts:10, 20 — Evidence: const CELL_KEY_SEPARATOR = ''|'' and joined?.sp'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #27)

**Location:** src/source-runner/run-cells.ts:10, 20
**Severity:** MEDIUM

Evidence: `const CELL_KEY_SEPARATOR = '|'` and `joined?.split(CELL_KEY_SEPARATOR) ?? []` — cell keys embed raw block code (`file://${line}:${blockText}`), so blocks containing `|` (e.g. `do |x|`) split into corrupted keys; `stopCell`/`cellKeysOf`/lens tracking then never match. Fix: encode/escape cell keys or use an unambiguous joined encoding.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
