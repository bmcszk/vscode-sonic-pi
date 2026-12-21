// A VS Code window without VS Code: the SHIPPED extension (out/extension.js) is loaded under a
// stub `vscode` module, the seam test/vsix-smoke.test.js and test/unit/activation.test.js use.
// This host answers more than activation needs, because an e2e scenario drives the user surfaces
// and reads them back: registered commands and CodeLens rows (dispatched and collected), the
// status-bar item text (what the user sees), the active editor whose document the runner docks,
// and the input boxes / QuickPicks a scenario answers as the user would.
const Module = require('module')
const path = require('path')

const REPO_ROOT = path.join(__dirname, '..', '..')
const EXTENSION_ENTRY = path.join(REPO_ROOT, 'out', 'extension.js')
const EXTENSION_ID = 'blazesoftware.sonic-pi-5-extension'

const disposable = () => ({ dispose() {} })

// vscode.EventEmitter contract: `.event` is the registration function, `.fire` publishes.
class StubEventEmitter {
	listeners = []
	get event() {
		return (listener) => {
			this.listeners.push(listener)
			return {
				dispose: () => {
					this.listeners = this.listeners.filter((candidate) => candidate !== listener)
				},
			}
		}
	}
	fire(value) {
		for (const listener of [...this.listeners]) listener(value)
	}
	dispose() {
		this.listeners = []
	}
}

class StubPosition {
	constructor(line, character) {
		this.line = line
		this.character = character
	}
}

class StubRange {
	constructor(startLine, startCharacter, endLine, endCharacter) {
		this.start = new StubPosition(startLine, startCharacter)
		this.end = new StubPosition(endLine, endCharacter)
	}
}

class StubSelection extends StubRange {
	constructor(anchor, active) {
		super(anchor.line, anchor.character, active.line, active.character)
		this.anchor = anchor
		this.active = active
	}
}

class StubCodeLens {
	constructor(range, command) {
		this.range = range
		this.command = command
	}
}

class StubStatusBarItem {
	visible = false
	text = ''
	tooltip = undefined
	constructor(priority) {
		this.priority = priority
	}
	show() {
		this.visible = true
	}
	hide() {
		this.visible = false
	}
	dispose() {
		this.visible = false
	}
}

class StubOutputChannel {
	lines = []
	constructor(name) {
		this.name = name
	}
	append(value) {
		this.lines.push(value)
	}
	appendLine(value) {
		this.lines.push(value)
	}
	clear() {
		this.lines = []
	}
	show() {}
	hide() {}
	dispose() {}
}

class StubDiagnosticCollection {
	set() {}
	delete() {}
	clear() {}
	dispose() {}
}

class StubTreeView {
	constructor(viewId) {
		this.viewId = viewId
		this.title = ''
	}
	dispose() {}
}

class StubNotebookController {
	dispose() {}
	onDidChangeActiveNotebookEditor() {
		return disposable()
	}
	updateNotebookAffinity() {}
	createNotebookCellExecution() {
		return { start() {}, replaceOutput() {}, end() {} }
	}
}

function fileUri(filePath) {
	return {
		scheme: 'file',
		fsPath: filePath,
		path: filePath,
		toString: () => 'file://' + filePath,
	}
}

// The document the runner docks and the CodeLens provider scans: only what those two read.
function textDocumentOf(filePath, text) {
	const lines = text.split('\n')
	return {
		languageId: 'sonic-pi',
		fileName: filePath,
		uri: fileUri(filePath),
		lineCount: lines.length,
		lineAt: (line) => ({ text: lines[line], range: new StubRange(line, 0, line, lines[line].length) }),
		getText: () => text,
		positionAt: (offset) => positionOf(text, offset),
	}
}

function positionOf(text, offset) {
	const before = text.slice(0, offset).split('\n')
	return new StubPosition(before.length - 1, before[before.length - 1].length)
}

// Config values are read two ways in src: `getConfiguration(section).get(key, fallback)` and
// `getConfiguration(section).key` (src/source-runner/config.ts). The proxy answers both from the
// flat `section.key` settings map the scenarios write.
function configurationReader(settings) {
	return (section) =>
		new Proxy(
			{},
			{
				get: (_target, key) => {
					if (key === 'get') {
						return (name, fallback) => {
							const value = settings[`${section}.${name}`]
							return value === undefined ? fallback : value
						}
					}
					if (key === 'update') return async () => {}
					return settings[`${section}.${key}`]
				},
			},
		)
}

function delay(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitUntil(check, description, timeoutMs = 15000, intervalMs = 25) {
	const deadline = Date.now() + timeoutMs
	let last
	while (Date.now() < deadline) {
		last = await check()
		if (last) return last
		await delay(intervalMs)
	}
	throw new Error(`timed out after ${timeoutMs}ms waiting for ${description}`)
}

function createExtensionHost({ settings, documentPath, documentText }) {
	const commands = new Map()
	const textEditorCommands = new Map()
	const codeLensProviders = []
	const statusBarItems = new Map()
	const outputChannels = new Map()
	const ui = { inputBoxAnswers: [], quickPick: undefined, messages: [] }

	const document = textDocumentOf(documentPath, documentText)
	const editor = {
		document,
		selection: new StubSelection(new StubPosition(0, 0), new StubPosition(0, 0)),
		setDecorations() {},
		edit: async () => true,
	}

	const vscode = {
		version: '1.144.0',
		EventEmitter: StubEventEmitter,
		Disposable: class {
			dispose() {}
		},
		CodeLens: StubCodeLens,
		Position: StubPosition,
		Range: StubRange,
		Selection: StubSelection,
		StatusBarAlignment: { Left: 1, Right: 2 },
		ConfigurationTarget: { Global: 1, Workspace: 2, WorkspaceFolder: 3 },
		QuickPickItemKind: { Separator: -1, Default: 0 },
		TextEditorRevealType: { InCenterIfOutsideViewport: 0 },
		NotebookCellKind: { Markup: 1, Code: 2 },
		NotebookData: class {},
		NotebookCellData: class {},
		NotebookCellExecutionSummary: class {},
		TabInputText: class {},
		Uri: {
			file: fileUri,
			parse: (value) => ({ scheme: String(value).split(':')[0], path: value, toString: () => value }),
			joinPath: (base, ...parts) => fileUri(path.join(base.fsPath ?? base.path, ...parts)),
		},
		workspace: {
			getConfiguration: configurationReader(settings),
			workspaceFolders: [{ uri: fileUri(path.dirname(documentPath)) }],
			notebookDocuments: [],
			textDocuments: [],
			visibleTextEditors: [],
			onDidChangeConfiguration: () => disposable(),
			onDidChangeTextDocument: () => disposable(),
			onDidCloseTextDocument: () => disposable(),
			onDidOpenTextDocument: () => disposable(),
			onDidSaveTextDocument: () => disposable(),
			onDidOpenNotebookDocument: () => disposable(),
			registerTextDocumentContentProvider: () => disposable(),
			registerNotebookSerializer: () => disposable(),
			openTextDocument: async (uri) => textDocumentOf(uri.fsPath ?? uri.path, documentText),
			applyEdit: async () => true,
		},
		window: {
			activeTextEditor: editor,
			visibleTextEditors: [editor],
			tabGroups: { all: [], onDidChangeTabs: () => disposable() },
			activeColorTheme: { kind: 1 },
			createOutputChannel: (name) => {
				const channel = new StubOutputChannel(name)
				outputChannels.set(name, channel)
				return channel
			},
			createStatusBarItem: (_alignment, priority) => {
				const item = new StubStatusBarItem(priority)
				statusBarItems.set(priority, item)
				return item
			},
			createTextEditorDecorationType: () => disposable(),
			createTreeView: (viewId) => new StubTreeView(viewId),
			onDidChangeVisibleTextEditors: () => disposable(),
			onDidChangeActiveTextEditor: () => disposable(),
			showErrorMessage: async (message, ...actions) => {
				ui.messages.push({ kind: 'error', message, actions })
				return undefined
			},
			showWarningMessage: async (message, ...actions) => {
				ui.messages.push({ kind: 'warning', message, actions })
				return undefined
			},
			showInformationMessage: async (message, ...actions) => {
				ui.messages.push({ kind: 'info', message, actions })
				return undefined
			},
			showInputBox: async (options) => {
				const answer = ui.inputBoxAnswers.shift()
				return typeof answer === 'function' ? answer(options) : answer
			},
			showQuickPick: async (items, options) => {
				if (!ui.quickPick) return undefined
				return ui.quickPick(items, options)
			},
			showSaveDialog: async () => undefined,
			showTextDocument: async (target) => target,
			withProgress: async (_options, task) => task({ report() {} }, { isCancellationRequested: false }),
		},
		commands: {
			registerCommand: (id, handler) => {
				commands.set(id, handler)
				return disposable()
			},
			registerTextEditorCommand: (id, handler) => {
				textEditorCommands.set(id, handler)
				return disposable()
			},
			executeCommand: async (id, ...args) => {
				const textEditorHandler = textEditorCommands.get(id)
				if (textEditorHandler) return textEditorHandler(vscode.window.activeTextEditor, ...args)
				const handler = commands.get(id)
				if (handler) return handler(...args)
				return undefined
			},
		},
		languages: {
			registerCodeLensProvider: (_selector, provider) => {
				codeLensProviders.push(provider)
				return disposable()
			},
			registerCompletionItemProvider: () => disposable(),
			registerHoverProvider: () => disposable(),
			registerDefinitionProvider: () => disposable(),
			createDiagnosticCollection: () => new StubDiagnosticCollection(),
		},
		notebooks: {
			registerNotebookSerializer: () => disposable(),
			registerNotebookCellStatusBarItemProvider: () => disposable(),
			createNotebookController: () => new StubNotebookController(),
		},
		extensions: {
			getExtension: (id) =>
				id === EXTENSION_ID
					? { id: EXTENSION_ID, activate: async () => extension.activate() }
					: undefined,
		},
		env: { openExternal: async () => true },
	}

	const originalLoad = Module._load
	Module._load = function (request, parent, isMain) {
		if (request === 'vscode') return vscode
		return originalLoad.apply(this, arguments)
	}

	const extension = require(EXTENSION_ENTRY)

	const host = {
		vscode,
		document,
		editor,
		ui,
		// The runner module of the SAME module graph the activated extension uses.
		runner: require(path.join(REPO_ROOT, 'out', 'source-runner', 'extension.js')),
		codelenses: require(path.join(REPO_ROOT, 'out', 'codelenses.js')),
		activate: () =>
			extension.activate({
				subscriptions: [],
				extensionUri: fileUri(REPO_ROOT),
				asAbsolutePath: (relative) => path.join(REPO_ROOT, relative),
			}),
		executeCommand: (id, ...args) => vscode.commands.executeCommand(id, ...args),
		codeLenses: () => codeLensProviders.flatMap((provider) => provider.provideCodeLenses(document) ?? []),
		statusBarText: (priority) => statusBarItems.get(priority)?.text,
		statusBarTooltip: (priority) => statusBarItems.get(priority)?.tooltip,
		outputLines: (name) => outputChannels.get(name)?.lines ?? [],
		waitFor: waitUntil,
	}
	return host
}

module.exports = { createExtensionHost, waitUntil, delay }
