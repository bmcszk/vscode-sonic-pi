import OSC from 'osc-js'

// A sender needs nothing from Main beyond the queued send fn and the daemon's token.
export type SenderContext = {
	send: (message: OSC.Message) => void
	token: number
}

// Helper to force a float OSC type tag ('f') even for whole-number values (e.g. 2.0).
// osc-js's automatic typeTag returns 'i' for 2.0 because 2.0 % 1 === 0.
// We build a TypedMessage with explicit types, then cast to Message for the send() signature.
// Upstream's set_drive! (sound.rb:2409-2416) is dB-linear over a 0..1 amount:
// gain = 0.25 * 16**amount (0 = quarter gain, 0.5 = unity, 1 = 4x). The wire takes
// that amount, not the linear gain the UI shows. Without this conversion every
// whole-number entry above 1 clamps to amount 1 and lands as exactly 4x gain
// (the 'drive 2.0 becomes 4.0' report). gainToDriveAmount is its exact inverse.
export const gainToDriveAmount = (gain: number): number => Math.log(gain / 0.25) / Math.log(16)

const buildDriveMessage = (token: number, amp: number): OSC.Message => {
	// The d.ts is incomplete: TypedMessage constructor accepts objects with {type, value}
	// but the type definition doesn't include them. Cast through unknown to satisfy TS.
	const TypedMessage = (
		OSC as unknown as { TypedMessage: new (address: string, args: unknown[]) => OSC.Message }
	).TypedMessage
	const msg = new TypedMessage('/mixer-drive', [
		{ type: 'i', value: token },
		{ type: 'f', value: gainToDriveAmount(amp) },
		{ type: 'i', value: 1 },
	] as unknown as unknown[])
	// TypedMessage extends Message, so this assignment is safe at runtime.
	// The typeTag string is already correct ('ifi'), and args are [token, amp, 1].
	return msg
}

// Ask the daemon to leave on its own terms (spider-server.rb:354-362 -> runtime.rb:1445-1451):
// the runtime stops the jobs scheduler-clean before its at_exit pushes /exited. The token is
// what fences the call to the daemon that booted here.
export const exitGracefully = ({ send, token }: SenderContext) => send(new OSC.Message('/exit', token))

export const cuePortStart = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/cue-port-start', token))

export const cuePortStop = ({ send, token }: SenderContext) => send(new OSC.Message('/cue-port-stop', token))

export const cuePortExternal = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/cue-port-external', token))

export const cuePortInternal = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/cue-port-internal', token))

export const startRecording = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/start-recording', token))

export const stopRecording = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/stop-recording', token))

export const saveRecording = ({ send, token }: SenderContext, path: string) =>
	send(new OSC.Message('/save-recording', token, path))

export const deleteRecording = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/delete-recording', token))

export const mixerInvertStereo = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/mixer-invert-stereo', token))

export const mixerStandardStereo = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/mixer-standard-stereo', token))

export const mixerMonoMode = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/mixer-mono-mode', token))

export const mixerStereoMode = ({ send, token }: SenderContext) =>
	send(new OSC.Message('/mixer-stereo-mode', token))

// Pre-limiter gain. The daemon expects /mixer-drive(token, amp, silent); silent=1
// keeps the level change out of the cue log. amp MUST be float-tagged ('f') on the wire:
// osc-js's automatic typeTag returns 'i' for whole numbers (2.0 -> 'i'), but the daemon
// reads the arg as Integer then to_f's it, and Int32-wraps huge values.
export const setDrive = ({ send, token }: SenderContext, amp: number) => send(buildDriveMessage(token, amp))

export const setLpf = ({ send, token }: SenderContext, freq: number | 'off') =>
	send(
		freq === 'off'
			? new OSC.Message('/mixer-lpf-disable', token)
			: new OSC.Message('/mixer-lpf-enable', token, freq),
	)

export const setHpf = ({ send, token }: SenderContext, freq: number | 'off') =>
	send(
		freq === 'off'
			? new OSC.Message('/mixer-hpf-disable', token)
			: new OSC.Message('/mixer-hpf-enable', token, freq),
	)

// Master fader after the limiter; the server clamps the passed amp to 0..1.
export const setMasterVolume = ({ send, token }: SenderContext, volumePercent: number) =>
	send(new OSC.Message('/mixer-output-volume', token, volumePercent / 100))

// Per-device MIDI/gamepad enables carry on=1|0, never a boolean: the daemon tests args[3]==1
// (spider-server.rb:746-764). A MIDI port is addressed by its display name; a gamepad by its
// index in devices-list.
export const midiPortEnable = (
	{ send, token }: SenderContext,
	direction: 'in' | 'out',
	port: string,
	on: boolean,
) => send(new OSC.Message('/midi-port-enable', token, direction, port, on ? 1 : 0))

// Re-enumeration: the daemon refreshes its device list and pushes it again.
export const midiReset = ({ send, token }: SenderContext) => send(new OSC.Message('/midi-reset', token))

export const gamepadEnable = ({ send, token }: SenderContext, pad: number, on: boolean) =>
	send(new OSC.Message('/gamepad-enable', token, pad, on ? 1 : 0))

export const gamepadStart = ({ send, token }: SenderContext) => send(new OSC.Message('/gamepad-start', token))

export const gamepadStop = ({ send, token }: SenderContext) => send(new OSC.Message('/gamepad-stop', token))
