// A run's workspace is what its cell stop and its lens hang on, so both spellings of it live here.
// A cell run names the cells it plays ('cellKey' or 'cellKey|cellKey'). A whole-file run carries no
// workspace and the daemon reports it under its own default, so the sender captures the blocks'
// keys when it sends the run and the first job it reports claims them: sending is the only moment
// both the code and the run are in hand, and the dock of a file run does not exist yet on the first
// play after activation - reading it there mapped no cell and let a mute reach the session stop.
import { SETTING_LINE, blocksOf, cellKeyFor, hasPlayableLine, isAssignmentOnly } from '../codelenses'

export const DAEMON_DEFAULT_WORKSPACE = 'eval'
const CELL_KEY_SEPARATOR = '|'

// The joined cell keys the runner's live-run registry stores for a run: a cell run's workspace names
// them outright, a whole-file run maps to the keys captured when it was sent.
export const workspaceCells = (workspace: string, pending: string[]): string => {
	if (workspace !== DAEMON_DEFAULT_WORKSPACE) return workspace
	return pending.length > 0 ? pending.join(CELL_KEY_SEPARATOR) : workspace
}

// The cell keys a live job plays.
export const cellsOfRun = (joined: string | undefined): string[] => joined?.split(CELL_KEY_SEPARATOR) ?? []

// The playable blocks a whole-file run is split into: each one is sent as its own /run-code with
// its own cell key as workspace, so every live_loop gets its own daemon job and a per-cell mute
// stops exactly that loop instead of the whole session. A block with no playable line (comments,
// assignment-only locals) would run as nothing, so it is left out; the leading settings lines ride
// the first block's payload so the file's tempo and synth bindings still reach the daemon, and a
// settings-only file sends one settings run.
export interface WholeFileBlock {
	line: number
	cellKey: string
	paddedCode: string
}

export function wholeFileBlocks(text: string): WholeFileBlock[] {
	const playableBlocks = blocksOf(text).filter(
		(block) => hasPlayableLine(block.text) && !isAssignmentOnly(block.text),
	)
	if (playableBlocks.length === 0) {
		return settingsOnlyBlocks(text)
	}
	const firstBlockLine = playableBlocks[0].line
	const leadingSettings = leadingSettingsCode(text, firstBlockLine)
	return playableBlocks.map((block, index) => ({
		line: block.line,
		cellKey: cellKeyFor(block.line, block.text),
		paddedCode: index === 0 ? leadingSettings + block.text : '#\n'.repeat(block.line) + block.text,
	}))
}

function leadingSettingsCode(text: string, firstBlockLine: number): string {
	const lines = text.split(/\r?\n/).slice(0, firstBlockLine)
	return lines.length === 0 ? '' : lines.map(settingsOrCommentLine).join('\n') + '\n'
}

function settingsOnlyBlocks(text: string): WholeFileBlock[] {
	const lines = text.split(/\r?\n/)
	if (!lines.some((raw) => SETTING_LINE.test(raw.trim()))) return []
	return [
		{
			line: 0,
			cellKey: cellKeyFor(0, text),
			paddedCode: lines.map(settingsOrCommentLine).join('\n'),
		},
	]
}

function settingsOrCommentLine(raw: string): string {
	const trimmed = raw.trim()
	if (trimmed === '' || trimmed.startsWith('#') || SETTING_LINE.test(trimmed)) return raw
	return '#'
}

// A spawn that fails to start (missing interpreter, missing launcher) emits 'error' and never
// writes stdout: without these handlers the boot promise stays pending forever and a start or
// restart hangs until something kills it (the CI job timeout was the first detector). The
// failed spawn stays the daemonProcess handle, so the caller's cleanup paths remain valid.
export const wireBootFailure = (
	spawned: { on: (event: string, handler: (...args: unknown[]) => void) => unknown },
	log: (line: string) => void,
	reject: (error: Error) => void,
	settled: { value: boolean },
): void => {
	spawned.on('error', (error: unknown) => {
		const message = error instanceof Error ? error.message : String(error)
		log(`Failed to start the Sonic Pi daemon: ${message}`)
		settled.value = true
		reject(new Error(`The Sonic Pi daemon could not start: ${message}`))
	})
	spawned.on('exit', (code: unknown, signal: unknown) => {
		if (settled.value) return
		settled.value = true
		reject(new Error(`The Sonic Pi daemon exited during boot (${code}/${signal})`))
	})
}
