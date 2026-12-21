---
# sonic-pi-0o2n
title: 'Bug P1: CueBenchSender leaks a bound UDP socket per server start/restart'
status: completed
type: bug
priority: high
created_at: 2026-12-21T13:06:30Z
updated_at: 2026-12-21T17:12:18Z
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

## Proof of Work

- RED (worker): "two server generations in one Main leave exactly one bound cue socket" and "close settles pending sends with an error" failed pre-fix (close was not a function; socket leak).
- Fix (b7f127a, parent-reviewed + merged): CueBenchSender.close() idempotent, pending sends reject with "cue bench sender closed"; replaceCueBenchSender used by applySpiderPorts, startRubyServer, reportDaemonRetired.
- Parent verification: cue-bench 13/13 + new cue-socket-leak suite green on merged dev4 through every subsequent full-stack run (battery 63/63, integration 43+2, wire 5/5).
- Residual: none.
