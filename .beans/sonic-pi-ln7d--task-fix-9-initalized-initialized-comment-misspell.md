---
# sonic-pi-ln7d
title: 'Task: rename misspelled portsInitalized identifiers to portsInitialized in main.ts (pi-lens typos)'
status: draft
type: task
priority: normal
created_at: 2026-12-21T20:27:39Z
updated_at: 2026-12-21T20:27:57Z
---

## Finding (pi-lens full scan on master 906b77e)

The typos analyzer reports 9 misspellings of "Initialized" as "Initalized" in src/source-runner/main.ts (lines 101, 102, 180, 684, 692, 698). NOT comment-only (first claim corrected): lines 101/102/180/684/692/698 are the misspelled private identifiers portsInitalized / portsInitalizedResolver (6 identifier occurrences); the remaining 3 counts are the same identifiers in use sites. A rename is a small refactor across main.ts only.

## Fix direction

Rename portsInitalized -> portsInitialized and portsInitalizedResolver -> portsInitializedResolver in src/source-runner/main.ts (all 6 identifier sites, one file); verify with tsc + battery.

## Acceptance criteria

[ ] grep -c "Initalized" src/ -> 0
[ ] npm test green
