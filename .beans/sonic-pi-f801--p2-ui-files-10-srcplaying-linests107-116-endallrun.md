---
# sonic-pi-f801
title: 'P2 ui-files #10: `src/playing-lines.ts:107-116` (`endAllRuns`) — clears lineDocuments but keeps non-playing ActiveLine'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:11Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #10)

**Location:** `src/playing-lines.ts:107-116` (`endAllRuns`)
**Severity:** P2

clears `lineDocuments` but keeps non-playing `ActiveLine` entries in `activeLines`, so `rangesFor` (keyed by `lineDocuments`) can never paint them again and `forgetLines`' document filter skips them; they linger until the TTL sweep — fix: `this.activeLines.clear()` alongside, or filter by `playing` only.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
