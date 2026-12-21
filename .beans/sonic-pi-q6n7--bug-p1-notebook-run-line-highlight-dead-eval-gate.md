---
# sonic-pi-q6n7
title: 'Bug P1: notebook-run line highlight dead - ''eval'' gate rejects cell-URI workspaces'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T13:06:30Z
updated_at: 2026-12-21T14:23:09Z
parent: sonic-pi-hzc0
---

# Bug (P1): notebook-run line highlight is dead - flashes gated on 'eval' reject cell-URI workspaces

## Root cause (verified by orchestrator against the code, reviewer finding 1)
Notebook runs send workspace = joined cell-URI keys (src/notebook.ts:425-442 getKey(cell) =
cell.document.uri.toString()); the daemon echoes that workspace on /flash. But
src/playing-lines.ts:151-153 isPaintable and src/cell-flash-map.ts:130/143 flashPaintFor both
gate on workspace === 'eval' - a notebook flash is rejected before the cell map is consulted.
Master never had the cell map; dev4 added it (commit cd03cbb "Notebook playing state") but the
'eval' gate blocks it - an incomplete feature introduced in this range.

## Fix
Let a workspace whose parts are tracked cell keys paint: pass the active document URI directly
when the map is tracking (skip the dock), and widen isPaintable/flashedCellKey to accept those
workspaces. Add one test with the REAL joined-URI workspace shape (current tests call
flashPaintFor(..., 'eval', 'cell-a', 2) - a shape production never produces).

## Acceptance criteria
- [ ] Red-first unit: a /flash with a joined cell-URI workspace paints in the owning cell editor (red today)
- [ ] The per-cell playing indicator flips with the run end (existing notebook tests stay green)
- [ ] npm test + integration green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md
