---
# sonic-pi-ve7l
title: 'Bug P1: MIDI port enable/disable sends an index where the daemon expects a port name'
status: in-progress
type: bug
priority: high
created_at: 2026-12-21T13:06:17Z
updated_at: 2026-12-21T14:23:09Z
parent: sonic-pi-hzc0
---

# Bug (P1): MIDI port enable/disable sends an index where the daemon expects a port name

## Root cause (verified: orchestrator + reviewer, upstream source cited)
src/device-ports.ts:130 sends midiPortEnable(picked.port, portIndexFor(items, picked), on) -
a numeric index. Upstream runtime.rb:998 __midi_port_enable passes it to
midi_api.rb:121 midi_port_enable! which does port = port.to_s: the value becomes the port
NAME ("2"). Real port names come from /midi/in-ports pushes like "0\tmidi_through_port-0_14_0"
- no port is ever named "2", so the enable/disable mutes nothing and pollutes the daemon's
disabled-ports record.

## Fix
Carry the port's display name through PortPickerItem (it is already parsed in
parseDevicePairs) and send THAT; delete portIndexFor (src/device-ports.ts:135-136); update
pickMidiPortForTest seam (src/source-runner/extension.ts:246-253) and midi tests.

## Acceptance criteria
- [ ] Red-first unit: the send carries the port NAME string, not an index (midi.test.js or device-pickers.test.js)
- [ ] Red-first e2e or integration: toggling a port sends /midi-port-enable(token, dir, <name>, 1) where <name> matches a pushed port name
- [ ] npm test + integration green; budgets; zero suppressions

## Skills for coder
- /home/blaze/.agents/skills/coding-rules/SKILL.md
- /home/blaze/.agents/skills/typescript/SKILL.md
