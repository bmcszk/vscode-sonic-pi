---
# sonic-pi-8rkh
title: 'P2 lsp-aux #17: `src/completionItems.ts:14` — line.includes(keyword) is a substring test: use_synth_defaults / use_sam'
status: todo
type: task
priority: normal
created_at: 2026-12-21T22:31:13Z
updated_at: 2026-12-24T02:28:54Z
parent: sonic-pi-p1fk
---

## Finding (lsp-aux lane, re-evaluation report reviews/re-master.lsp-aux.md, finding #17)

**Location:** `src/completionItems.ts:14`
**Severity:** P2

`line.includes(keyword)` is a substring test: `use_synth_defaults` / `use_sample_defaults` lines offer synth/sample symbol completions where they are not valid. **Fix:** reuse the word-boundary guard shape from `midi.ts` (`/(^|[^a-zA-Z])synth/`).

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1.5h human dev
