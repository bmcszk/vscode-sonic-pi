---
# sonic-pi-1xw5
title: 'Bug: cue panel does nothing visible - user has no idea what cues are for'
status: in-progress
type: bug
priority: normal
created_at: 2026-11-20T21:19:29Z
updated_at: 2026-11-20T22:06:29Z
parent: sonic-pi-mei4
---

# Bug: cue panel leaves users stuck — "wtf should I do with sonic cues? They don't play or anything"

## User report (2026-11-20, verbatim)
"wtf should I do with sonic cues? They dont play or anything what can i do with it?"

Context: user just installed the dev4 build and opened the Cue panel (Cue Inspector + cue test bench, F5/F6). They see cues arriving (or an empty panel) and have no idea what the feature is FOR. Their mental model: a cue should play something. It doesn't, nothing explains why, and the UI offers no next step.

## What cues actually are (facts to verify during triage)
A cue is an OSC signal, not a sound. In Sonic Pi code: `cue :foo` sends it, `sync :foo` blocks a live_loop until it arrives — that is how users coordinate loops. The extension's cue features:
- **Cue Inspector**: watches the daemon's osc-cues port and lists arriving cues (that is all it does — it never plays anything, by design).
- **Cue test bench**: SENDS a cue from VS Code to Sonic Pi's cue port — its purpose is waking a live_loop that is `sync`ed on that name. If no loop is synced, the user hears exactly nothing: correct behaviour, invisible to anyone who does not know the semantics.

The user's confusion is therefore half-expected behaviour (cues don't play) and half a real product gap (nothing in the panel says that).

## Hypotheses to check (triage)
1. **Onboarding gap**: the panel has no empty-state text, header hint, or tooltip saying what a cue is, why cues don't make sound, and what the two views are for. Compare: docs browser, which self-explains.
2. **Dead-end interaction**: the bench inserts a `sync :name`-wake but never tells the user "now run a live_loop with sync on that name". If the user's file has no synced loop, the bench is a silent no-op with zero feedback.
3. **Possible follow-on value**: a one-click snippet insert ("live_loop demo do; sync :name; play ...; end") so the bench demonstrates itself; or detecting "cue sent, no syncers seen" and saying so. Scope decision, not bug-fix.
4. Possible real defect hiding here: if the user DID have a synced loop and a bench cue did not wake it, that is a wire bug (cue port routing/osc-cues port mismatch) — triage must distinguish "working as designed + bad onboarding" from "actually broken".

## Acceptance criteria
- [ ] Triage verdict names which of the four hypotheses hold, with file:line + wire evidence
- [ ] The cue panel tells a first-time user what a cue is and what each view does (empty-state or header hint, wording human, not jargon)
- [ ] A bench send with no synced loop gives visible feedback explaining the likely reason (no syncer) instead of silence
- [ ] If triage finds a real wire defect, it is split to its own bug bean
- [ ] npm test + integration green after the UX fix; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md - general coding rules
- /home/blaze/.agents/skills/typescript/SKILL.md - TS feel of src/cue-inspector.ts + src/cue-bench.ts
