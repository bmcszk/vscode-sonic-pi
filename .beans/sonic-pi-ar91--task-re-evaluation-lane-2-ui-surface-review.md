---
# sonic-pi-ar91
title: 'Task: re-evaluation lane 2 - UI surface review'
status: completed
type: task
priority: normal
created_at: 2026-12-21T21:51:41Z
updated_at: 2026-12-21T22:20:49Z
parent: sonic-pi-p1fk
---

## Scope

Read-only deep review of CURRENT master UI-surface src files: statusbar, mixer-panel, codelenses, live-loop-badges, playing-lines, flash-docks, cell-flash-map, cell-flash-provider, notebook, extension, port-holder, argsParser, device-ports, docs-browser, cue-bench, cue-inspector, cue-store, audio-device-picker, beautify, live-runs, live-loop-scope, link-label, editor-close, docs-preview. Full files, no diff.

## Acceptance criteria

[ ] Report text returned; parent verification; drafts filed; bean closed with PoW

## Skills for coder

- /home/blaze/.agents/skills/coding-rules/SKILL.md; /home/blaze/.agents/skills/ponytail/SKILL.md (review standards)

## Proof of Work

- Report delivered: reviews/re-master.ui-files.md (21 findings across four categories, plus a Correct list with evidence).
- Parent verification: checkInstall stub (extension.ts:36-40) and the cue inspector's missing onDidChangeTreeData read and confirmed in the tree.
- Findings landed: Bug P1 UI batch (5 items) + Task P2 UI polish batch (16 items).
- Residual: none - read-only lane, static review only (stated in the report).
