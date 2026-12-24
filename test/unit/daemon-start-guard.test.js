#!/usr/bin/env node
// Token consumption: an unrecognized daemon stdout line aborts the server start and never reaches OSC.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

const loggedLines = []
const errorsShown = []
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
	dispose() {}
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
			append: (line) => loggedLines.push(line),
			appendLine: (line) => loggedLines.push(line),
			show() {},
			dispose() {},
		}),
		createTextEditorDecorationType: () => ({}),
		showErrorMessage: async (message) => {
			errorsShown.push(message)
			return undefined
		},
		onDidChangeVisibleTextEditors() {},
	},
	workspace: {
		getConfiguration: () => ({}),
		onDidChangeConfiguration() {},
	},
}

const childProcessStub = {
	spawn: () => {
		// The stand-in daemon ignores /exit, so the graceful deadline ends in the fallback kill.
		spawnedServer = new EventEmitter()
		spawnedServer.stdout = new EventEmitter()
		spawnedServer.stderr = new EventEmitter()
		spawnedServer.exitCode = null
		spawnedServer.signalCode = null
		spawnedServer.kill = () => spawnedServer.emit('exit', null, 'SIGTERM')
		return spawnedServer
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

function daemonReports(line) {
	const main = new Main()
	const starting = main.startRubyServer()
	spawnedServer.stdout.emit('data', Buffer.from(line + '\n'))
	return { main, starting }
}

// The restart retires the old daemon before it boots the fresh one: it reports its own
// 'stopped' once the graceful wait ends, and the stand-in daemon leaves on the fallback kill
// that ends the wait. The fresh spawn's stdout is only read after that, so the restart's line
// has to arrive once the retirement is over.
const GRACEFUL_DEADLINE_MS = 2000

const tests = {
	async 'uses the token from a 6-value line for OSC'() {
		loggedLines.length = 0
		oscSenders.length = 0
		const { main, starting } = daemonReports('38880 38877 38876 38878 4560 1411627710')
		await starting
		assert.strictEqual(main.guiUuid, 1411627710)
		assert.strictEqual(oscSenders.length, 1)
		assert.strictEqual(oscSenders[0].port, 38876)
	},

	async 'uses a negative token for OSC'() {
		oscSenders.length = 0
		const { main, starting } = daemonReports('38880 38877 38876 38878 4560 -2000447764')
		await starting
		assert.strictEqual(main.guiUuid, -2000447764)
	},

	async 'restart ignores a still-visible dying server and boots its own daemon'() {
		oscSenders.length = 0
		const main = new Main()
		// The old daemon is mid-death (SIGTERM grace): the scanner still sees it the whole time.
		const dying = {
			sendToServerPort: 37000,
			listenFromServerPort: 37001,
			oscCuesPort: 37002,
			token: 7,
			daemonPort: 37003,
		}
		main.spiderServerScanner = () => dying
		// The probe runs for real otherwise (a 1s UDP deadline per attach); the stand-in answers
		// nothing, which is exactly what a dying generation does.
		main.spiderProber = async () => ({ answered: false, probePort: 0 })
		const started = main.startServer()
		// The attach probe is async by design (the liveness gate): let it refuse before the
		// managed boot's stdout is fed.
		await new Promise((resolve) => setImmediate(resolve))
		spawnedServer.stdout.emit('data', Buffer.from('38880 38877 38876 38878 4560 1\n'))
		await started

		const restarting = main.restartServer()
		await new Promise((resolve) => setTimeout(resolve, GRACEFUL_DEADLINE_MS))
		spawnedServer.stdout.emit('data', Buffer.from('39990 39997 39996 39998 4560 2\n'))
		await restarting

		assert.ok(
			oscSenders.some((sender) => sender.port === 39996),
			'the restart boots a fresh managed daemon instead of adopting the dying one',
		)
		assert.strictEqual(
			oscSenders.filter((sender) => sender.port === 37000).length,
			0,
			'the dying generation is never adopted - the probe heard no /version',
		)
	},

	async 'sends OSC to the new daemon after a restart, not the dead generation'() {
		oscSenders.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		const started = main.startServer()
		spawnedServer.stdout.emit('data', Buffer.from('38880 38877 38876 38878 4560 1\n'))
		await started

		const restarting = main.restartServer()
		await new Promise((resolve) => setTimeout(resolve, GRACEFUL_DEADLINE_MS))
		spawnedServer.stdout.emit('data', Buffer.from('39990 39997 39996 39998 4560 2\n'))
		await restarting

		main.requestVersion()
		await Promise.resolve()
		const fresh = oscSenders.filter((sender) => sender.port === 39996).pop()
		assert.ok(fresh, 'the restarted daemon gets its own sender')
		assert.strictEqual(
			fresh.sent.filter((message) => message.address === '/version').length,
			1,
			'the send goes to the fresh generation',
		)
		assert.strictEqual(
			oscSenders.filter((sender) => sender.port === 38876).length,
			1,
			'the dead generation is not resent to',
		)
	},

	async 'logs the raw line, aborts the start and sends no OSC when the line is garbage'() {
		loggedLines.length = 0
		errorsShown.length = 0
		oscSenders.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		const started = main.startServer()
		spawnedServer.stdout.emit('data', Buffer.from('1 2 3 4 5 not-a-number\n'))
		await started

		assert.strictEqual(main.guiUuid, -1, 'token must stay unset')
		assert.strictEqual(oscSenders.length, 0, 'no OSC sender may be created')
		assert.ok(
			loggedLines.some((line) => line.includes('1 2 3 4 5 not-a-number')),
			'raw daemon line must be logged',
		)
		assert.strictEqual(errorsShown.length, 1, 'the abort must be surfaced')
	},

	async 'ignores daemon stdout after the boot line settled'() {
		// given a boot whose ports line resolved the start
		loggedLines.length = 0
		errorsShown.length = 0
		oscSenders.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		let arms = 0
		const arm = main.armSendQueue.bind(main)
		main.armSendQueue = (port) => {
			arms++
			arm(port)
		}
		const started = main.startServer()
		spawnedServer.stdout.emit('data', Buffer.from('38880 38877 38876 38878 4560 1411627710\n'))
		await started
		const bootedDaemonPort = main.daemonPort
		const bootedUuid = main.guiUuid

		// when later stdout chunks carry garbage and another numeric line
		spawnedServer.stdout.emit('data', Buffer.from('not a numeric token\n'))
		spawnedServer.stdout.emit('data', Buffer.from('49990 49997 49996 49998 4560 -42\n'))

		// then the boot values stay, the queue arms once and no false abort is logged
		assert.strictEqual(main.daemonPort, bootedDaemonPort, 'daemon port must stay on the boot value')
		assert.strictEqual(main.guiUuid, bootedUuid, 'token must stay on the boot value')
		assert.strictEqual(arms, 1, 'the send queue must be armed exactly once')
		assert.ok(
			!loggedLines.some((line) => line.includes('aborting server start')),
			'later garbage must not log a false abort',
		)
	},

	async 'buffers a daemon line split across stdout chunks'() {
		// given a boot whose ports line arrives in two chunks
		loggedLines.length = 0
		errorsShown.length = 0
		oscSenders.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		let arms = 0
		const arm = main.armSendQueue.bind(main)
		main.armSendQueue = (port) => {
			arms++
			arm(port)
		}

		// when the chunks arrive with the token split across them
		const started = main.startServer()
		spawnedServer.stdout.emit('data', Buffer.from('38880 38877 38876 38878 4560 14116277'))
		spawnedServer.stdout.emit('data', Buffer.from('10\n'))
		await started

		// then the joined line supplies the whole token and arms the queue once
		assert.strictEqual(main.daemonPort, 38880)
		assert.strictEqual(main.guiUuid, 1411627710, 'the split token must be reassembled')
		assert.strictEqual(arms, 1, 'the queue arms once for the joined line')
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
			console.log(`  ${error.message}`)
		}
	}
	console.log(
		failures === 0
			? 'all daemon start guard tests passed'
			: `${failures} of ${names.length} tests failed`,
	)
	process.exit(failures === 0 ? 0 : 1)
}

void run()
