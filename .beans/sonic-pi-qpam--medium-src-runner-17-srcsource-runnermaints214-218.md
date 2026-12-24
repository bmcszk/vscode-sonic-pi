---
# sonic-pi-qpam
title: 'MEDIUM src-runner #17: src/source-runner/main.ts:214-218 — Evidence: if (this.platform === ''win32'') { this.daemonLaunc'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:08Z
updated_at: 2026-12-24T02:28:52Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #17)

**Location:** src/source-runner/main.ts:214-218
**Severity:** MEDIUM

Evidence: `if (this.platform === 'win32') { this.daemonLauncherPath = this.rootPath + '/app/server/ruby/bin/daemon.rb' }` overwrites `daemonLauncherPathFor()`'s root-layout fallback, contradicting the comment above line 290. Fix: let `daemonLauncherPathFor()` choose the existing path on Windows too.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
