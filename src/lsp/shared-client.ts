import * as vscode from 'vscode'
import { LspClient, resolveRubyLspPathFromConfig } from './client'

export type LspCapability =
	| 'starting'
	| 'ready'
	| 'off'
	| 'unavailable:no-binary'
	| 'unavailable:no-bundler'
	| 'degraded:respawn-exhausted'

export interface SharedLspClientOptions {
	createClient?: (onReady: () => void) => LspClient
	resolveServerPath?: () => string | null
}

const OUTPUT_CHANNEL_NAME = 'Sonic Pi'
const NO_BINARY_HINT = 'Sonic Pi: ruby-lsp not found - static language features only'
const NO_BUNDLER_HINT = 'Sonic Pi: ruby-lsp needs the bundler gem - static language features only'
const SETTINGS_ACTION = 'Settings'

let capability: LspCapability = 'starting'
let started = false
let hintShown = false
let settledClient: LspClient | undefined
let settledReadySpawn: number | undefined
let outputChannel: vscode.OutputChannel | undefined
const readyListeners: Array<(client: LspClient) => void> = []

const logTransition = (next: LspCapability): void => {
	if (next === capability) return
	capability = next
	outputChannel?.appendLine(`[lsp] capability: ${next}`)
}

export const getLspCapabilityStatus = (): LspCapability => capability

export const onLspClientReady = (listener: (client: LspClient) => void): void => {
	readyListeners.push(listener)
}

const showUnavailableHint = (message: string): void => {
	if (hintShown) return
	hintShown = true
	void vscode.window.showInformationMessage(message, SETTINGS_ACTION).then((choice) => {
		if (choice === SETTINGS_ACTION)
			void vscode.commands.executeCommand(
				'workbench.action.openSettings',
				'vscode-sonic-pi.rubyLspPath',
			)
	})
}

// Degraded with isAvailable still true means the respawn budget ran out; a false
// isAvailable is the bundler-missing exit the client classifies from stderr.
const classifyCapability = (client: LspClient): LspCapability => {
	if (client.state === 'ready') return 'ready'
	if (!client.isAvailable) return 'unavailable:no-bundler'
	if (client.state === 'degraded') return 'degraded:respawn-exhausted'
	return 'starting'
}

const settleCapability = (client: LspClient): void => {
	const next = classifyCapability(client)
	if (next === 'starting') return
	if (next === 'ready') {
		if (settledClient === client && settledReadySpawn === client.spawnCount) return
		settledClient = client
		settledReadySpawn = client.spawnCount
	} else {
		if (settledClient === client) return
		settledClient = client
	}
	logTransition(next)
	if (next === 'unavailable:no-binary') showUnavailableHint(NO_BINARY_HINT)
	else if (next === 'unavailable:no-bundler') showUnavailableHint(NO_BUNDLER_HINT)
	else if (next === 'ready') for (const listener of readyListeners) listener(client)
}

const bootSharedClient = (context: vscode.ExtensionContext, client: LspClient): void => {
	logTransition('starting')
	context.subscriptions.push({ dispose: () => void client.dispose() })
	void client.start().then(
		() => settleCapability(client),
		() => settleCapability(client),
	)
	void client.disposed.then(() => settleCapability(client))
}

// One LspClient per window: the first .pi open boots it once; both registrars consume the
// same instance through onLspClientReady and the shared boot listener lives here, so the
// per-registrar listeners from diagnostics/hover are gone.
const rubyLspEnabled = (): boolean =>
	vscode.workspace.getConfiguration('vscode-sonic-pi').get('rubyLsp.enabled') ?? true

export const ensureLspClient = (context: vscode.ExtensionContext, options: SharedLspClientOptions = {}) => {
	if (!outputChannel) outputChannel = vscode.window.createOutputChannel(OUTPUT_CHANNEL_NAME)
	const onPiDocument = (document: vscode.TextDocument): void => {
		if (started || document.languageId !== 'sonic-pi') return
		if (!rubyLspEnabled()) {
			started = true
			logTransition('off')
			return
		}
		let client: LspClient | undefined
		const signalReady = (): void => {
			if (client) settleCapability(client)
		}
		if (options.createClient) {
			client = options.createClient(signalReady)
		} else {
			const serverPath = options.resolveServerPath?.() ?? resolveRubyLspPathFromConfig()
			const workspaceFolderUri = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath
			if (serverPath && workspaceFolderUri) {
				client = new LspClient({ serverPath, workspaceFolderUri, onReady: signalReady })
			}
		}
		if (!client) {
			started = true
			logTransition('unavailable:no-binary')
			showUnavailableHint(NO_BINARY_HINT)
			return
		}
		started = true
		bootSharedClient(context, client)
	}
	context.subscriptions.push(vscode.workspace.onDidOpenTextDocument(onPiDocument))
	for (const document of vscode.workspace.textDocuments) onPiDocument(document)
}

export const resetSharedLspClientForTesting = (): void => {
	started = false
	hintShown = false
	capability = 'starting'
	settledClient = undefined
	settledReadySpawn = undefined
	readyListeners.length = 0
}
