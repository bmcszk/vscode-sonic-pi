#!/usr/bin/env node
// stopCell behavior with per-block jobs: when a whole-file run is split into per-block runs,
// each block gets its own job with its own cell key workspace. stopCell finds the job and
// sends /stop-job, never /stop-all-jobs.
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
	async 'stopCell with per-block workspace (cellKey) sends stop-job not stop-all-jobs'() {
		// given a runner wired to a fake osc and a per-block run carrying its cell key
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		const cellKeyA = cellKeyFor(0, BLOCK_A)
		fakeOsc().fire('/run/started', {
			address: '/run/started',
			args: [1, cellKeyA],
		})

		// when the cell mute stops that block's cell key
		main.stopCell([cellKeyA])
		await flush()

		// then /stop-job names job 1 and never /stop-all-jobs
		const addresses = sentAddresses()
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
	async 'whole-file run splits into per-block runs; mute on block A stops only that job'() {
		// given a file Run - the whole buffer with two blocks
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		main.runCode(`${BLOCK_A}\n\n${BLOCK_B}`)
		await flush()

		// Should send two /run-code messages, each with its cell key
		const runCodes = fakeOsc().sent.filter((m) => m.address === '/run-code')
		assert.strictEqual(runCodes.length, 2, 'whole-file run splits into two per-block runs')
		assert.ok(runCodes[0].args[2]?.includes('live_loop :a'), 'first run has block A cell key')
		assert.ok(runCodes[1].args[2]?.includes('live_loop :b'), 'second run has block B cell key')
		fakeOsc().sent.length = 0

		// given the daemon named those runs under their cell key workspaces
		fakeOsc().fire('/run/started', { address: '/run/started', args: [1, cellKeyFor(0, BLOCK_A)] })
		fakeOsc().fire('/run/started', { address: '/run/started', args: [2, cellKeyFor(4, BLOCK_B)] })
		await flush()

		// when the lens mute of block A names block A's key
		const stopped = main.stopCell([cellKeyFor(0, BLOCK_A)])
		await flush()

		// then only block A's job dies: /stop-job for job 1, NOT /stop-all-jobs
		assert.deepStrictEqual(sentAddresses(), ['/stop-job'], 'per-block mute stops only that block job')
		assert.deepStrictEqual(fakeOsc().sent[0].args, ['test-uuid', 1])
		assert.strictEqual(stopped, true, 'block A plays a live job, so the mute stopped it')
	},
	async 'a previous run going quiet between the send and its start keeps the captured keys'() {
		// given a whole-file send whose own session stop ends the previous run, and the daemon's
		// quiet push lands before the new run's start
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		main.runCode(`${BLOCK_A}\n\n${BLOCK_B}`)
		await flush()
		fakeOsc().fire('/runs/all-completed', { address: '/runs/all-completed', args: [] })
		fakeOsc().sent.length = 0

		// given the new run's blocks are then named
		fakeOsc().fire('/run/started', { address: '/run/started', args: [2, cellKeyFor(0, BLOCK_A)] })
		fakeOsc().fire('/run/started', { address: '/run/started', args: [3, cellKeyFor(4, BLOCK_B)] })
		await flush()

		// when the mute names block B's cell key
		main.stopCell([cellKeyFor(4, BLOCK_B)])
		await flush()

		// then its blocks still map to it, so the mute stops that job and not the session
		assert.deepStrictEqual(sentAddresses(), ['/stop-job'], 'the quiet push must not drop the keys')
	},
	async 'a mute click for a cell whose run already finished sends nothing'() {
		// given a job that started and already ended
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

		// when the mute click names that cell
		const stopped = main.stopCell([cellKeyA])
		await flush()

		// then nothing is sent: a dead job cannot be stop-jobbed again, and a lens mute must
		// never reach the session stop instead
		assert.strictEqual(stopped, false, 'nothing was playing, so nothing was stopped')
		assert.deepStrictEqual(sentAddresses(), [], 'a lens mute never degrades to /stop-all-jobs')
	},
	async 'a whole-file run the daemon reports as eval maps to its captured block keys'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		// given a whole-file send whose blocks captured their cell keys
		main.runCode(`${BLOCK_A}\n\n${BLOCK_B}`)
		await flush()
		fakeOsc().sent.length = 0

		// when the daemon reports that run under its default 'eval' workspace
		fakeOsc().fire('/run/started', { address: '/run/started', args: [1, 'eval'] })
		await flush()
		const stopped = main.stopCell([cellKeyFor(0, BLOCK_A)])
		await flush()

		// then the eval job claims the captured keys and the cell stop kills only that job
		assert.strictEqual(stopped, true, 'the eval job plays block A, so the mute stopped it')
		assert.deepStrictEqual(sentAddresses(), ['/stop-job'], 'a per-cell stop never degrades to stop-all')
		assert.deepStrictEqual(fakeOsc().sent[0].args, ['test-uuid', 1])
		assert.deepStrictEqual(main.pendingRunCells, [], 'the eval claim consumes the captured keys')
	},
	async 'an eval job with no captured keys stops nothing'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		// given the daemon names a job under 'eval' before any whole-file send captured keys
		fakeOsc().fire('/run/started', { address: '/run/started', args: [1, 'eval'] })
		await flush()

		// when a lens mute names a block cell key
		const stopped = main.stopCell([cellKeyFor(0, BLOCK_A)])
		await flush()

		// then nothing matches, so the stop reports false and never degrades to the session stop
		assert.strictEqual(stopped, false, 'an unmatched cell key stops nothing')
		assert.deepStrictEqual(sentAddresses(), [], 'a lens mute sends nothing when no job matches')
	},
	async 'a mute click for a cell that never ran sends nothing'() {
		// given a runner wired to a fake osc and a cell key that never ran
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		// when the mute click names that unknown cell
		const stopped = main.stopCell(['file://99:nonexistent'])
		await flush()

		// then it reports nothing stopped and sends nothing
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
