#!/usr/bin/env node
// Per-block job splitting: a whole-file run splits into N /run-code sends,
// one per playable block, each with its own cells arg (the block's cell key).
// Red-first: these tests MUST FAIL before the implementation lands.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

const oscSenders = []
let spawnedServer

class FakeOscSender {
	constructor(port) {
		this.port = port
		this.sent = []
		oscSenders.push(this)
		this.errorHandlers = []
	}
	onError(callback) {
		this.errorHandlers.push(callback)
	}
	send(message) {
		this.sent.push(message)
	}
}

const vscodeStub = {
	EventEmitter: class extends EventEmitter {
		fire(value) {
			this.emit('event', value)
		}
		event() {
			return { dispose() {} }
		}
	},
	Range: class {},
	Selection: class {},
	TextEditorRevealType: { InCenterIfOutsideViewport: 0 },
	window: {
		createOutputChannel: () => ({
			append: () => {},
			appendLine: () => {},
			show() {},
			dispose() {},
		}),
		createTextEditorDecorationType: () => ({}),
		showErrorMessage: async () => undefined,
		onDidChangeVisibleTextEditors() {},
	},
	workspace: {
		getConfiguration: () => ({ get: (_k, d) => d }),
		onDidChangeConfiguration() {},
	},
}

const childProcessStub = {
	spawn: () => {
		const proc = new EventEmitter()
		proc.stdout = new EventEmitter()
		proc.stderr = new EventEmitter()
		proc.kill = () => {}
		proc.unref = () => {}
		spawnedServer = proc
		return proc
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === 'child_process') return childProcessStub
	if (request === './oscsender') return { OscSender: FakeOscSender }
	return load.apply(this, arguments)
}

const { Main } = require('../../out/source-runner/main.js')

function booted(main, tokenOffset) {
	const started = main.startServer()
	spawnedServer.stdout.emit(
		'data',
		Buffer.from(`3888${tokenOffset % 10} 38877 38876 38878 4560 73422429${tokenOffset % 10}\n`),
	)
	return started
}

const flush = () => new Promise((resolve) => setImmediate(resolve))

const BLOCK_A = 'live_loop :a do\n  play 60\n  sleep 1\nend'
const BLOCK_B = 'live_loop :b do\n  play 62\n  sleep 1\nend'
const BLOCK_C = 'live_loop :c do\n  play 64\n  sleep 1\nend'

const DOC_TWO_BLOCKS = `${BLOCK_A}\n\n${BLOCK_B}`
const DOC_THREE_BLOCKS = `${BLOCK_A}\n\n${BLOCK_B}\n\n${BLOCK_C}`
const DOC_LEADING_SETTINGS = `use_bpm 90\n\n${BLOCK_A}`
const DOC_SETTINGS_ONLY = 'use_bpm 90\n\nuse_synth :beep'

const tests = {
	async 'whole-file run with two playable blocks sends two /run-code messages, each with its own cell key'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 5)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a whole-file run with two playable blocks is sent
		main.runCode(DOC_TWO_BLOCKS)
		await flush()
		await flush()

		// then two /run-code messages follow, each with its own cell key
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(
			runCodes.length,
			2,
			`expected 2 /run-code sends (one per block), got ${runCodes.length}`,
		)

		// Each run-code should have its own cells arg (the block's cell key)
		const cellsArg0 = runCodes[0].args[2] // args: [token, code, cells?, silent?]
		const cellsArg1 = runCodes[1].args[2]
		assert.ok(cellsArg0, 'first block run-code must have cells arg')
		assert.ok(cellsArg1, 'second block run-code must have cells arg')
		assert.ok(cellsArg0.includes('live_loop :a'), 'first cells arg must reference block A')
		assert.ok(cellsArg1.includes('live_loop :b'), 'second cells arg must reference block B')
		assert.notStrictEqual(cellsArg0, cellsArg1, 'each block must get a distinct cell key')

		// Each block should have its own code (padded to its start line)
		const code0 = runCodes[0].args[1]
		const code1 = runCodes[1].args[1]
		assert.ok(code0.includes('live_loop :a'), 'first block code must contain block A')
		assert.ok(code1.includes('live_loop :b'), 'second block code must contain block B')
	},

	async 'a whole-file run with leading settings carries them in the first block payload'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 13)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a file with leading settings and one playable block is sent
		main.runCode(DOC_LEADING_SETTINGS)
		await flush()
		await flush()

		// then the single block payload carries the leading setting at its file line
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(
			runCodes.length,
			1,
			`expected 1 /run-code send, got ${runCodes.length}`,
		)
		const code = runCodes[0].args[1]
		assert.ok(code.includes('use_bpm 90'), 'first block payload must carry the leading setting')
		const lines = code.split('\n')
		assert.strictEqual(lines[0], 'use_bpm 90', 'the setting keeps its file line position')
		assert.strictEqual(
			lines[2],
			'live_loop :a do',
			'first block line stays file-absolute inside the combined payload',
		)
	},

	async 'a settings-only file with no playable block sends its settings exactly once'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 14)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a settings-only file is run
		main.runCode(DOC_SETTINGS_ONLY)
		await flush()
		await flush()

		// then one settings run reaches the daemon with every setting once
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(
			runCodes.length,
			1,
			`expected 1 /run-code send, got ${runCodes.length}`,
		)
		const code = runCodes[0].args[1]
		assert.ok(code.includes('use_bpm 90'), 'settings line must reach the daemon')
		assert.ok(code.includes('use_synth :beep'), 'every setting line must reach the daemon')
		assert.strictEqual(code.match(/use_bpm 90/g).length, 1, 'settings must be sent exactly once')
	},

	async 'the second block wire code starts with exactly its editor line count of pad lines'() {
		// given
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 13)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when
		main.runCode(DOC_TWO_BLOCKS)
		await flush()
		await flush()

		// then
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(runCodes.length, 2, 'expected 2 /run-code sends (one per block)')
		const secondLines = runCodes[1].args[1].split('\n')
		const padLines = secondLines.findIndex((line) => line !== '#')
		const expectedLine = DOC_TWO_BLOCKS.split('\n').indexOf('live_loop :b do')
		assert.strictEqual(
			padLines,
			expectedLine,
			`second block wire code must carry exactly ${expectedLine} pad lines, got ${padLines}`,
		)
		assert.strictEqual(secondLines[padLines], 'live_loop :b do', 'block B follows its pad lines')
	},

	async 'whole-file run with three playable blocks sends three /run-code messages'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 6)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a whole-file run with three playable blocks is sent
		main.runCode(DOC_THREE_BLOCKS)
		await flush()
		await flush()

		// then three /run-code messages follow with their block keys
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(
			runCodes.length,
			3,
			`expected 3 /run-code sends (one per block), got ${runCodes.length}`,
		)

		const cellKeys = runCodes.map((m) => m.args[2])
		assert.ok(cellKeys[0].includes('live_loop :a'), 'block A cell key')
		assert.ok(cellKeys[1].includes('live_loop :b'), 'block B cell key')
		assert.ok(cellKeys[2].includes('live_loop :c'), 'block C cell key')
	},

	async 'assignment-only block is skipped (no /run-code for it)'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 7)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		const DOC_WITH_ASSIGNMENT = `x = 1\n\n${BLOCK_A}`
		// when a file with an assignment-only block is run
		main.runCode(DOC_WITH_ASSIGNMENT)
		await flush()
		await flush()

		// then only block A is sent (x = 1 is assignment-only, no playable content)
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(
			runCodes.length,
			1,
			`expected 1 /run-code send (assignment block skipped), got ${runCodes.length}`,
		)
		assert.ok(runCodes[0].args[1].includes('live_loop :a'))
	},

	async 'empty document sends no /run-code'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 8)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when an empty document is run
		main.runCode('')
		await flush()
		await flush()

		// then no /run-code is sent
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(runCodes.length, 0, 'empty document must send no runs')
	},

	async 'comment-only block is skipped'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 9)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		const DOC_WITH_COMMENT = `# just a comment\n\n${BLOCK_A}`
		// when a file with a comment-only block is run
		main.runCode(DOC_WITH_COMMENT)
		await flush()
		await flush()

		// then only block A is sent (the comment block is skipped)
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(
			runCodes.length,
			1,
			`expected 1 /run-code send (comment block skipped), got ${runCodes.length}`,
		)
		assert.ok(runCodes[0].args[1].includes('live_loop :a'))
	},

	async 'runReplacesSession=true still sends stop-all-jobs before the per-block runs'() {
		// given a booted runner whose play replaces the session
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 10)
		main.config.runReplacesSession = () => true
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a whole-file run with two blocks is sent
		main.runCode(DOC_TWO_BLOCKS)
		await flush()
		await flush()

		// then exactly one session stop precedes the two per-block runs
		const addresses = sender.sent.map((m) => m.address)
		const stopIndices = addresses.map((a, i) => (a === '/stop-all-jobs' ? i : -1)).filter((i) => i !== -1)
		const runCodeIndices = addresses.map((a, i) => (a === '/run-code' ? i : -1)).filter((i) => i !== -1)

		assert.strictEqual(stopIndices.length, 1, 'exactly one /stop-all-jobs for the whole-file run')
		assert.strictEqual(runCodeIndices.length, 2, 'two per-block runs must follow')
		assert.ok(stopIndices[0] < runCodeIndices[0], 'stop must come before first run-code')
		assert.ok(stopIndices[0] < runCodeIndices[1], 'stop must come before second run-code')
	},

	async 'runReplacesSession=false does not send stop-all-jobs, only per-block runs'() {
		// given a booted runner whose play layers on the session
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 11)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		main.config.runReplacesSession = () => false

		// when a whole-file run with two blocks is sent
		main.runCode(DOC_TWO_BLOCKS)
		await flush()
		await flush()

		// then only the two per-block runs go out, with no session stop
		const addresses = sender.sent.map((m) => m.address)
		const stopCount = addresses.filter((a) => a === '/stop-all-jobs').length
		const runCodeCount = addresses.filter((a) => a === '/run-code').length

		assert.strictEqual(stopCount, 0, 'no stop-all-jobs when layering is chosen')
		assert.strictEqual(runCodeCount, 2, 'two per-block runs still sent')
	},

	async 'safeMode prefixes every per-block run and keeps the block padding line count'() {
		// given a booted runner with safe mode on
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 15)
		main.config.safeMode = () => true
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a whole-file run with two playable blocks is sent
		main.runCode(DOC_TWO_BLOCKS)
		await flush()
		await flush()

		// then each block payload carries the prefix at line 0 and its pad lines after it
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(runCodes.length, 2, 'two per-block runs carry the prefix')
		const docLines = DOC_TWO_BLOCKS.split('\n')
		for (const [index, blockFirstLine] of [
			[0, 'live_loop :a do'],
			[1, 'live_loop :b do'],
		]) {
			const lines = runCodes[index].args[1].split('\n')
			assert.strictEqual(
				lines[0],
				'use_arg_checks true #__nosave__ set by Qt GUI user preferences.',
				`block ${index} payload must start with the safe-mode prefix`,
			)
			const body = lines.slice(1)
			const padLines = body.findIndex((line) => line !== '#')
			const expectedLine = docLines.indexOf(blockFirstLine)
			assert.strictEqual(
				padLines,
				expectedLine,
				`block ${index} must keep ${expectedLine} pad lines after the prefix, got ${padLines}`,
			)
			assert.strictEqual(body[padLines], blockFirstLine, `block ${index} follows its pad lines`)
		}
	},
	async 'cell run (with cells arg) is NOT split - only whole-file runs split'() {
		// given a booted runner with a recording sender
		const main = new Main()
		main.spiderServerScanner = () => undefined
		booted(main, 12)
		const sender = oscSenders.at(-1)
		sender.sent.length = 0

		// when a cell run is sent with an explicit cells arg
		main.runCode(BLOCK_A, 0, ['cell:0:' + BLOCK_A])
		await flush()
		await flush()

		// then it is sent once, unsplit
		const runCodes = sender.sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(runCodes.length, 1, 'cell run with explicit cells arg must NOT be split')
		assert.strictEqual(runCodes[0].args[2], 'cell:0:' + BLOCK_A)
	},
}

let failures = 0
const names = Object.keys(tests)

async function run() {
	for (const name of names) {
		try {
			oscSenders.length = 0
			await tests[name]()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.stack || error.message}`)
		}
	}
	console.log(
		failures === 0 ? 'all per-block-split tests passed' : `${failures} of ${names.length} tests failed`,
	)
	process.exit(failures === 0 ? 0 : 1)
}

void run()
