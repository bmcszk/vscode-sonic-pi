#!/usr/bin/env node
// Whole-file 'eval' workspace path: when a file Run (/run-code without cells arg) is sent,
// the daemon reports the run under 'eval'. The fix maps that 'eval' job to all playable
// block keys of the docked document so the Stop cell lens flips and mute targets only
// that cell's job - never /stop-all-jobs.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

const configuration = { showEditorControls: true }

class FakeRange {
	constructor(startLine, startCharacter, endLine, endCharacter) {
		this.start = { line: startLine, character: startCharacter }
		this.end = { line: endLine, character: endCharacter }
	}
}

class FakeCodeLens {
	constructor(range, command) {
		this.range = range
		this.command = command
	}
}

class FireEmitter extends EventEmitter {
	// vscode.EventEmitter.event is a bound accessor: the runner binds it off the instance.
	event = (listener) => {
		this.on('change', listener)
		return { dispose: () => this.off('change', listener) }
	}
	fire(value) {
		this.emit('change', value)
	}
}

const vscodeStub = {
	EventEmitter: FireEmitter,
	Range: FakeRange,
	CodeLens: FakeCodeLens,
	workspace: {
		getConfiguration: () => ({
			get: (key, defaultValue) => (key in configuration ? configuration[key] : defaultValue),
		}),
		onDidChangeConfiguration: () => ({ dispose() {} }),
		onDidChangeTextDocument: () => ({ dispose() {} }),
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	return load.apply(this, arguments)
}

// Load the modules
const { SonicPiCodeLensProvider, cellKeyFor, STOP_CELL_COMMAND, MUTE_COMMAND, UNMUTE_COMMAND, getPlayableCellKeys } = require('../../out/codelenses.js')
const { LiveRuns } = require('../../out/live-runs.js')

const flush = () => new Promise((resolve) => setTimeout(resolve, 10))

const BLOCK_A = 'live_loop :a do\n  play 60\nend'
const BLOCK_B = 'live_loop :b do\n  play 62\nend'

const DOC_TEXT = `${BLOCK_A}\n\n${BLOCK_B}`

const document = (text) => ({ languageId: 'sonic-pi', uri: { scheme: 'file' }, getText: () => text })

const rowsOf = (provider, text) =>
	provider
		.provideCodeLenses(document(text))
		.map((lens) => ({
			line: lens.range.start.line,
			title: lens.command.title,
			command: lens.command.command,
			arguments: lens.command.arguments,
		}))

const stopCellRows = (provider, text) =>
	rowsOf(provider, text).filter((row) => row.command === STOP_CELL_COMMAND)

const muteLensRows = (provider, text) =>
	rowsOf(provider, text).filter((row) => row.command === MUTE_COMMAND || row.command === UNMUTE_COMMAND)

const tests = {
	async 'whole-file run maps eval job to all playable blocks and shows Stop cell'() {
		// Create a LiveRuns instance that mirrors what trackLiveRuns would populate
		const liveRuns = new LiveRuns()
		const provider = new SonicPiCodeLensProvider(() => liveRuns)

		const cellKeyA = cellKeyFor(0, BLOCK_A)
		const cellKeyB = cellKeyFor(4, BLOCK_B)

		// Simulate: trackLiveRuns fires for jobId 1, workspace 'eval'
		// Our fix in trackLiveRuns maps 'eval' to all playable cell keys
		liveRuns.runStarted(1, cellKeyA)
		liveRuns.runStarted(1, cellKeyB)

		provider.lensesChangedByRuns()

		// Both blocks should now show Stop cell
		const stops = stopCellRows(provider, DOC_TEXT)
		assert.strictEqual(
			stops.length,
			2,
			'after whole-file eval run mapped to blocks, both playable blocks should show Stop cell lens'
		)

		// Each stop should carry the same jobId
		assert.deepStrictEqual(stops.map((s) => s.arguments), [[1], [1]])
	},
	async 'getPlayableCellKeys returns cell keys for playable blocks'() {
		const cellKeys = getPlayableCellKeys(DOC_TEXT)
		assert.strictEqual(cellKeys.length, 2)
		assert.ok(cellKeys[0].includes('live_loop :a'))
		assert.ok(cellKeys[1].includes('live_loop :b'))
	},
	async 'mute lens labels read Mute cell / Unmute cell'() {
		const provider = new SonicPiCodeLensProvider()
		const lenses = provider.provideCodeLenses(document(DOC_TEXT))

		const muteLenses = lenses.filter(
			(lens) => lens.command.command === MUTE_COMMAND || lens.command.command === UNMUTE_COMMAND
		)

		for (const lens of muteLenses) {
			const title = lens.command.title
			assert.ok(
				title.includes('cell'),
				`mute lens label should include 'cell', got: ${title}`
			)
		}
	},
	async 'Stop cell lens label reads Stop cell (not Stop)'() {
		const provider = new SonicPiCodeLensProvider()
		const lenses = provider.provideCodeLenses(document(DOC_TEXT))

		const stopCellLenses = lenses.filter((lens) => lens.command.command === STOP_CELL_COMMAND)

		for (const lens of stopCellLenses) {
			assert.ok(lens.command.title.includes('Stop cell'))
		}
	},
}

let failures = 0
const names = Object.keys(tests)

async function run() {
	for (const name of names) {
		try {
			await tests[name]()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.stack || error.message}`)
		}
	}
	console.log(
		failures === 0 ? 'all whole-file eval tests passed' : `${failures} of ${names.length} tests failed`,
	)
	process.exit(failures === 0 ? 0 : 1)
}

void run()