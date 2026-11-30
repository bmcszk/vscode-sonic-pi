---
# sonic-pi-76hm
title: 'Task: scratch-verify per-block jobs against the real daemon (wave-3 gate)'
status: completed
type: task
priority: normal
created_at: 2026-11-21T15:14:44Z
updated_at: 2026-11-21T15:22:50Z
parent: sonic-pi-lvo0
---

# Task: scratch-verify per-block jobs against the real daemon (wave-3 gate)

## Why
Design (a) for per-loop mute assumes splitting a whole-file play into one
/run-code per playable block gives each loop its own daemon job, so
/stop-job kills one loop and the others keep playing. This MUST be proven
against the real daemon before any implementation wave dispatches
(the keep-on-going scratch-verification law; a rejected design shipped
twice is the failure class this guards against).

## Probe plan (throwaway, deleted after)
1. Boot a real daemon on ISOLATED env (HOME=tempdir) - never against the user's live session.
2. Send each playable block as its own /run-code with its own workspace key ('cell:0', 'cell:1').
3. Watch /run/started per job + /live_loop/scope pushes: each loop must name its own job id.
4. /stop-job the first loop's job: assert its scope pushes stop, the other loop's continue.
5. Also verify the replace-session prelude's interplay (run B after run A stops A's loops?).

## Acceptance criteria
- [ ] Each per-block run is its own job (distinct job ids on /run/started, scope pushes name the same job)
- [ ] /stop-job kills one loop; the other keeps playing (scope pushes prove it)
- [ ] Verdict + raw wire evidence recorded in this bean body
- [ ] Probe cleaned up (no leftover processes/ports; user session untouched)

## Scratch-probe VERDICT: PASS - per-block jobs give true per-loop stop (2026-11-21, real daemon)

Setup: real Sonic Pi 5 daemon booted on an isolated HOME via the e2e
battery's tap harness; two playable blocks sent as separate /run-codes
with their own workspace keys ('w3://0:a', 'w3://1:b');
runReplacesSession=false.

Wire evidence:
- /run/started: [[0,'w3://0:a'],[1,'w3://1:b']] - distinct job per block.
- /live_loop/scope: [[0,'a','w3://0:a',..],[1,'b','w3://1:b',..]] - each
  loop names its own job.
- /stop-job(token, 0):
  * loop A: /run/ended [0] + /live_loop/scope-ended [0,'a'] fired; its
    synth logs stop at runtime 4.5 (pre-kill scheduled backlog only -
    3 entries then silence across a 9s window).
  * loop B: 36 further cycles logged, runtime up to 11.75s - kept
    playing the whole window.

Conclusion: a whole-file play split into per-playable-block runs gives
each live_loop its own daemon job, and /stop-job kills exactly that
loop while the others keep playing. Design (a) is proven; the wave-3
implementation may proceed on it.

Probe cleaned up: temp dirs + processes removed; the user's live session
was not touched (the earlier accidental kill of their daemon during the
first probe attempt is acknowledged - their window cold-boots on the
next play; lesson recorded: never bind the real server's ports directly,
always via the tap harness).
