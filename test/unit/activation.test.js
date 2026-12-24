#!/usr/bin/env node
// Activation smoke gate: loads the REAL built extension (full module graph incl. builtins,
// completions, notebook) under a vscode stub and runs activate(). Exit 0 = activation
// completed and the core commands registered. Catches module-load regressions (e.g. JSON
// import-shape changes) that compile fine but die at extension activation.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

const registeredCommands = []
const handlers = {}
const subscriptions = []
const infoMessages = []
let outputChannelShows = 0

const vscodeStub = {
	EventEmitter: class {
		constructor() {
			this.listeners = []
			this.event = (listener) => {
				this.listeners.push(listener)
				return {
					dispose: () => {
						const index = this.listeners.indexOf(listener)
						if (index >= 0) this.listeners.splice(index, 1)
					},
				}
			}
		}
		fire(value) {
			for (const listener of [...this.listeners]) listener(value)
		}
		dispose() {
			this.listeners.length = 0
		}
	},
	Range: class {},
	Selection: class {},
	StatusBarAlignment: { Left: 1, Right: 2 },
	TextEditorRevealType: { InCenterIfOutsideViewport: 0 },
	Uri: { joinPath: (...parts) => ({ fsPath: parts.join('/') }) },
	workspace: {
		registerTextDocumentContentProvider: () => ({ dispose() {} }),
	},
	window: {
		createOutputChannel: () => ({
			append() {},
			appendLine() {},
			show() {
				outputChannelShows++
			},
			dispose() {},
		}),
		createTextEditorDecorationType: () => ({}),
		createStatusBarItem: () => ({ show() {}, hide() {}, dispose() {} }),
		createTreeView: (viewId, options) => ({ dispose() {} }),
		showErrorMessage: async () => undefined,
		showInformationMessage: async (message) => {
			infoMessages.push(message)
			return undefined
		},
		onDidChangeVisibleTextEditors: () => ({ dispose() {} }),
		tabGroups: { onDidChangeTabs: () => ({ dispose() {} }), all: [] },
		showTextDocument: async () => ({}),
		activeTextEditor: undefined,
	},
	workspace: {
		getConfiguration: () => ({ get: (_key, fallback) => fallback }),
		onDidChangeConfiguration: () => ({ dispose() {} }),
		onDidChangeTextDocument: () => ({ dispose() {} }),
		onDidCloseTextDocument: () => ({ dispose() {} }),
		onDidOpenTextDocument: () => ({ dispose() {} }),
		onDidSaveTextDocument: () => ({ dispose() {} }),
		workspaceFolders: [],
		textDocuments: [],
		registerTextDocumentContentProvider: () => ({ dispose() {} }),
		registerNotebookSerializer: (..._a) => ({ dispose() {} }),
		// A controller asks for the notebooks of its type as they open, so the kernel is picked
		// for a book without the user choosing one.
		notebookDocuments: [],
		onDidOpenNotebookDocument: () => ({ dispose() {} }),
	},
	commands: {
		registerCommand: (id, _fn) => {
			registeredCommands.push(id)
			handlers[id] = _fn
			return { dispose() {} }
		},
		registerTextEditorCommand: (id, _fn) => {
			registeredCommands.push(id)
			return { dispose() {} }
		},
		executeCommand: async () => {},
	},
	languages: {
		registerCodeLensProvider: () => ({ dispose() {} }),
		registerCompletionItemProvider: () => ({ dispose() {} }),
		registerHoverProvider: () => ({ dispose() {} }),
		registerDefinitionProvider: () => ({ dispose() {} }),
		// Ruby LSP diagnostics controller creates one named collection at activate time.
		createDiagnosticCollection: () => ({
			set() {},
			delete() {},
			clear() {},
			dispose() {},
		}),
	},
	notebooks: {
		registerNotebookSerializer: () => ({ dispose() {} }),
		registerNotebookCellStatusBarItemProvider: () => ({ dispose() {} }),
		createNotebookController: (_id, _label, _kind, _handler) => ({
			dispose() {},
			onDidChangeActiveNotebookEditor: () => ({ dispose() {} }),
			updateNotebookAffinity: () => {},
			createNotebookCellExecution: () => ({}),
		}),
	},
	env: { openExternal: async () => true },
}

const load = Module._load
Module._load = function (request, parent, isMain) {
	if (request === 'vscode') return vscodeStub
	return load.apply(this, arguments)
}

const tests = {
	'every contributed command activates the extension on invocation'() {
		const manifest = require('../../package.json')
		const commands = manifest.contributes.commands.map((entry) => entry.command)
		const activationCommands = manifest.activationEvents
			.filter((event) => event.startsWith('onCommand:'))
			.map((event) => event.replace('onCommand:', ''))
		const missing = commands.filter((command) => !activationCommands.includes(command))
		assert.deepStrictEqual(missing, [], 'every contributed command must appear in activationEvents')
	},

	async 'extension activates without throwing and registers core commands'() {
		const extension = require('../../out/extension.js')
		outputChannelShows = 0
		await extension.activate({
			subscriptions,
			extensionUri: { fsPath: '/tmp' },
			asAbsolutePath: (rel) => '/tmp/' + rel,
		})
		assert.strictEqual(
			outputChannelShows,
			0,
			'activation must not pop the Output pane before a server exists',
		)
		for (const id of [
			'vscode-sonic-pi.run',
			'vscode-sonic-pi.stop',
			'vscode-sonic-pi.startserver',
			'vscode-sonic-pi.restartserver',
			'vscode-sonic-pi.runWithText',
		]) {
			assert.ok(
				registeredCommands.includes(id),
				`command ${id} should be registered at activation (got: ${registeredCommands.join(', ')})`,
			)
		}
		assert.ok(subscriptions.length > 0, 'activate should push disposables')
	},

	async 'setLinkBpm with no server is a silent no-op (no input box)'() {
		const extension = require('../../out/extension.js')
		let inputBoxes = 0
		const originalInputBox = vscodeStub.window.showInputBox
		vscodeStub.window.showInputBox = async () => {
			inputBoxes++
			return undefined
		}
		const handler = handlers['vscode-sonic-pi.setLinkBpm']
		assert.ok(handler, 'setLinkBpm command should be registered')
		await handler()
		assert.strictEqual(inputBoxes, 0, 'cold window must not open a modal')
		vscodeStub.window.showInputBox = originalInputBox
	},

	async 'cue-port commands exist and cold dispatch is a silent no-op'() {
		for (const id of [
			'vscode-sonic-pi.cues._portStop',
			'vscode-sonic-pi.cues._portStart',
			'vscode-sonic-pi.cues._portExternal',
			'vscode-sonic-pi.cues._portInternal',
		]) {
			assert.ok(handlers[id], `${id} should be registered`)
			// No server in this stub: the handler must return without reaching the runner
			// (which activate() never pointed at a live Main in this activation).
			await handlers[id]()
		}
	},

	async 'setLinkBpm prompt prefills the tempo on screen and stays empty when none reported'() {
		// given a running server and the command handler
		const runner = require('../../out/source-runner/extension.js')
		const main = runner.getMainForTest()
		const handler = handlers['vscode-sonic-pi.setLinkBpm']
		assert.ok(handler, 'setLinkBpm command should be registered')
		main.serverStarted = true
		let inputValue
		const originalInputBox = vscodeStub.window.showInputBox
		vscodeStub.window.showInputBox = async (options) => {
			inputValue = options.value
			return undefined
		}
		try {
			// when the session reported no tempo / then the prompt is genuinely empty
			await handler()
			assert.strictEqual(inputValue, '', 'no reported tempo leaves the prompt empty')
			// when Link reported a tempo / then the prompt opens at it
			main.onLinkBpm.fire(124)
			await handler()
			assert.strictEqual(inputValue, '124', 'the tempo on screen prefills the prompt')
		} finally {
			vscodeStub.window.showInputBox = originalInputBox
			main.serverStarted = false
			main.onServerState.fire('stopped')
		}
	},

	async 'setLinkBpm with a live numeric session tempo explains the gate without prompting or sending'() {
		// given a running server whose last run reported a numeric use_bpm tempo
		const runner = require('../../out/source-runner/extension.js')
		const main = runner.getMainForTest()
		const sent = []
		main.portsInitializedResolver({ send: (message) => sent.push(message), dispose() {} })
		main.serverStarted = true
		main.onSessionBpm.fire(120)
		let inputBoxes = 0
		const originalInputBox = vscodeStub.window.showInputBox
		vscodeStub.window.showInputBox = async () => {
			inputBoxes++
			return '124'
		}
		infoMessages.length = 0
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.setLinkBpm']
		assert.ok(handler, 'setLinkBpm command should be registered')

		try {
			// when the user dispatches the statusbar item's command
			await handler()
			await new Promise((resolve) => setImmediate(resolve))
		} finally {
			vscodeStub.window.showInputBox = originalInputBox
			main.onAllRunsCompleted.fire()
			main.serverStarted = false
		}

		// then the user sees why the click does nothing, no prompt opens, and nothing is sent
		assert.strictEqual(inputBoxes, 0, 'the gate must not open the bpm input box')
		assert.strictEqual(infoMessages.length, 1, 'the gate shows one explanation message')
		assert.match(infoMessages[0], /use_bpm 120/, 'the message names the live session tempo')
		assert.match(infoMessages[0], /Link mode/, 'the message says Link tempo needs Link-mode code')
		assert.deepStrictEqual(sent, [], 'the gate sends no /run-code')
	},

	async 'checkInstall sets the context key from the runner install probe and only claims all good when installed'() {
		const runner = require('../../out/source-runner/extension.js')
		const main = runner.getMainForTest()
		const handler = handlers['vscode-sonic-pi.checkInstall']
		assert.ok(handler, 'checkInstall command should be registered')
		const contexts = []
		const errors = []
		const originalExecuteCommand = vscodeStub.commands.executeCommand
		const originalShowErrorMessage = vscodeStub.window.showErrorMessage
		const originalLauncher = main.daemonLauncherPath
		vscodeStub.commands.executeCommand = async (command, ...args) => {
			if (command === 'setContext') contexts.push(args)
		}
		vscodeStub.window.showErrorMessage = async (message) => {
			errors.push(message)
			return undefined
		}
		try {
			// given the runner root check reports a missing install
			main.daemonLauncherPath = '/nonexistent-sonic-pi-root/daemon.rb'
			infoMessages.length = 0
			await handler()

			// then the context key is false, no All Good is claimed, and the user is told why
			assert.deepStrictEqual(
				contexts.at(-1),
				['sonicPiInstalled', false],
				'the context key must follow the probe result',
			)
			assert.ok(
				!infoMessages.includes('All Good!'),
				'a missing install must not report All Good!',
			)
			assert.ok(
				errors.some((message) => /root path/.test(message)),
				'the missing root is reported to the user',
			)

			// given the runner root check finds the install
			main.daemonLauncherPath = require.resolve('../../package.json')
			infoMessages.length = 0
			await handler()

			// then the context key flips true and the all-good message shows
			assert.deepStrictEqual(contexts.at(-1), ['sonicPiInstalled', true])
			assert.ok(infoMessages.includes('All Good!'))
		} finally {
			vscodeStub.commands.executeCommand = originalExecuteCommand
			vscodeStub.window.showErrorMessage = originalShowErrorMessage
			main.daemonLauncherPath = originalLauncher
		}
	},

	async 'runCell from a keybinding on a never-played cell surfaces the error as a message, not an unhandled rejection'() {
		const handler = handlers['vscode-sonic-pi.runCell']
		assert.ok(handler, 'runCell command should be registered')
		const errors = []
		const unhandled = []
		const onUnhandled = (reason) => unhandled.push(reason)
		process.on('unhandledRejection', onUnhandled)
		const originalShowErrorMessage = vscodeStub.window.showErrorMessage
		const originalActiveTextEditor = vscodeStub.window.activeTextEditor
		vscodeStub.window.showErrorMessage = async (message) => {
			errors.push(message)
			return undefined
		}
		vscodeStub.window.activeTextEditor = {
			document: { uri: { toString: () => 'vscode-notebook-cell:/missing' } },
		}
		try {
			// when the keybinding dispatches on a cell the controller has never played
			await handler()
			await new Promise((resolve) => setTimeout(resolve, 0))
			await new Promise((resolve) => setImmediate(resolve))

			// then the rejection surfaces as a message and no unhandled rejection escapes
			assert.ok(
				errors.some((message) => /Can not find cell/.test(message)),
				'the first-play hint is shown to the user',
			)
			assert.strictEqual(unhandled.length, 0, 'the promise must not reject unhandled')
		} finally {
			process.off('unhandledRejection', onUnhandled)
			vscodeStub.window.showErrorMessage = originalShowErrorMessage
			vscodeStub.window.activeTextEditor = originalActiveTextEditor
		}
	},

	async 'the master volume command is gone - the mixer popover owns volume now'() {
		// bean sonic-pi-kvbl: one volume surface. The command and its activation event must
		// be removed together, or the activation gate rejects a declared-but-unregistered id.
		assert.strictEqual(
			handlers['vscode-sonic-pi.masterVolume'],
			undefined,
			'the separate master volume command is not registered',
		)
		const manifest = require('../../package.json')
		assert.ok(
			!manifest.activationEvents.includes('onCommand:vscode-sonic-pi.masterVolume'),
			'and its activation event is removed with it',
		)
		assert.ok(
			manifest.activationEvents.includes('onCommand:vscode-sonic-pi.mixer'),
			'the mixer popover command still activates the extension',
		)
		assert.ok(handlers['vscode-sonic-pi.mixer'], 'and is still registered')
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
	console.log(failures === 0 ? 'activation smoke passed' : `${failures} activation test(s) failed`)
	return failures === 0 ? 0 : 1
}

runAll().then((code) => process.exit(code))
