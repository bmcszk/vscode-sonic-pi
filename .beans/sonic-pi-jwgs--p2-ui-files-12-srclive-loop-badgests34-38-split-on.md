---
# sonic-pi-jwgs
title: 'P2 ui-files #12: `src/live-loop-badges.ts:34-38` — split on ''\n'' while codelenses.ts blocks split on /\r?\n/; a CRLF d'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #12)

**Location:** `src/live-loop-badges.ts:34-38`
**Severity:** P2

split on `'\n'` while `codelenses.ts` blocks split on `/\r?\n/`; a CRLF document leaves `\r` on header lines but `LIVE_LOOP_HEADER` still matches (name is `\w+`), so only the `isDocumentLine` count can differ — low impact; fix: one shared line splitter for consistency.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
