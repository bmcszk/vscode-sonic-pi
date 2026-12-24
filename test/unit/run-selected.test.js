#!/usr/bin/env node
// Run selected with an empty selection: the whole file runs once, never twice.
// Drives the real runselected command handler through the extension module's command-handler
// registry, with the real Main wired to a fake OSC socket so the wire shows the runs and stops.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')
const { fakeOscFor } = require('./helpers/fake-osc.js')

const oscInstances = []

const FakeOsc = fakeOscFor(oscInstances)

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
	main.portsInitializedResolver(oscInstances[oscInstances.length - 1])
	flashPaintCount = 0
}

const ONE_BLOCK = ['live_loop :a do', '  play 60', '  sleep 1', 'end'].join('\n')

function editorWithText(text, selection, selected) {
	return {
		document: {
			languageId: 'sonic-pi',
			uri: { scheme: 'file', toString: () => 'file:///tmp/run-selected.rb' },
			getText: (...args) => (args.length > 0 ? selected : text),
			positionAt: (offset) => {
				const before = text.slice(0, offset).split('\n')
				return { line: before.length - 1, character: before[before.length - 1].length }
			},
		},
		selection,
		setDecorations() {},
	}
}

function editorWithEmptySelection(text) {
	const at = { line: 0, character: 0 }
	return editorWithText(text, { anchor: at, active: at }, '')
}

function editorWithSelection(text, startLine, endLine) {
	const lines = text.split('\n')
	const start = { line: startLine, character: 0 }
	const end = { line: endLine, character: lines[endLine].length }
	const selection = { anchor: start, active: end, start, end }
	return editorWithText(text, selection, lines.slice(startLine, endLine + 1).join('\n'))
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
			1,
			'one session stop before the per-block runs, matching per-block-split.test.js',
		)
		assert.ok(runs[0].args[2].includes('live_loop :a'), 'first run carries block A cell key')
		assert.ok(runs[1].args[2].includes('live_loop :b'), 'second run carries block B cell key')
	},

	async 'empty selection on a single-block file runs that block'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = 'always'
		settings.safeMode = false
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']

		// when
		handler(editorWithEmptySelection(ONE_BLOCK))
		await flush()

		// then
		const runs = addresses('/run-code')
		assert.strictEqual(runs.length, 1, 'a single-block file runs once, not zero times')
		assert.strictEqual(addresses('/stop-all-jobs').length, 1, 'one session stop')
		assert.ok(runs[0].args[1].includes('live_loop :a'), 'the block code reaches the daemon')
		assert.ok(runs[0].args[2].includes('live_loop :a'), 'the run carries the block cell key')
	},

	async 'empty selection on a multi-block file stops once and prefixes safe mode on every block'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = 'always'
		settings.safeMode = true
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']

		// when
		handler(editorWithEmptySelection(TWO_BLOCKS))
		await flush()

		// then
		const runs = addresses('/run-code')
		assert.strictEqual(runs.length, 2, 'one run per playable block')
		assert.strictEqual(addresses('/stop-all-jobs').length, 1, 'one session stop before the blocks')
		for (const run of runs) {
			assert.strictEqual(
				run.args[1].split('\n')[0],
				'use_arg_checks true #__nosave__ set by Qt GUI user preferences.',
				'every block payload starts with the safe-mode prefix',
			)
		}
		settings.safeMode = false
	},

	async 'non-empty selection runs at its document-absolute offset and cell key'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = 'always'
		settings.safeMode = false
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']
		const lines = TWO_BLOCKS.split('\n')
		const blockBLine = lines.indexOf('live_loop :b do')

		// when
		handler(editorWithSelection(TWO_BLOCKS, blockBLine, lines.length - 1))
		await flush()

		// then
		const runs = addresses('/run-code')
		assert.strictEqual(runs.length, 1, 'the selection runs once')
		assert.strictEqual(addresses('/stop-all-jobs').length, 1, 'one session stop')
		const sentLines = runs[0].args[1].split('\n')
		assert.strictEqual(
			sentLines[blockBLine],
			'live_loop :b do',
			'the selection block sits at its document-absolute line',
		)
		assert.ok(
			runs[0].args[2].startsWith(`file://${blockBLine}:`),
			`the cell key names the document-absolute line ${blockBLine}, got ${runs[0].args[2]}`,
		)
		assert.ok(runs[0].args[2].includes('live_loop :b'), 'the cell key carries the selected block')
	},

	async 'non-empty selection sends its fragment once at its document-absolute offset and flashes once'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = 'always'
		settings.safeMode = false
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']
		const lines = TWO_BLOCKS.split('\n')
		const blockBLine = lines.indexOf('live_loop :b do')
		const fragment = lines.slice(blockBLine).join('\n')

		// when
		handler(editorWithSelection(TWO_BLOCKS, blockBLine, lines.length - 1))
		await flush()

		// then
		const runs = addresses('/run-code')
		assert.strictEqual(runs.length, 1, 'the selection sends exactly one /run-code')
		const sentLines = runs[0].args[1].split('\n')
		assert.deepStrictEqual(
			sentLines.slice(blockBLine),
			fragment.split('\n'),
			'the selected fragment rides at its document-absolute offset',
		)
		assert.strictEqual(flashPaintCount, 1, 'the selection flashes once')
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

	async 'empty selection answering No, never sends no run'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = undefined
		settings.safeMode = false
		warningAnswer = 'No, never'
		warnings.length = 0
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']

		// when
		handler(editorWithEmptySelection(TWO_BLOCKS))
		await flush()

		// then
		assert.strictEqual(warnings.length, 1, 'the modal was shown once')
		assert.strictEqual(addresses('/run-code').length, 0, 'No, never sends no /run-code')
	},

	async 'empty selection answering Yes, always persists the setting'() {
		// given
		settings.runFileWhenRunSelectedIsEmpty = undefined
		settings.safeMode = false
		warningAnswer = 'Yes, always'
		warnings.length = 0
		activateRunner()
		const handler = runner.getCommandHandlers()['vscode-sonic-pi.runselected']

		// when
		handler(editorWithEmptySelection(TWO_BLOCKS))
		await flush()

		// then
		assert.strictEqual(warnings.length, 1, 'the modal was shown once')
		assert.strictEqual(
			settings.runFileWhenRunSelectedIsEmpty,
			'always',
			'Yes, always persists the choice',
		)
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
