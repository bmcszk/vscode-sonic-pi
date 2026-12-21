#!/usr/bin/env node
// Cue bench socket lifetime: one bound cue UDP socket per live server generation.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

class FakeOscSender {
	constructor() {}
	onError() {}
	send() {}
	dispose() {}
}

const vscodeStub = {
	EventEmitter: class extends EventEmitter {
		fire(value) {
			this.emit('event', value)
		}
		event(listener) {
			this.on('event', listener)
			return { dispose: () => this.off('event', listener) }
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

const ports = (oscCuesPort) => ({
	sendToServerPort: 4551,
	listenFromServerPort: 4552,
	oscCuesPort,
	token: 4242,
})

const activeUdpSockets = () =>
	process._getActiveHandles().filter((handle) => handle.constructor.name === 'Socket' && handle.type === 'udp4')

const settle = () => new Promise((resolve) => setTimeout(resolve, 30))

const tests = {
	async 'two server generations in one Main leave exactly one bound cue socket'() {
		// given a window that has taken the ports of one server generation
		const main = new Main()
		try {
			main.applySpiderPorts(ports(4560))
			await settle()
			assert.strictEqual(activeUdpSockets().length, 1, 'first generation binds its cue socket')
			// when a second server generation hands the same window its ports
			main.applySpiderPorts(ports(4561))
			await settle()
			// then only the new generation's cue socket stays bound
			assert.strictEqual(
				activeUdpSockets().length,
				1,
				'one bound cue socket per live generation, not one per generation',
			)
		} finally {
			await main.stopServer()
			await settle()
		}
	},

	async 'stopping the server closes the bound cue socket'() {
		// given a running server generation with its bound cue socket
		const main = new Main()
		main.applySpiderPorts(ports(4562))
		main.serverStarted = true
		await settle()
		assert.strictEqual(activeUdpSockets().length, 1, 'precondition: the cue socket is bound')
		// when the window stops the server
		await main.stopServer()
		await settle()
		// then no cue socket stays bound
		assert.strictEqual(activeUdpSockets().length, 0, 'server stop closes the cue socket')
	},
}

async function runAll() {
	let failures = 0
	for (const [name, test] of Object.entries(tests)) {
		try {
			await test()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.stack || error.message}`)
		}
	}
	console.log(
		failures === 0
			? 'all cue socket leak tests passed'
			: `${failures} of ${Object.entries(tests).length} tests failed`,
	)
	return failures === 0 ? 0 : 1
}

runAll().then((code) => process.exit(code))
