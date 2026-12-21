---
# sonic-pi-x92r
title: 'Bug P1: ruby-lsp hover + go-to-definition are dead code (never registered)'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T13:06:17Z
updated_at: 2026-12-21T14:23:09Z
parent: sonic-pi-hzc0
---

# Bug (P1): ruby-lsp hover + go-to-definition are dead code - registerLspLanguageFeatures never called

## Root cause (verified: orchestrator grep + reviewer)
src/lsp/hover.ts:117 defines registerLspLanguageFeatures; grep src/ shows only the definition.
src/source-runner/extension.ts:450 wires only registerLspDiagnostics; src/extension.ts:79
registers only the static HoverProvider. CHANGELOG and the rubyLsp.enabled setting advertise
hover + go-to-definition - the advertised feature does not exist at runtime.

## Fix
Call registerLspLanguageFeatures(context) from activate() (one line), then fix the didOpen
coverage below (companion bean) so the feature actually works once wired.

## Acceptance criteria
- [ ] Unit test: activate() wires the hover/definition providers through the LSP client (red-first)
- [ ] Manual/e2e: hover over a known symbol returns ruby-lsp content
- [ ] npm test green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md
