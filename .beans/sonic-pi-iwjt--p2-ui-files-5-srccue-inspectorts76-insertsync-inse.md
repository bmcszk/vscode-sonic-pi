---
# sonic-pi-iwjt
title: 'P2 ui-files #5: `src/cue-inspector.ts:76` — insertSync inserts sync :${cue.address} without checking the address is a '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:57Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #5)

**Location:** `src/cue-inspector.ts:76`
**Severity:** P2

`insertSync` inserts `sync :${cue.address}` without checking the address is a bare symbol; an address like `/foo/orca` (the cue-bench doc's own example, `cue-bench.ts:93`) produces invalid Ruby — fix: skip non-`/\A[a-z_]\w*\z/` addresses with an info message, or quote (`sync :'...'`).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
