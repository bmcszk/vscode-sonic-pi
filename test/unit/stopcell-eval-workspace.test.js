#!/usr/bin/env node
// stopCell behavior with 'eval' workspace mapping: when a whole-file run maps to cell keys,
// stopCell should find the job and send /stop-job, never /stop-all-jobs.
const assert = require('assert')

const Module = require('module')
const { EventEmitter } = require('events')

const oscInstances = []

class FakeOsc {
	constructor() {
		this.handlers = new Map()
		this.sent = []
		oscInstances.push(this)
		const events = new Map()
		this.plugin = {
			socket: {
				connect: () => {},
				on: (name, cb) => {
					events.set(name, cb)
				},
				emit: (name, err) => {
					const cb = events.get(name)
					if (cb) cb(err)
				},
			},
		}
	}
	fire(address, message) {
		const callback = this.handlers.get(address)
		if (!callback) throw new Error(`no handler for ${address}`)
		callback(message)
	}
	sendError(error) {
		this.plugin.socket.emit('error', error)
	}
	open() {}
	on(address, callback) {
		if (address === 'error') {
			this.plugin.socket.on('error', callback)
			return
		}
		this.handlers.set(address, callback)
		return this.handlers.size
	}
	send(message) {
		this.sent.push(message)
	}
}
FakeOsc.Message = class {
	constructor(address, ...args) {
		this.address = address
		this.args = args
	}
}
FakeOsc.DatagramPlugin = class {}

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
		createOutputChannel: () => ({ append() {}, appendLine() {}, show() {}, dispose() {} }),
		createTextEditorDecorationType: () => ({}),
		showErrorMessage: async () => undefined,
		onDidChangeVisibleTextEditors() {},
	},
	workspace: {
		getConfiguration: () => ({ get: (_key, fallback) => fallback }),
		onDidChangeConfiguration() {},
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === 'osc-js') return FakeOsc
	return load.apply(this, arguments)
}

const { Main } = require('../../out/source-runner/main.js')
const { cellKeyFor } = require('../../out/codelenses.js')

const fakeOsc = () => oscInstances[oscInstances.length - 1]
const sentAddresses = () => fakeOsc().sent.map((m) => m.address)
const flush = () => new Promise((resolve) => setTimeout(resolve, 10))

const BLOCK_A = 'live_loop :a do\n  play 60\nend'
const BLOCK_B = 'live_loop :b do\n  play 62\nend'

const tests = {
	async 'stopCell with eval-mapped workspace (cellKeyA|cellKeyB) sends stop-job not stop-all-jobs'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		const cellKeyA = cellKeyFor(0, BLOCK_A)
		const cellKeyB = cellKeyFor(4, BLOCK_B)

		// A joint run of both blocks names them both on the wire, so its job carries both keys.
		fakeOsc().fire('/run/started', {
			address: '/run/started',
			args: [1, `${cellKeyA}|${cellKeyB}`],
		})

		main.stopCell([cellKeyA])
		await flush()

		const addresses = sentAddresses()

		// Should send /stop-job for job 1, NOT /stop-all-jobs
		assert.ok(
			addresses.includes('/stop-job'),
			'stopCell for mapped cell must send /stop-job, got: ' + addresses.join(','),
		)
		assert.ok(
			!addresses.includes('/stop-all-jobs'),
			'stopCell must NOT send /stop-all-jobs for a tracked cell',
		)
		const stopJob = fakeOsc().sent.find((m) => m.address === '/stop-job')
		assert.deepStrictEqual(stopJob.args, ['test-uuid', 1])
	},
	async 'the first whole-file run after activation: send, eval start, mute click sends stop-job'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		// given a file Run - the whole buffer, no cells arg - on a window that has not run yet,
		// so no dock exists for the file: only the send itself can remember what the run plays
		main.runCode(`${BLOCK_A}\n\n${BLOCK_B}`)
		await flush()
		const runCode = fakeOsc().sent.find((m) => m.address === '/run-code')
		assert.strictEqual(runCode.args.length, 2, 'a whole-file run carries no workspace of its own')
		fakeOsc().sent.length = 0

		// when the daemon names that run under its default workspace
		fakeOsc().fire('/run/started', { address: '/run/started', args: [1, 'eval'] })
		await flush()

		// and the lens mute of block A names block A's key
		const stopped = main.stopCell([cellKeyFor(0, BLOCK_A)])
		await flush()

		// then that run's job dies and nothing else: no whole-session stop on the wire
		assert.deepStrictEqual(
			sentAddresses(),
			['/stop-job'],
			'a whole-file run maps to its blocks, so the mute stops only that job',
		)
		assert.deepStrictEqual(fakeOsc().sent[0].args, ['test-uuid', 1])
		assert.strictEqual(stopped, true, 'block A plays a live job, so the mute stopped it')
		// The lens reads the same keys: both playing blocks can offer a stop for that one job.
		assert.deepStrictEqual(main.cellKeysOf(1), [cellKeyFor(0, BLOCK_A), cellKeyFor(4, BLOCK_B)])
	},
	async 'a previous run going quiet between the send and its start keeps the captured keys'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		// given a whole-file send whose own session stop ends the previous run, and the daemon's
		// quiet push lands before the new run's start
		main.runCode(`${BLOCK_A}\n\n${BLOCK_B}`)
		await flush()
		fakeOsc().fire('/runs/all-completed', { address: '/runs/all-completed', args: [] })
		fakeOsc().sent.length = 0

		// when the new run is then named
		fakeOsc().fire('/run/started', { address: '/run/started', args: [2, 'eval'] })
		await flush()

		// then its blocks still map to it, so the mute stops that job and not the session
		main.stopCell([cellKeyFor(4, BLOCK_B)])
		await flush()
		assert.deepStrictEqual(sentAddresses(), ['/stop-job'], 'the quiet push must not drop the keys')
	},
	async 'a mute click for a cell whose run already finished sends nothing'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		const cellKeyA = cellKeyFor(0, BLOCK_A)
		fakeOsc().fire('/run/started', { address: '/run/started', args: [1, cellKeyA] })
		fakeOsc().fire('/run/ended', { address: '/run/ended', args: [1] })
		await flush()
		fakeOsc().sent.length = 0

		const stopped = main.stopCell([cellKeyA])
		await flush()

		// A dead job cannot be stop-jobbed again, and a lens mute must never reach the session
		// stop instead: the other cells keep playing and the caller says why nothing stopped.
		assert.strictEqual(stopped, false, 'nothing was playing, so nothing was stopped')
		assert.deepStrictEqual(sentAddresses(), [], 'a lens mute never degrades to /stop-all-jobs')
	},
	async 'a mute click for a cell that never ran sends nothing'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		const stopped = main.stopCell(['file://99:nonexistent'])
		await flush()

		assert.strictEqual(stopped, false, 'an unknown cell stops nothing')
		assert.deepStrictEqual(sentAddresses(), [], 'only the file-level Stop stops the whole session')
	},
}

let failures = 0
const names = Object.keys(tests)

async function run() {
	for (const name of names) {
		try {
			oscInstances.length = 0
			await tests[name]()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.message}`)
		}
	}
	console.log(
		failures === 0 ? 'all stopcell eval tests passed' : `${failures} of ${names.length} tests failed`,
	)
	process.exit(failures === 0 ? 0 : 1)
}

void run()
