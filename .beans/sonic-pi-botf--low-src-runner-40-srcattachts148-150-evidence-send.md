---
# sonic-pi-botf
title: 'LOW src-runner #40: src/attach.ts:148-150 — Evidence: // Sends the daemon''s own OSC exit command through an ephemeral '
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:10Z
updated_at: 2026-12-24T02:28:50Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #40)

**Location:** src/attach.ts:148-150
**Severity:** LOW

Evidence: `// Sends the daemon's own OSC exit command through an ephemeral sender. The daemon verifies the token...` is an orphan comment above `probeRoute` whose subject moved to `Main.takeOverConnection`; the file lies about what follows. Fix: delete the moved comment.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 0.5h human dev
