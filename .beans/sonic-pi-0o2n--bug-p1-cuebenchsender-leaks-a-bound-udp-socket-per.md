---
# sonic-pi-0o2n
title: 'Bug P1: CueBenchSender leaks a bound UDP socket per server start/restart'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T13:06:30Z
updated_at: 2026-12-21T14:23:09Z
parent: sonic-pi-hzc0
---

# Bug (P1): CueBenchSender leaks a bound UDP socket per server start/restart

## Root cause (reviewer, file evidence)
src/cue-bench.ts:33 binds a UDP socket and nothing ever closes it;
src/source-runner/main.ts:429,566 overwrite this.cueBenchSender without disposing the old one -
one leaked bound socket per generation, per restart, per window.

## Fix
Add close() (socket.close(), clear pending) and call it before reassignment and on server stop.

## Acceptance criteria
- [ ] Red-first unit: two server generations in one Main leave exactly one bound cue socket (red today)
- [ ] npm test green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md
