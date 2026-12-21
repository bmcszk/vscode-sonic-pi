#!/usr/bin/env node
// Adoption liveness: the /proc scan finds a spider-server.rb cmdline, but a cmdline outlives
// the daemon it belonged to - the adopting window must hear the spider answer /version on its
// send port before it claims the route, or every later control lands on a corpse. A route that
// stays silent falls through to the managed boot. The stand-ins are real UDP processes (the
// `sendPort` is their listen port), like graceful-exit.test.js.
const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const Module = require('module')

const repoRoot = path.resolve(__dirname, '../..')
const RealOSC = require('osc-js') // captured before Module._load is overridden
const oscLibPath = require.resolve('osc-js')
const scriptsDir = fs.mkdtempSync(path.join(os.tmpdir(), 'attach-liveness-spiders-'))

const loggedLines = []
const errorsShown = []
const oscSenders = []
let spawnedSpiders = []

class FakeOscSender {
	constructor(port) {
		this.port = port
		this.sent = []
		this.errorHandlers = []
		oscSenders.push(this)
	}
	onError(callback) {
		this.errorHandlers.push(callback)
	}
	send(message) {
		this.sent.push({ address: message.address, args: message.args })
	}
	dispose() {}
}

const vscodeStub = {
	EventEmitter: class {
		constructor() {
			this.listeners = []
		}
		fire(value) {
			for (const listener of this.listeners) listener(value)
		}
		event(listener) {
			this.listeners.push(listener)
			return { dispose: () => {} }
		}
		dispose() {}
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
			clear() {},
		}),
		createTextEditorDecorationType: () => ({}),
		showErrorMessage: async (message) => {
			errorsShown.push(message)
			return undefined
		},
		onDidChangeVisibleTextEditors() {},
	},
	workspace: {
		getConfiguration: () => ({ get: () => undefined }),
		onDidChangeConfiguration() {},
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === './oscsender') return { OscSender: FakeOscSender }
	return load.apply(this, arguments)
}

const { Main } = require('../../out/source-runner/main.js')

// A stand-in spider: with ANSWER_VERSION it replies /version to the probe port carried as the
// request's last argument (spider-server.rb:922 replies to the sender's reply port). Without
// it, nothing on the port answers - the cmdline outlived the daemon that wrote it.
const makeSpiderScript = ({ answerVersion }) => {
	const file = path.join(scriptsDir, `fake-spider-${spawnedSpiders.length + 1}.js`)
	fs.writeFileSync(
		file,
		[
			'#!/usr/bin/env node',
			`const OSC = require(${JSON.stringify(oscLibPath)})`,
			'const dgram = require("dgram")',
			`const ANSWER_VERSION = ${answerVersion ? 'true' : 'false'}`,
			'const socket = dgram.createSocket("udp4")',
			'socket.on("message", (message) => {',
			'  const decoded = new OSC.Message("")',
			'  decoded.unpack(new DataView(message.buffer, message.byteOffset, message.byteLength))',
			'  if (!ANSWER_VERSION || decoded.address !== "/version") return',
			'  const reply = new OSC.Message("/version", "5.0.0", 22, "5.0", 22)',
			'  const toPort = decoded.args[decoded.args.length - 1]',
			'  socket.send(Buffer.from(reply.pack()), toPort, "127.0.0.1")',
			'})',
			'socket.bind(0, "127.0.0.1", () => process.stdout.write(`${socket.address().port}\\n`))',
		].join('\n'),
	)
	return file
}

const alive = (child) => child.exitCode === null && child.signalCode === null

// Boots a stand-in spider whose stdout carries the port it listens on; that port is the route's
// spider port, and it is answerable only while the stand-in answers /version on it.
const bootSpider = async ({ answerVersion, token }) => {
	const child = require('child_process').spawn(process.execPath, [makeSpiderScript({ answerVersion })], {
		stdio: ['ignore', 'pipe', 'ignore'],
	})
	child.stdout.setEncoding('utf8')
	const port = await new Promise((resolve) => {
		let received = ''
		child.stdout.on('data', (chunk) => {
			received += chunk
			const newline = received.indexOf('\n')
			if (newline !== -1) resolve(Number(received.slice(0, newline)))
		})
	})
	spawnedSpiders.push(child)
	return { child, port }
}

// Every window this suite created, so no keep-alive timer outlives its test: a timer still
// pinging the previous route would run inside the next test's window.
const mains = []

const killLeftovers = () => {
	for (const main of mains.splice(0)) {
		main.clearKeepAlive()
	}
	for (const child of spawnedSpiders) {
		if (alive(child)) child.kill('SIGKILL')
	}
	spawnedSpiders = []
}

const newMain = () => {
	const main = new Main()
	mains.push(main)
	main.daemonProcess = undefined
	main.portsInitialized = new Promise((r) => (main.portsInitializedResolver = r))
	return main
}

// The booter log a daemon leaves at boot: its ports line (which names the spider it started)
// and the token, the two halves the adopting window pairs.
const bootLogFor = (spiderPort, daemonPort, token) =>
	[
		'Selected ports: ',
		'{',
		`"spider-listen-to-gui" => ${spiderPort}, "spider-send-to-gui" => 45679, `,
		`"scsynth" => 4560, "scsynth-send" => 4561, "osc-cues" => 4562, "daemon" => ${daemonPort}`,
		'}',
		`\nToken: ${token}\n`,
	].join('')

const tests = {
	async 'a spider that answers /version is adopted'() {
		// given a reachable spider with a booter-log route behind it
		const main = newMain()
		const spider = await bootSpider({ answerVersion: true, token: 512345 })
		main.spiderServerScanner = () => ({
			sendToServerPort: spider.port,
			listenFromServerPort: 45678,
			oscCuesPort: 4560,
			token: 512345,
		})
		main.daemonRouteLog = () => bootLogFor(spider.port, 39999, 512345)

		// when the window connects
		await main.connectToServer()

		// then the route is adopted and reaches the wire
		assert.strictEqual(main.guiSendToServerPort, spider.port, 'runs go to the live spider')
		assert.strictEqual(main.guiUuid, 512345, 'the adopted token is the spider boot token')
		assert.strictEqual(main.daemonPort, 39999, 'the keep-alive route comes from the booter log')
		assert.ok(
			loggedLines.some((line) => line.includes(`ports ${spider.port}/45678`)),
			`the adoption is reported, got ${JSON.stringify(loggedLines.slice(-5))}`,
		)
	},

	async 'a silent route falls through to the managed boot'() {
		// given a /proc cmdline whose daemon answers nothing on the spider port
		const main = newMain()
		const spider = await bootSpider({ answerVersion: false, token: 612345 })
		main.spiderServerScanner = () => ({
			sendToServerPort: spider.port,
			listenFromServerPort: 45678,
			oscCuesPort: 4560,
			token: 612345,
		})
		main.daemonRouteLog = () => bootLogFor(spider.port, 39999, 612345)
		let boots = 0
		main.startRubyServer = async () => {
			boots++
		}

		// when the window connects
		await main.connectToServer()

		// then the corpse is named and the window boots its own daemon instead
		assert.strictEqual(boots, 1, 'the managed boot takes over from the dead route')
		assert.strictEqual(main.guiUuid, -1, 'nothing of the dead route is claimed')
		assert.notStrictEqual(main.daemonPort, 39999, 'the stale keep-alive port is not adopted')
		assert.ok(
			loggedLines.some((line) => line.includes('is not answering /version')),
			`the dead route is reported, got ${JSON.stringify(loggedLines.slice(-5))}`,
		)
	},

	async 'an explicit attach mode reports a dead route instead of booting a competing daemon'() {
		// given attach mode pointed at a route that answers nothing
		const main = newMain()
		const spider = await bootSpider({ answerVersion: false, token: 622345 })
		main.spiderServerScanner = () => ({
			sendToServerPort: spider.port,
			listenFromServerPort: 45678,
			oscCuesPort: 4560,
			token: 622345,
		})
		main.daemonRouteLog = () => bootLogFor(spider.port, 39999, 622345)
		main.config = { connectionMode: () => 'attach' }
		let boots = 0
		main.startRubyServer = async () => {
			boots++
		}

		// when the window connects
		const failure = await main.connectToServer().then(
			() => undefined,
			(error) => error.message,
		)

		// then it names the silent route and boots nothing
		assert.ok(
			/not answering \/version/.test(failure ?? ''),
			`the failure names the silent route, got ${failure}`,
		)
		assert.strictEqual(boots, 0, 'attach mode owns no daemon and must not boot one')
	},

	async 'an adopted route stops sounding the server when the keepalive finds the daemon dead'() {
		// given a window that adopted a live spider
		const main = newMain()
		const spider = await bootSpider({ answerVersion: true, token: 632345 })
		const route = {
			sendToServerPort: spider.port,
			listenFromServerPort: 45678,
			oscCuesPort: 4560,
			token: 632345,
		}
		main.spiderServerScanner = () => route
		main.daemonRouteLog = () => bootLogFor(spider.port, 39999, 632345)
		main.setupOscReceiver = () => {}
		const states = []
		main.onServerState.event((state) => states.push(state))
		await main.startServer()
		assert.strictEqual(main.guiSendToServerPort, spider.port, 'precondition: the live route is adopted')

		// when the keepalive socket reports the daemon gone, strike after strike
		const keepAliveSender = oscSenders.filter((sender) => sender.port === 39999).pop()
		assert.ok(keepAliveSender, 'the adopted keep-alive sender targets the booter-log daemon port')
		for (let strike = 0; strike < 3; strike++) {
			for (const handler of keepAliveSender.errorHandlers) handler(new Error('send ECONNREFUSED'))
		}

		// then the window reports the server stopped instead of leaving a running mixer item
		assert.deepStrictEqual(
			states,
			['running', 'stopped'],
			`the dead adoption transitions the server state, got ${JSON.stringify(states)}`,
		)
	},

	async 'a booter-log route from another boot is not the adopted generation keep-alive'() {
		// given a live spider whose ports the booter log's LAST boot does not name
		const main = newMain()
		const spider = await bootSpider({ answerVersion: true, token: 662345 })
		main.spiderServerScanner = () => ({
			sendToServerPort: spider.port,
			listenFromServerPort: 45678,
			oscCuesPort: 4560,
			token: 662345,
		})
		main.daemonRouteLog = () =>
			[
				'Selected ports: {"spider-listen-to-gui" => 40001, "daemon" => 40009}',
				'Token: 111111',
				'Selected ports: {"spider-listen-to-gui" => 40011, "daemon" => 40019}',
				'Token: 222222',
			].join('\n')
		main.setupOscReceiver = () => {}

		// when the window adopts the live spider
		await main.startServer()

		// then no keep-alive is aimed at the other boot's daemon
		assert.strictEqual(main.guiSendToServerPort, spider.port, 'the live route is still adopted')
		assert.strictEqual(main.guiUuid, 662345, 'the adopted spider token is kept')
		assert.strictEqual(main.keepAliveTimer, undefined, 'no keepalive pings a foreign boot port')
		assert.strictEqual(main.daemonPort, -1, 'the stale daemon port is never claimed')
		assert.ok(
			loggedLines.some((line) => line.includes('booter log carried no daemon port for this boot')),
			`the stale log is named, got ${JSON.stringify(loggedLines.slice(-5))}`,
		)
	},

	async 'a keepalive strike keeps the server claim while the daemon is still answering /version'() {
		// given an adopted route whose daemon dies while its spider keeps answering
		const main = newMain()
		const spider = await bootSpider({ answerVersion: true, token: 652345 })
		main.spiderServerScanner = () => ({
			sendToServerPort: spider.port,
			listenFromServerPort: 45678,
			oscCuesPort: 4560,
			token: 652345,
		})
		main.daemonRouteLog = () => bootLogFor(spider.port, 39999, 652345)
		main.setupOscReceiver = () => {}
		const states = []
		main.onServerState.event((state) => states.push(state))
		await main.startServer()

		// when the keepalive socket reports errors but the route still answers
		const keepAliveSender = oscSenders.filter((sender) => sender.port === 39999).pop()
		for (const handler of keepAliveSender.errorHandlers) handler(new Error('send ECONNREFUSED'))

		// then the window keeps claiming the live server it adopted
		assert.deepStrictEqual(
			states,
			['running'],
			`a strike on a live route changes nothing, got ${JSON.stringify(states)}`,
		)
		assert.strictEqual(main.keepAliveTimer !== undefined, true, 'the keepalive keeps running')
	},
}

async function runTests() {
	let failures = 0
	const names = Object.keys(tests)
	for (const name of names) {
		try {
			await tests[name]()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.stack || error.message}`)
		} finally {
			killLeftovers()
		}
	}
	console.log(
		failures === 0 ? 'all attach liveness tests passed' : `${failures} of ${names.length} tests failed`,
	)
	return failures === 0 ? 0 : 1
}

void runTests().then((code) => process.exit(code))
