---
# sonic-pi-1xw5
title: 'Bug: cue panel does nothing visible - user has no idea what cues are for'
status: completed
type: bug
priority: normal
created_at: 2026-11-20T21:19:29Z
updated_at: 2026-11-20T22:47:42Z
parent: sonic-pi-mei4
---

sonic-pi-1xw5  in-progress   bug  [normal]                              
Bug: cue panel does nothing visible - user has no idea what cues are for
──────────────────────────────────────────────────                      
parent: sonic-pi-mei4                                                   
──────────────────────────────────────────────────                      
                                                                        

  # Bug: cue panel leaves users stuck — "wtf should I do with sonic cues? They
  don't play or anything"                                                     
                                                                              
  ## User report (2026-11-20, verbatim)                                       
                                                                              
  "wtf should I do with sonic cues? They dont play or anything what can i do  
  with it?"                                                                   
                                                                              
  Context: user just installed the dev4 build and opened the Cue panel (Cue   
  Inspector + cue test bench, F5/F6). They see cues arriving (or an empty     
  panel) and have no idea what the feature is FOR. Their mental model: a cue  
  should play something. It doesn't, nothing explains why, and the UI offers  
  no next step.                                                               
                                                                              
  ## What cues actually are (facts to verify during triage)                   
                                                                              
  A cue is an OSC signal, not a sound. In Sonic Pi code: cue :foo sends it,   
  sync :foo blocks a live_loop until it arrives — that is how users coordinate
  loops. The extension's cue features:                                        
                                                                              
  • **Cue Inspector**: watches the daemon's osc-cues port and lists arriving  
  cues (that is all it does — it never plays anything, by design).            
  • **Cue test bench**: SENDS a cue from VS Code to Sonic Pi's cue port — its 
  purpose is waking a live_loop that is synced on that name. If no loop is    
  synced, the user hears exactly nothing: correct behaviour, invisible to     
  anyone who does not know the semantics.                                     
                                                                              
  The user's confusion is therefore half-expected behaviour (cues don't play) 
  and half a real product gap (nothing in the panel says that).               
                                                                              
  ## Hypotheses to check (triage)                                             
                                                                              
  1. **Onboarding gap**: the panel has no empty-state text, header hint, or   
  tooltip saying what a cue is, why cues don't make sound, and what the two   
  views are for. Compare: docs browser, which self-explains.                  
  2. **Dead-end interaction**: the bench inserts a sync :name-wake but never  
  tells the user "now run a live_loop with sync on that name". If the user's  
  file has no synced loop, the bench is a silent no-op with zero feedback.    
  3. **Possible follow-on value**: a one-click snippet insert ("live_loop demo
  do; sync :name; play ...; end") so the bench demonstrates itself; or        
  detecting "cue sent, no syncers seen" and saying so. Scope decision, not bug-
  fix.                                                                        
  4. Possible real defect hiding here: if the user DID have a synced loop and 
  a bench cue did not wake it, that is a wire bug (cue port routing/osc-cues  
  port mismatch) — triage must distinguish "working as designed + bad         
  onboarding" from "actually broken".                                         
                                                                              
  ## Acceptance criteria                                                      
                                                                              
  [ ] Triage verdict names which of the four hypotheses hold, with file:line +
  wire evidence                                                               
  [ ] The cue panel tells a first-time user what a cue is and what each view  
  does (empty-state or header hint, wording human, not jargon)                
  [ ] A bench send with no synced loop gives visible feedback explaining the  
  likely reason (no syncer) instead of silence                                
  [ ] If triage finds a real wire defect, it is split to its own bug bean     
  [ ] npm test + integration green after the UX fix; budgets; zero            
  suppressions                                                                
                                                                              
  ## Skills for coder                                                         
                                                                              
  • /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules   
  • /home/blaze/.agents/skills/typescript/SKILL.md - TS feel of src/cue-      
  inspector.ts + src/cue-bench.ts

## Triage Verdict (2026-11-20)

### Hypothesis 1: Onboarding gap — **CONFIRMED**
- File: `src/cue-inspector.ts:1-65` — `CueInspector` implements `TreeDataProvider<Cue>` with no empty-state handling. `getChildren()` returns `[]` when no cues exist; `getTreeItem()` never renders guidance.
- File: `src/source-runner/extension.ts:562-620` — `registerCueInspector` creates `vscode.window.createTreeView('sonic-pi.cues', {...})` with `title: 'Cues'` but no `description` or empty-state text. Compare `docs-browser.ts` which self-explains via QuickPick placeholder.
- Evidence: User sees an empty panel titled "Cues" with filter/pause/clear buttons and zero explanation of what a cue is or why cues don't play sound.

### Hypothesis 2: Dead-end interaction — **CONFIRMED**
- File: `src/source-runner/extension.ts:646-658` — `cueSendTest` command sends the cue via `sendTestCue(address, args)` then shows `showInformationMessage(\`Sent test cue: ${address} ${args.join(' ')}\`)`. This message implies success, but if no `live_loop` is `sync`ed on that address, the user hears/see nothing. No follow-up guidance.
- Evidence: The success message is misleading — "Sent test cue" sounds like the job is done, but the actual purpose (waking a synced loop) has no visible outcome when no syncer exists.

### Hypothesis 3: Follow-on value (snippet insert / auto-detect syncer) — **OUT OF SCOPE**
- Bean explicitly calls this a scope decision, not a bug fix.

### Hypothesis 4: Real wire defect (cue port routing/osc-cues port mismatch) — **NOT FOUND**
- Wire evidence: `test/integration/fake-sonic-pi.js:268-285` — fake daemon binds `spec.ports.cues` UDP socket, decodes incoming OSC packets, records them, and echoes via `sendToGui(commandSocket, '/incoming/osc', [time, id, address, args.join(' ')])` — the exact shape `main.ts:184` consumes in `host.onCue.fire({ time, id, address, args })`.
- Real daemon: `spider-server.rb:982` sends `/incoming/osc` with `(time, id, address, args)` to GUI on cue receipt.
- CueBenchSender (`src/cue-bench.ts:64-80`) sends typed OSC to `serverOscCuesPort` (resolved from daemon stdout via `resolveOscCuesPort` at `src/source-runner/main.ts:589`).
- Round-trip verified by `test/unit/cue-bench.test.js` integration tests.
- **Conclusion**: The wire works as designed. The bug is purely onboarding/UX.

## Proof of Work

- Triage verdict (worker, cited in bean body): working-as-designed + zero onboarding - no wire defect found.
- Onboarding fix observed: empty-state guidance 'No cues yet - cues are sync signals, not sounds' + the full explainer (what a cue is, what each view does, 'Run a live_loop with sync :name to see it work') in src/cue-inspector.ts:16-29; bench send feedback names the likely reason (no synced loop) instead of silence.
- Red-first: cue-inspector tests 9-11 (empty panel shows guidance; disappears when cues arrive) failed before, pass after.
- Gates on the merged dev4 tip: node test/run-unit.js = 56 suites passed; npx tsc clean; lint + format clean; integration exit 0 (43 passing).
- Commit 06d2ec1.

Residual: cue panel deep-dive features (e.g. click-to-insert-sync-snippet) not in this bean's scope; can be a follow-up feature bean if wanted.
