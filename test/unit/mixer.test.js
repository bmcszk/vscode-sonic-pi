#!/usr/bin/env node
// Mixer senders + /mixer/settings push state (bean sonic-pi-v3do).
// Daemon arg orders (spider-server.rb 568-619): /mixer-drive(token, amp, silent),
// /mixer-lpf-enable(token, freq), /mixer-lpf-disable(token),
// /mixer-hpf-enable(token, freq), /mixer-hpf-disable(token).
// The daemon pushes /mixer/settings(drive, output_volume) on every change.
const assert = require('assert')

const Module = require('module')
const { EventEmitter } = require('events')
const { fakeOscFor } = require('./helpers/fake-osc.js')

const oscInstances = []

const FakeOsc = fakeOscFor(oscInstances)

const settings = {}
const openedSettings = []
let configListener
let visibleEditorsListener
let errorReply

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
		showErrorMessage: async () => errorReply,
		onDidChangeVisibleTextEditors: (listener) => {
			visibleEditorsListener = listener
			return { dispose() {} }
		},
	},
	workspace: {
		getConfiguration: () => settings,
		onDidChangeConfiguration: (listener) => {
			configListener = listener
			return { dispose() {} }
		},
	},
	commands: {
		executeCommand: async (command, ...args) => {
			openedSettings.push({ command, args })
		},
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === 'osc-js') return FakeOsc
	return load.apply(this, arguments)
}

const { Main } = require('../../out/source-runner/main.js')

const fakeOsc = () => oscInstances[oscInstances.length - 1]
const flush = () => new Promise((resolve) => setTimeout(resolve, 10))

const setup = async () => {
	oscInstances.length = 0
	const main = new Main()
	main.serverStarted = true
	main.guiUuid = 'test-uuid'
	main.setupOscReceiver()
	main.portsInitializedResolver(fakeOsc())
	await flush()
	fakeOsc().sent.length = 0
	return main
}

const sent = (address) => fakeOsc().sent.find((m) => m.address === address)

const tests = {
	async 'setDrive(1.5) emits /mixer-drive with (token, derived amount, silent=1)'() {
		const main = await setup()
		main.setDrive(1.5)
		await flush()
		const message = sent('/mixer-drive')
		assert.ok(message, 'expected a /mixer-drive message')
		assert.deepStrictEqual(
			message.args,
			['test-uuid', 0.646240625180289, 1],
			'drive sends token, gain-derived amount, silent=1',
		)
		assert.strictEqual(message.types[1], 'f', 'drive amount must be tagged as float (f), not int (i)')
	},
	async 'setDrive maps gain 2, 1.5, 4 to the daemon drive amount'() {
		const main = await setup()
		for (const [gain, amount] of [
			[2, 0.75],
			[1.5, 0.646240625180289],
			[4, 1],
		]) {
			fakeOsc().sent.length = 0
			main.setDrive(gain)
			await flush()
			const message = sent('/mixer-drive')
			assert.ok(message, 'expected a /mixer-drive message for gain ' + gain)
			assert.strictEqual(message.args[1], amount, 'derived amount exact for gain ' + gain)
			assert.strictEqual(
				message.types[1],
				'f',
				'drive amount must be tagged as float (f), not int (i) for gain ' + gain,
			)
		}
	},
	async 'setLpf(120) enables and setLpf("off") disables the LPF'() {
		const main = await setup()
		main.setLpf(120)
		await flush()
		assert.deepStrictEqual(sent('/mixer-lpf-enable').args, ['test-uuid', 120])
		main.setLpf('off')
		await flush()
		assert.deepStrictEqual(sent('/mixer-lpf-disable').args, ['test-uuid'])
	},
	async 'setHpf(80) enables and setHpf("off") disables the HPF'() {
		const main = await setup()
		main.setHpf(80)
		await flush()
		assert.deepStrictEqual(sent('/mixer-hpf-enable').args, ['test-uuid', 80])
		main.setHpf('off')
		await flush()
		assert.deepStrictEqual(sent('/mixer-hpf-disable').args, ['test-uuid'])
	},
	async 'setMasterVolume keeps the /100 convention'() {
		const main = await setup()
		main.setMasterVolume(50)
		await flush()
		assert.deepStrictEqual(
			sent('/mixer-output-volume').args,
			['test-uuid', 0.5],
			'volume percent is divided by 100',
		)
	},
	async 'a /mixer/settings push lands in the emitter with parsed floats'() {
		const main = await setup()
		const received = new Promise((resolve) => main.onMixerSettings.event(resolve))
		fakeOsc().fire('/mixer/settings', {
			address: '/mixer/settings',
			args: [1.2, 0.8],
		})
		assert.deepStrictEqual(await received, { drive: 1.2, volume: 0.8 })
	},
	async 'a vscode-sonic-pi configuration change applies the mixer settings'() {
		// given a window whose configuration watcher is registered
		const main = new Main()
		let calls = 0
		main.updateMixerSettings = () => calls++

		// when a setting in the extension's section changes
		configListener({ affectsConfiguration: (section) => section === 'vscode-sonic-pi' })

		// then the mixer settings reapply, and unrelated changes do not
		assert.strictEqual(calls, 1, 'a vscode-sonic-pi change applies the mixer settings')
		configListener({ affectsConfiguration: () => false })
		assert.strictEqual(calls, 1, 'an unrelated change leaves the mixer alone')
	},
	async 'boot applies the stored mixer settings once'() {
		// given stored invert-stereo and mono settings and a boot that arms the send queue
		settings.invertStereo = true
		settings.forceMono = true
		const main = new Main()
		main.spiderServerScanner = () => undefined
		const sent = []
		main.startRubyServer = async () => {
			main.portsInitializedResolver({ send: (message) => sent.push(message) })
		}

		// when the server boots
		await main.startServer()
		await flush()

		// then each stored mixer setting is sent exactly once
		const addresses = sent.map((message) => message.address)
		assert.strictEqual(
			addresses.filter((address) => address === '/mixer-invert-stereo').length,
			1,
		)
		assert.strictEqual(
			addresses.filter((address) => address === '/mixer-mono-mode').length,
			1,
		)
		assert.strictEqual(addresses.length, 2, 'one boot applies the stored mixer settings exactly once')
		delete settings.invertStereo
		delete settings.forceMono
	},
	async 'the custom extension hint opens the vscode-sonic-pi setting'() {
		// given launch mode custom with an empty extension so the hint offers Go to settings
		settings.launchSonicPiServerAutomatically = 'custom'
		settings.launchSonicPiServerCustomExtension = ''
		errorReply = 'Go to settings'
		openedSettings.length = 0
		new Main()

		// when an editor becomes visible
		visibleEditorsListener([{ document: { languageId: 'sonic-pi', fileName: 'song.rb' } }])
		await flush()

		// then the settings editor opens at the contributed setting
		assert.deepStrictEqual(openedSettings, [
			{
				command: 'workbench.action.openSettings',
				args: ['vscode-sonic-pi.launchSonicPiServerCustomExtension'],
			},
		])
		delete settings.launchSonicPiServerAutomatically
		delete settings.launchSonicPiServerCustomExtension
		errorReply = undefined
	},
}

;(async () => {
	let failures = 0
	for (const [name, run] of Object.entries(tests)) {
		try {
			await run()
			console.log('ok -', name)
		} catch (error) {
			failures++
			process.exitCode = 1
			console.error('FAIL -', name, '\n ', error.message)
		}
	}
	process.exit(failures ? 1 : 0)
})()
