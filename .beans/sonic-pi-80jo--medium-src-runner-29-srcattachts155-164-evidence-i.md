---
# sonic-pi-80jo
title: 'MEDIUM src-runner #29: src/attach.ts:155-164 — Evidence: if (bootLog.includes(\"spider-listen-to-gui" => ${ports.sendT'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:09Z
updated_at: 2026-12-24T02:28:53Z
parent: sonic-pi-p1fk
---

## Finding (src-runner lane, re-evaluation report reviews/re-master.src-runner.md, finding #29)

**Location:** src/attach.ts:155-164
**Severity:** MEDIUM

Evidence: `if (bootLog.includes(\`"spider-listen-to-gui" => ${ports.sendToServerPort}\`)) return route` — unanchored substring matches a longer port sharing the prefix (e.g. 4567 matches 45678) and scans the entire log rather than the last boot record, so a stale route can validate a different generation. Fix: parse the last boot record and match the exact numeric field.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
