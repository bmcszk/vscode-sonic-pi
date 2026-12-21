---
# sonic-pi-yshs
title: 'Bug P1: mixer.test.js asserts the pre-wave-2 drive wire shape and exits 0 while printing FAIL'
status: completed
type: bug
priority: high
created_at: 2026-12-21T14:14:53Z
updated_at: 2026-12-21T17:12:17Z
parent: sonic-pi-hzc0
---

## Root cause (parent-verified during wave-A merge gates)

test/unit/mixer.test.js still asserts the pre-wave-2 drive wire shape: it expects /mixer-drive args (token, 1.5, 1) with the RAW amp, but the wave-2 drive-honesty fix correctly sends the gain-derived drive amount (log(gain/0.25)/log(16) = 0.6462 for gain 1.5, float-tagged), matching upstream set_drive! semantics - proven by the e2e wire drive-echo scenario on the real daemon. The suite prints "FAIL - setDrive emits /mixer-drive..." and "0.75 !== 2" yet EXITS 0: its failure counting does not track these assertions, so the full battery stays green while a test lies in its output.

## Evidence

node --experimental-strip-types --test test/unit/mixer.test.js prints:
FAIL - setDrive emits /mixer-drive with (token, amp, silent=1): + 0.646240625180289 - 1.5
FAIL - setDrive roundtrip exact for 2, 1.5, 4: 0.75 !== 2
...and exits 0. Full npm test battery green.

## Fix direction

Update the two setDrive assertions to the wave-2 wire shape (derived amount + float tag), and fix the suite failure accounting so any FAIL line forces exit 1.

## Acceptance criteria

[ ] mixer.test.js green with the derived-amount assertions, zero FAIL lines in output
[ ] A deliberately broken assertion in a scratch copy exits 1 (the suite can no longer lie)
[ ] npm test green; zero suppressions

## Skills for coder

- /home/blaze/.pi/agent/skills/coding-rules/SKILL.md

## Proof of Work

- RED (worker): mixer.test.js printed 2 FAIL lines (stale raw-amp assertions vs the wave-2 derived amount) and exited 0; scratch copy with a broken assertion exited 1 only after the accounting fix, proving the suite can no longer lie.
- Fix (f3d5a6a, parent-reviewed + merged): derived-amount + float-tag assertions; EventEmitter stub registers listeners so the last test actually runs; process.exitCode=1 in the catch.
- Parent verification: merged suite green with ZERO FAIL lines; full battery now 63/63; zero FAIL lines in npm test output.
- Residual: none.
