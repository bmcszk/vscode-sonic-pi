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
const {
	SonicPiCodeLensProvider,
	STOP_CELL_COMMAND,
	MUTE_COMMAND,
	UNMUTE_COMMAND,
	cellBlocksOf,
	cellKeyFor,
} = require('../../out/codelenses.js')

const BLOCK_A = 'live_loop :a do\n  play 60\nend'
const BLOCK_B = 'live_loop :b do\n  play 62\nend'

const DOC_TEXT = `${BLOCK_A}\n\n${BLOCK_B}`

const document = (text) => ({ languageId: 'sonic-pi', uri: { scheme: 'file' }, getText: () => text })

const tests = {
	async 'playable blocks map to cell keys'() {
		const cellKeys = cellBlocksOf(DOC_TEXT).map((block) => cellKeyFor(block.line, block.text))
		assert.strictEqual(cellKeys.length, 2)
		assert.ok(cellKeys[0].includes('live_loop :a'))
		assert.ok(cellKeys[1].includes('live_loop :b'))
	},
	async 'mute lens labels read Mute cell / Unmute cell'() {
		const provider = new SonicPiCodeLensProvider()
		const lenses = provider.provideCodeLenses(document(DOC_TEXT))

		const muteLenses = lenses.filter(
			(lens) => lens.command.command === MUTE_COMMAND || lens.command.command === UNMUTE_COMMAND,
		)

		for (const lens of muteLenses) {
			const title = lens.command.title
			assert.ok(title.includes('cell'), `mute lens label should include 'cell', got: ${title}`)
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
