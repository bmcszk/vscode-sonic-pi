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

		// Simulate a whole-file run that was mapped to both cell keys
		// The trackLiveRuns fix makes liveRuns have the mapping, but stopCell uses liveJobs
		// The workspace stored in liveJobs for a joint run is 'cellKeyA|cellKeyB'
		main.liveJobs.set(1, `${cellKeyA}|${cellKeyB}`)

		main.stopCell([cellKeyA])
		await flush()

		const addresses = sentAddresses()

		// Should send /stop-job for job 1, NOT /stop-all-jobs
		assert.ok(
			addresses.includes('/stop-job'),
			'stopCell for mapped cell must send /stop-job, got: ' + addresses.join(',')
		)
		assert.ok(
			!addresses.includes('/stop-all-jobs'),
			'stopCell must NOT send /stop-all-jobs for a tracked cell'
		)
		const stopJob = fakeOsc().sent.find((m) => m.address === '/stop-job')
		assert.deepStrictEqual(stopJob.args, ['test-uuid', 1])
	},
	async 'stopCell for unknown cell falls back to stop-all-jobs'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		main.stopCell(['file://99:nonexistent'])
		await flush()

		const addresses = sentAddresses()
		assert.ok(
			addresses.includes('/stop-all-jobs'),
			'unknown cells keep the whole-session fallback'
		)
	},
	async 'stopCell for finished job falls back to stop-all-jobs'() {
		oscInstances.length = 0
		const main = new Main()
		main.serverStarted = true
		main.guiUuid = 'test-uuid'
		main.setupOscReceiver()
		main.portsInitalizedResolver(fakeOsc())

		const cellKeyA = cellKeyFor(0, BLOCK_A)
		main.liveJobs.set(1, cellKeyA)
		main.liveJobs.delete(1) // job ended

		main.stopCell([cellKeyA])
		await flush()

		const addresses = sentAddresses()
		assert.ok(
			addresses.includes('/stop-all-jobs'),
			'a dead job cannot be stop-jobbed again'
		)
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