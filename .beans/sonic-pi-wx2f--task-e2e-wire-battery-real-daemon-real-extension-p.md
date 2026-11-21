---
# sonic-pi-wx2f
title: 'Task: e2e wire battery (real daemon + real extension paths for mute, bpm, drive)'
status: in-progress
type: task
priority: normal
created_at: 2026-11-21T12:08:34Z
updated_at: 2026-11-21T12:08:38Z
parent: sonic-pi-mei4
---

# Task: end-to-end wire battery - real daemon, real extension, real commands

## Why
Unit/integration suites pass while the user-visible behavior breaks (proven
three times now: volume zombie-adopt, per-cell mute, drive). The missing
tier is a REAL-daemon, REAL-extension, REAL-command battery that asserts
what leaves the wire and what the daemon does - not seams, not fakes.

## Scope (three paths, per the reopened bugs)
1. mute: whole-file run on the real daemon -> click the mute codelens arg path -> assert /stop-job (job of that cell) on the wire and ZERO /stop-all-jobs; unmute re-runs only that cell's code.
2. bpm: play a file with use_bpm 90 -> set bpm from the status bar path -> assert exactly one set_link_bpm! /run-code, no /stop-all-jobs, and the rendered label shows exactly ONE tempo value.
3. drive: one entry of 2.0 through the real bridge -> assert one /mixer-drive(token, 2.0 as float tag, 1) and the /mixer/settings echo reports drive 2.0.

## Acceptance criteria
- [ ] Battery spawns the real ruby daemon (or skips loudly if ruby absent) and loads the built out/extension.js in a harness
- [ ] Red-first: the battery FAILS on the current build for the mute-eval-order hole and the dual-tempo label before the fixes land
- [ ] Battery green after fixes; wired into npm test (or a just recipe) so it cannot silently rot
- [ ] Runtime budget: the battery completes under 90s
- [ ] npm test + integration green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules
- /home/blaze/.agents/skills/typescript/SKILL.md - TS/harness feel
