---
# sonic-pi-zdbn
title: 'Task P2: test-hygiene batch - FakeMain replacement, stub factories, real-spawn boots, scenario merge'
status: scrapped
type: task
priority: normal
created_at: 2026-12-21T22:20:28Z
updated_at: 2026-12-21T22:31:35Z
parent: sonic-pi-p1fk
---

## Findings (test-suites reviewer P2s; full evidence in reviews/re-master.test-suites.md)

The runner P2 hygiene items that are test-side: FakeMain in notebook.test.js replaced by the run-selected capture pattern; statusbar per-test window stub factory (module-level stub leaks answers); gwt markers for 7 sampled suites; activation.test.js try/finally; lsp-didopen-background private FakeOsc straggler -> fakeOscFor; per-block-split/run-replaces child_process stubs -> real-spawn stand-in (removes the fabricated booted()); merge the overlapping wire mute scenarios (keep mutePerLoop, fold the ended-absence check in, delete mute/unmute); delete the assertion-less "mute and unmute without error" integration test; server-lifecycle gate test asserts the info message via a host showInformationMessage wrap.

## Acceptance criteria

[ ] mechanical test cleanups keep coverage identical or stronger; battery green
[ ] npm test + integration + wire 5/5 green

## Reasons for Scrapping

Superseded by per-finding task beans (user direction: all findings tracked individually). Each numbered finding in this bean's body now has its own child task bean under the re-evaluation epic; the bean bodies carry the full evidence.
