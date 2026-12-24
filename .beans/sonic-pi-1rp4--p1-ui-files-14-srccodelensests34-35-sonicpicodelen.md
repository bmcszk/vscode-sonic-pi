---
# sonic-pi-1rp4
title: 'P1 ui-files #14: `src/codelenses.ts:34-35` — SonicPiCodeLensProvider subscribes to onDidChangeConfiguration/onDidChang'
status: completed
type: task
priority: normal
created_at: 2026-12-21T22:31:12Z
updated_at: 2026-12-24T01:35:25Z
parent: sonic-pi-on6u
---

## Finding (ui-files lane, re-evaluation report reviews/re-master.ui-files.md, finding #14)

**Location:** `src/codelenses.ts:34-35`
**Severity:** P1

`SonicPiCodeLensProvider` subscribes to `onDidChangeConfiguration`/`onDidChangeTextDocument` and never disposes them (constructor at `:33`, `dispose()` absent); also `onDidChangeTextDocument` fires on *every* keystroke in *any* language, re-running `provideCodeLenses` for all sonic-pi documents — fix: take a `vscode.Disposable[]`/`ExtensionContext` in the constructor (or return disposables), and filter the text-document event by `languageId === 'sonic-pi'`.

## Acceptance criteria

- [ ] Fix is red-first where a test can reach it; pure deletions carry a grep proof
- [ ] npm test green; budgets hold; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/ponytail/SKILL.md

Estimate: 1h human dev

## Proof of Work

- RED (worker, dated in run): non-sonic-pi keystrokes re-ran provideCodeLenses; subscriptions never disposed.
- Fix (c827ee2, parent-reviewed diff + gates re-run): the text-document event filters by languageId === 'sonic-pi'; provider subscriptions routed through context.subscriptions (disposal verified).
- Parent verification on c827ee2 tip: battery 63/63, lint/tsc/format clean; extension.ts 222 lines.
- Residual: none.
