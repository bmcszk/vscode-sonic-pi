---
# sonic-pi-ol59
title: 'P2 ui-files #17: `src/argsParser.ts:59-62, 66-76` — findControl builds a RegExp from an unescaped varName interpolatio'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T02:28:56Z
parent: sonic-pi-p1fk
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #17)

**Location:** `src/argsParser.ts:59-62, 66-76`
**Severity:** P2

`findControl` builds a `RegExp` from an unescaped `varName` interpolation and the `default:` branch `console.error`s on every non-match line, which is every completion invocation on an ordinary line — fix: no regex needed (`line.includes('|' + varName)` / a word-boundary test), and drop the `console.error` (known echo, but the *reachability* here makes it log spam).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
