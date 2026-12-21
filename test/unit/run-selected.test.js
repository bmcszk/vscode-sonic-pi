#!/usr/bin/env node
// Run selected with an empty selection: the whole file runs once, never twice.
// Drives the real runselected command handler through the extension module's command-handler
// registry, with the real Main wired to a fake OSC socket so the wire shows the runs and stops.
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

const settings = {
	launchSonicPiServerAutomatically: 'never',
	runReplacesSession: true,
	runFileWhenRunSelectedIsEmpty: 'always',
	flashBackgroundColor: '#ffffff',
	flashTextColor: '#000000',
	safeMode: false,
	logClearOnRun: false,
}
let flashPaintCount = 0
let warningAnswer
const warnings = []

const expandedConfig = () => ({
	...settings,
	get: (key, fallback) => (key in settings ? settings[key] : fallback),
	update: (key, value) => {
		settings[key] = value
		return Promise.resolve()
	},
})

const disposable = () => ({ dispose() {} })

const vscodeStub = {
	EventEmitter: class extends EventEmitter {
		fire(value) {
			this.emit('event', value)
		}
		event() {
			return { dispose() {} }
		}
	},
	StatusBarAlignment: { Left: 1, Right: 2 },
	Range: class {},
	Selection: class {},
	TextEditorRevealType: { InCenterIfOutsideViewport: 0 },
	commands: {
		registerCommand: () => disposable(),
		registerTextEditorCommand: () => disposable(),
		executeCommand: async () => {},
	},
	languages: {
		registerCodeLensProvider: () => disposable(),
		registerCompletionItemProvider: () => disposable(),
		registerHoverProvider: () => disposable(),
		registerDefinitionProvider: () => disposable(),
		createDiagnosticCollection: () => ({
			set() {},
			delete() {},
			clear() {},
			dispose() {},
		}),
	},
	notebooks: {
		registerNotebookSerializer: () => disposable(),
		registerNotebookCellStatusBarItemProvider: () => disposable(),
		createNotebookController: () => ({
			dispose() {},
			onDidChangeActiveNotebookEditor: () => disposable(),
			updateNotebookAffinity: () => {},
			createNotebookCellExecution: () => ({}),
		}),
	},
	env: { openExternal: async () => true },
	window: {
		createOutputChannel: () => ({ append() {}, appendLine() {}, show() {}, dispose() {} }),
		createStatusBarItem: () => ({ show() {}, hide() {}, dispose() {} }),
		createTreeView: () => ({ title: '', dispose() {} }),
		createTextEditorDecorationType: () => {
			flashPaintCount++
			return { dispose() {} }
		},
		showErrorMessage: async () => undefined,
		showInformationMessage: async () => undefined,
		showWarningMessage: async (text) => {
			warnings.push(text)
			return warningAnswer
		},
		showSaveDialog: async () => undefined,
		activeTextEditor: undefined,
		visibleTextEditors: [],
		onDidChangeVisibleTextEditors: () => disposable(),
		tabGroups: { onDidChangeTabs: () => disposable(), all: [] },
		showTextDocument: async () => ({}),
	},
	workspace: {
		getConfiguration: () => expandedConfig(),
		onDidChangeConfiguration: () => disposable(),
		onDidChangeTextDocument: () => disposable(),
		onDidOpenTextDocument: () => disposable(),
		onDidSaveTextDocument: () => disposable(),
		onDidCloseTextDocument: () => disposable(),
		workspaceFolders: [],
		textDocuments: [],
		registerTextDocumentContentProvider: () => disposable(),
		registerNotebookSerializer: () => disposable(),
		visibleTextEditors: [],
		notebookDocuments: [],
		textDocuments: [],
		onDidOpenNotebookDocument: () => disposable(),
	},
}

let capturedMain
const realLoad = Module._load
Module._load = function (request, parent, isMain) {
	if (request === 'vscode') return vscodeStub
	if (request === 'osc-js') return FakeOsc
	const exported = realLoad.apply(this, arguments)
	if (
		request === './main' &&
		parent &&
		/source-runner[\\/]extension\.js$/.test(parent.filename)
	) {
		return {
			Main: class extends exported.Main {
				constructor() {
					super()
					capturedMain = this
				}
			},
		}
	}
	return exported
}

const runner = require('../../out/source-runner/extension.js')

const flush = () => new Promise((resolve) => setTimeout(resolve, 10))

const TWO_BLOCKS = [
	'live_loop :a do',
	'  play 60',
	'  sleep 1',
	'end',
	'',
	'live_loop :b do',
	'  play 62',
	'  sleep 1',
	'end',
].join('\n')

function activateRunner() {
	oscInstances.length = 0
	capturedMain = undefined
	runner.activate({ subscriptions: [], extensionUri: { fsPath: '/tmp' } })
	const main = capturedMain
	main.serverStarted = true
	main.guiUuid = 'test-uuid'
	main.setupOscReceiver()
	main.portsInitalizedResolver(oscInstances[oscInstances.length - 1])
	flashPaintCount = 0
}

function editorWithEmptySelection(text) {
	return {
		document: {
			languageId: 'sonic-pi',
			uri: { scheme: 'file', toString: () => 'file:///tmp/run-selected.rb' },
			getText: (...args) => (args.length > 0 ? '' : text),
			positionAt: (offset) => {
				const before = text.slice(0, offset).split('\n')
				return { line: before.length - 1, character: before[before.length - 1].length }
			},
		},
		selection: {
			anchor: { line: 0, character: 0 },
			active: { line: 0, character: 0 },
		},
		setDecorations() {},
	}
}

const wire = () => oscInstances[oscInstances.length - 1].sent
const addresses = (address) => wire().filter((message) => message.address === address)

const tests = {
	async 'empty selection with setting always runs the two-block file once, not twice'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = 'always'
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']

		// when
		handler(editorWithEmptySelection(TWO_BLOCKS))
		await flush()

		// then
		const runs = addresses('/run-code')
		assert.strictEqual(
			runs.length,
			2,
			`expected exactly one per-block run per block (2 /run-code), got ${runs.length}`,
		)
		assert.strictEqual(
			addresses('/stop-all-jobs').length,
			2,
			'no /stop-all-jobs storm: one per block from the single generation, not two',
		)
		assert.ok(runs[0].args[2].includes('live_loop :a'), 'first run carries block A cell key')
		assert.ok(runs[1].args[2].includes('live_loop :b'), 'second run carries block B cell key')
	},

	async 'empty selection answering Yes, once runs the file once and flashes once'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = undefined
		warningAnswer = 'Yes, once'
		warnings.length = 0
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']

		// when
		handler(editorWithEmptySelection(TWO_BLOCKS))
		await flush()

		// then
		const runs = addresses('/run-code')
		assert.strictEqual(runs.length, 2, 'Yes, once runs the two blocks exactly once')
		assert.strictEqual(flashPaintCount, 1, 'Yes, once flashes the whole file once')
		assert.strictEqual(warnings.length, 1, 'the modal was shown once')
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
			? 'run-selected.test.js: all assertions passed'
			: `${failures} run-selected test(s) failed`,
	)
	process.exit(failures === 0 ? 0 : 1)
}

void runAll()
