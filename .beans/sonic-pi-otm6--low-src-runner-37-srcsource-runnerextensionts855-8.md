---
# sonic-pi-otm6
title: 'LOW src-runner #37: src/source-runner/extension.ts:855-856 — Evidence: // Beautify: send the active Sonic Pi document '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #37)

**Location:** src/source-runner/extension.ts:855-856
**Severity:** LOW

Evidence: `// Beautify: send the active Sonic Pi document to the daemon's /buffer-beautify and ...` sits directly above `const registerRunSelectedCommand`, not above `registerBeautifyCommand` (line 917) — misplaced doc comment the file now lies about. Fix: move the comment to `registerBeautifyCommand` or delete it.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
