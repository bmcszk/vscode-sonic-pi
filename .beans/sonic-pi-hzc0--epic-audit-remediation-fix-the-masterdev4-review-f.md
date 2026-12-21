---
# sonic-pi-hzc0
title: 'Epic: audit remediation - fix the master..dev4 review findings'
status: in-progress
type: epic
priority: normal
created_at: 2026-12-21T13:36:55Z
updated_at: 2026-12-21T13:50:41Z
---

sonic-pi-hzc0  in-progress   epic  [normal]                   
Epic: audit remediation - fix the master..dev4 review findings
──────────────────────────────────────────────────            
                                                              

  # Epic: audit remediation - fix the master..dev4 review findings            
                                                                              
  ## Session goal                                                             
                                                                              
  Fix every confirmed finding from the four-lane master..dev4 audit (reports  
  in                                                                          
  reviews/), red-first through the gates, so dev4 is correct, rule-clean, and 
  ponytail-lean before the human merges.                                      
                                                                              
  ## Findings inventory (all verified by the orchestrator)                    
                                                                              
  • 1 P0: per-block split drops settings lines (use_bpm 90 plays at 60)       
  • 7 P1: double line-padding; run-selected double-run; MIDI port index-vs-   
  name;                                                                       
  ruby-lsp hover/definition dead code; LSP didOpen visible-only; notebook     
  flash                                                                       
  'eval' gate; LSP client crash paths + CueBenchSender socket leak            
  • 4 P2 batch tasks: LSP client correctness; test-suite reliability; UI      
  correctness (13 findings); runner hygiene                                   
  • 1 P3 cleanup batch: ~20 coding-rules/ponytail items                       
                                                                              
  ## Acceptance criteria                                                      
                                                                              
  [ ] All child beans completed with red-first proof                          
  [ ] Final tip: npm test (lint+format+build+58 suites+vsix smoke),           
  integration                                                                 
  43+ passing, e2e wire battery green, budgets hold, zero suppressions        
  [ ] just install for the user retest; CI green at the final pushed tip

## Wave progress (session 2026-12-21)

- Wave A dispatched on branches fix/settings-drop, fix/double-padding, fix/runsel-double-run (worktrees .worktrees/fix-settings-drop, fix-double-pad, fix-runsel) - "Bug P0: whole-file per-block split drops settings lines - use_bpm 90 plays at 60", "Bug P1: double line-padding on whole-file per-block runs shifts every flash/error line", "Bug P1: Run selected with empty selection runs the file twice (setting always)".
- Wave B dispatched parallel on fix/midi-name, fix/lsp-wiring, fix/didopen-background, fix/notebook-flash, fix/cue-socket-leak, fix/lsp-crash-paths - the six remaining P1 beans.
- All workers: red-first contract, no push, no ledger access; parent verifies each branch, merges A into dev4, stacks B on the merged tip, runs full gates (npm test, integration 43+, e2e wire 5/5), then closes beans with PoW.
- Wave C/D triaged to todo and wired: "Task (P2): LSP client correctness batch - reply ids, error replies, spawn classification" blocked by the LSP crash bean; "Task (P2): UI correctness batch (13 audit findings, not item 13)" blocked by the didOpen bean; "Task (P2): test-suite reliability batch (10 audit findings)" blocked by the two per-block beans; "Task (P2): runner hygiene batch - dead flags, keepalives, socket reuse" blocked by the padding bean; "Task (P3): cleanup batch - coding-rules + ponytail findings (no behavior change)" blocked by all four P2 batches. C/D dispatch stacks on the merged A+B tip.
- Parent live-hover AC (real daemon): after B merges, wire battery + manual hover check before closing "Bug P1: ruby-lsp hover + go-to-definition are dead code (never registered)" and the MIDI name bean.
