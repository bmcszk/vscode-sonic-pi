#!/usr/bin/env node
// LSP didOpen coverage: activation with a pre-opened .pi document boots the shared client
// and announces it, and a document open in a background (non-visible) tab gets didOpen too.
const assert = require('assert')

const Module = require('module')
const { EventEmitter } = require('events')

const openHandlers = []
let configOverrides = {}
let visibleTextEditors = []
let textDocuments = []

const disposable = () => ({ dispose() {} })

class FakeOsc {
	constructor() {
		this.handlers = new Map()
		this.plugin = { socket: { connect: () => {}, on: () => {} } }
	}
	open() {}
	on(address, callback) {
		this.handlers.set(address, callback)
		return this.handlers.size
	}
	send() {}
}
FakeOsc.Message = class {
	constructor(address, ...args) {
		this.address = address
		this.args = args
	}
}
FakeOsc.DatagramPlugin = class {}

class FakeUri {
	constructor(fsPath) {
		this.scheme = 'file'
		this.fsPath = fsPath
	}
	toString() {
		return 'file://' + encodeURI(this.fsPath)
	}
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
	Range: class {
		constructor(sl, sc, el, ec) {
			this.start = { line: sl, character: sc }
			this.end = { line: el, character: ec }
		}
	},
	Selection: class {},
	Position: class {},
	QuickPickItemKind: { Separator: -1, Default: 0 },
	StatusBarAlignment: { Left: 1, Right: 2 },
	DiagnosticSeverity: { Error: 0, Warning: 1, Information: 2, Hint: 3 },
	Uri: {
		file: (fsPath) => new FakeUri(fsPath),
		parse: (value) => value,
		joinPath: (...parts) => ({ fsPath: parts.join('/') }),
	},
	window: {
		createOutputChannel: () => ({
			append() {},
			appendLine() {},
			show() {},
			dispose() {},
			clear() {},
		}),
		createTextEditorDecorationType: () => ({ dispose() {} }),
		createStatusBarItem: () => ({ show() {}, hide() {}, dispose() {} }),
		createTreeView: () => ({ dispose() {}, title: '' }),
		showErrorMessage: async () => undefined,
		showWarningMessage: async () => undefined,
		showInformationMessage: async () => undefined,
		showInputBox: async () => undefined,
		showQuickPick: async () => undefined,
		showTextDocument: async (document) => ({ document }),
		onDidChangeVisibleTextEditors: () => disposable(),
		visibleTextEditors: [],
		tabGroups: { onDidChangeTabs: () => disposable(), all: [] },
		activeTextEditor: undefined,
	},
	workspace: {
		getConfiguration: () => ({
			get: (key, fallback) => (key in configOverrides ? configOverrides[key] : fallback),
		}),
		onDidChangeConfiguration: () => disposable(),
		onDidChangeTextDocument: () => disposable(),
		onDidOpenTextDocument: (cb) => {
			openHandlers.push(cb)
			return disposable()
		},
		onDidSaveTextDocument: () => disposable(),
		onDidCloseTextDocument: () => disposable(),
		workspaceFolders: [],
		textDocuments: [],
		registerTextDocumentContentProvider: () => disposable(),
		registerNotebookSerializer: () => disposable(),
		openTextDocument: async (uri) => ({ uri, languageId: 'sonic-pi', getText: () => '' }),
		notebookDocuments: [],
		onDidOpenNotebookDocument: () => disposable(),
	},
	languages: {
		registerCompletionItemProvider: () => disposable(),
		registerHoverProvider: () => disposable(),
		registerDefinitionProvider: () => disposable(),
		registerCodeLensProvider: () => disposable(),
		createDiagnosticCollection: () => ({
			set() {},
			delete() {},
			clear() {},
			dispose() {},
		}),
	},
	commands: {
		registerCommand: () => disposable(),
		registerTextEditorCommand: () => disposable(),
		executeCommand: async () => {},
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === 'osc-js') return FakeOsc
	return load.apply(this, arguments)
}

const fs = require('fs')
const os = require('os')
const path = require('path')

const runner = require('../../out/source-runner/extension.js')
const { resetSharedLspClientForTesting } = require('../../out/lsp/shared-client.js')

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lsp-didopen-bg-test-'))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const waitFor = async (predicate, label) => {
	for (let i = 0; i < 100; i++) {
		if (predicate()) return
		await sleep(25)
	}
	assert.fail('timeout waiting for ' + label)
}

const makeServerScript = (opts = {}) => {
	const dir = fs.mkdtempSync(path.join(tmpRoot, 'server-'))
	const markerDir = fs.mkdtempSync(path.join(tmpRoot, 'markers-'))
	const script = path.join(dir, 'fake-ruby-lsp-didopen.js')
	fs.writeFileSync(
		script,
		[
			'#!/usr/bin/env node',
			`const MARKER_DIR = ${JSON.stringify(markerDir)}`,
			`const CRASH_AFTER_DIDOPEN = ${opts.crashAfterDidOpen ? 'true' : 'false'}`,
			'const FS = require("fs")',
			'const IS_RESPAWN = FS.existsSync(`${MARKER_DIR}/spawned.flag`)',
			'if (!IS_RESPAWN) FS.writeFileSync(`${MARKER_DIR}/spawned.flag`, "1")',
			'const marker = (name, data) => {',
			'  const tmp = `${MARKER_DIR}/${name}.tmp`',
			'  FS.writeFileSync(tmp, JSON.stringify(data))',
			'  FS.renameSync(tmp, `${MARKER_DIR}/${name}.json`)',
			'}',
			'let buffer = Buffer.alloc(0)',
			'const send = (msg) => {',
			'  const body = JSON.stringify(msg)',
			'  process.stdout.write(`Content-Length: ${Buffer.byteLength(body)}\\r\\n\\r\\n${body}`)',
			'}',
			'process.stdin.on("data", (chunk) => {',
			'  buffer = Buffer.concat([buffer, chunk])',
			'  for (;;) {',
			'    const sep = buffer.indexOf("\\r\\n\\r\\n")',
			'    if (sep < 0) break',
			'    const header = buffer.slice(0, sep).toString()',
			'    const match = header.match(/Content-Length: (\\d+)/i)',
			'    if (!match) { buffer = buffer.slice(sep + 4); continue }',
			'    const length = parseInt(match[1], 10)',
			'    const bodyStart = sep + 4',
			'    if (buffer.length < bodyStart + length) break',
			'    const body = buffer.slice(bodyStart, bodyStart + length).toString()',
			'    buffer = buffer.slice(bodyStart + length)',
			'    const msg = JSON.parse(body)',
			'    if (msg.method === "initialize") send({ id: msg.id, result: { capabilities: {} } })',
			'    else if (msg.method === "textDocument/diagnostic") send({ id: msg.id, result: { kind: "full", items: [] } })',
			'    if (msg.method === "textDocument/didOpen") {',
			'      FS.appendFileSync(`${MARKER_DIR}/didOpen-pids.log`, process.pid + "\\n")',
			'      if (CRASH_AFTER_DIDOPEN && !IS_RESPAWN) setTimeout(() => process.exit(1), 20)',
			'    }',
			'    if (msg.method) marker(msg.method.replace(/\\//g, "_"), msg.params)',
			'  }',
			'})',
		].join('\n'),
	)
	fs.chmodSync(script, 0o755)
	return { script, markerDir }
}

const readMarker = (markerDir, name) => {
	const file = path.join(markerDir, name + '.json')
	if (!fs.existsSync(file)) return undefined
	return JSON.parse(fs.readFileSync(file, 'utf8'))
}

const readDidOpenPids = (markerDir) => {
	const file = path.join(markerDir, 'didOpen-pids.log')
	if (!fs.existsSync(file)) return []
	return fs
		.readFileSync(file, 'utf8')
		.split('\n')
		.filter(Boolean)
		.map((line) => parseInt(line, 10))
}

const makeDocument = (file, text) => ({
	uri: new FakeUri(file),
	languageId: 'sonic-pi',
	version: 1,
	getText: () => text,
})

const activateRunnerWithServer = (opts = {}) => {
	const { script, markerDir } = makeServerScript(opts)
	const workspace = fs.mkdtempSync(path.join(tmpRoot, 'ws-'))
	configOverrides = { rubyLspPath: script, 'rubyLsp.enabled': true }
	vscodeStub.workspace.workspaceFolders = [{ uri: { fsPath: workspace } }]
	const context = { subscriptions: [], extensionUri: { fsPath: '/tmp' } }
	runner.activate(context)
	return { markerDir, context, workspace }
}

const disposeSubscriptions = async (context) => {
	for (const subscription of context.subscriptions.splice(0).reverse()) {
		if (typeof subscription.dispose === 'function') subscription.dispose()
	}
	await sleep(50)
}

const resetState = () => {
	resetSharedLspClientForTesting()
	openHandlers.length = 0
	configOverrides = {}
	visibleTextEditors = []
	textDocuments = []
	vscodeStub.window.visibleTextEditors = visibleTextEditors
	vscodeStub.workspace.textDocuments = textDocuments
	vscodeStub.workspace.workspaceFolders = []
}

const tests = {
	async 'activating with a pre-opened document triggers didOpen'() {
		// given: a .pi document already open when the extension activates (onLanguage activation
		// means the open event has already passed), shown in the visible editor
		const document = makeDocument('/tmp/preopened.pi', 'sample :bd_haus\n')
		textDocuments.push(document)
		visibleTextEditors.push({ document, setDecorations: () => {} })
		vscodeStub.workspace.textDocuments = textDocuments
		vscodeStub.window.visibleTextEditors = visibleTextEditors

		// when: the runner activates
		const { markerDir, context } = activateRunnerWithServer()
		await waitFor(() => readMarker(markerDir, 'textDocument_didOpen'), 'didOpen for pre-opened doc')

		// then: the server received didOpen for the document that was already open
		const opened = readMarker(markerDir, 'textDocument_didOpen')
		assert.strictEqual(opened.textDocument.text, 'sample :bd_haus\n')
		await disposeSubscriptions(context)
	},

	async 'a respawned server receives didOpen for the open document again'() {
		// given: an open .pi document and a server that crashes after its first didOpen
		const { markerDir, context, workspace } = activateRunnerWithServer({
			crashAfterDidOpen: true,
		})
		const document = makeDocument(path.join(workspace, 'respawn.pi'), 'play 60\n')
		textDocuments.push(document)
		openHandlers[0](document)
		await waitFor(() => readDidOpenPids(markerDir).length >= 1, 'first didOpen')

		// when: the server crashes and a fresh process completes the handshake
		await waitFor(() => readDidOpenPids(markerDir).length >= 2, 'didOpen replayed after respawn')

		// then: each server process received its own didOpen for the open document
		const pids = readDidOpenPids(markerDir)
		assert.strictEqual(pids.length, 2, 'one didOpen per server generation')
		assert.notStrictEqual(pids[0], pids[1], 'the respawned process is a new pid')
		await disposeSubscriptions(context)
	},

	async 'a background (non-visible) document gets didOpen'() {
		// given: an activated runner with no open .pi documents and no visible editors
		const { markerDir, context, workspace } = activateRunnerWithServer()
		const document = makeDocument(path.join(workspace, 'background.pi'), 'live_loop :bg do\nend\n')

		// when: the background document opens without an editor becoming visible
		textDocuments.push(document)
		openHandlers[0](document)
		await waitFor(
			() => readMarker(markerDir, 'textDocument_didOpen'),
			'didOpen for background doc',
		)

		// then: the server received didOpen for the non-visible document
		const opened = readMarker(markerDir, 'textDocument_didOpen')
		assert.strictEqual(opened.textDocument.text, 'live_loop :bg do\nend\n')
		await disposeSubscriptions(context)
	},
}

const runAll = async () => {
	let failures = 0
	for (const [name, test] of Object.entries(tests)) {
		resetState()
		try {
			await test()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.stack || error.message}`)
		}
	}
	console.log(failures === 0 ? 'lsp-didopen-background unit tests passed' : `${failures} test(s) failed`)
	return failures === 0 ? 0 : 1
}

runAll().then((code) => process.exit(code))
