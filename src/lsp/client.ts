import * as fs from 'fs'
import * as path from 'path'
import { ChildProcess, spawn } from 'child_process'
import * as vscode from 'vscode'

export type LspState = 'stopped' | 'starting' | 'ready' | 'restarting' | 'degraded'

export interface LspClientOptions {
	serverPath: string
	workspaceFolderUri: string
	respawnBackoffMs?: number
	maxRespawns?: number
	killGraceMs?: number
	onSpawn?: () => void
	onReady?: () => void
}

type ResolvedLspClientOptions = LspClientOptions & {
	respawnBackoffMs: number
	maxRespawns: number
	killGraceMs: number
}

// A non-nil BUNDLE_GEMFILE skips ruby-lsp's Bundler project setup; a dummy path keeps it on the
// globally installed gems, never a project bundle.
const DUMMY_BUNDLE_GEMFILE = 'vscode-sonic-pi-dummy-Gemfile'

const executableExists = (candidate: string): boolean => {
	try {
		fs.accessSync(candidate, fs.constants.X_OK)
		return fs.statSync(candidate).isFile()
	} catch {
		return false
	}
}

export const discoverRubyLsp = (override: string | undefined, pathEntry: string): string | null => {
	if (override && executableExists(override)) return override
	if (!pathEntry) return null
	for (const dir of pathEntry.split(path.delimiter)) {
		if (!dir) continue
		const candidate = path.join(dir, 'ruby-lsp')
		if (executableExists(candidate)) return candidate
	}
	return null
}

export const resolveRubyLspPathFromConfig = (): string | null => {
	const override = vscode.workspace.getConfiguration('vscode-sonic-pi').get('rubyLspPath') as
		string | undefined
	return discoverRubyLsp(override, process.env.PATH ?? '')
}

const percentEncodeUri = (workspacePath: string): string =>
	encodeURI('file://' + workspacePath).replace(/[#?]/g, (c) => encodeURIComponent(c))

interface JsonRpcMessage {
	id?: number
	method?: string
	params?: unknown
	result?: unknown
	error?: unknown
}

interface InitializeResult {
	capabilities?: {
		diagnosticProvider?: unknown
		textDocumentSync?: unknown
	}
}

const encodeMessage = (message: JsonRpcMessage): string => {
	const body = JSON.stringify(message)
	return `Content-Length: ${Buffer.byteLength(body)}\r\n\r\n${body}`
}

const initializeParams = (workspaceUri: string) => ({
	processId: process.pid,
	workspaceFolders: [{ uri: workspaceUri, name: path.basename(workspaceUri) }],
	documentSelector: [{ language: 'sonic-pi', scheme: 'file' }],
	capabilities: {},
})

const backoffDelay = (attempt: number, baseMs: number): number => baseMs * Math.pow(2, attempt)

const isBundlerMissingError = (output: string): boolean =>
	output.includes('cannot load such file -- bundler') || output.includes('require "bundler"')

const describeError = (error: unknown): string =>
	error && typeof error === 'object' && 'message' in error
		? String((error as { message: unknown }).message)
		: String(error)

export class LspClient {
	state: LspState = 'stopped'
	serverPid: number | undefined
	spawnCount = 0
	isAvailable = true
	readonly disposed: Promise<void>

	private readonly options: ResolvedLspClientOptions
	private server: ChildProcess | undefined
	private killTimer: ReturnType<typeof setTimeout> | undefined
	private resolveDisposed: (() => void) | undefined
	private stopRequested = false

	constructor(options: LspClientOptions) {
		this.options = {
			respawnBackoffMs: 500,
			maxRespawns: 3,
			killGraceMs: 2000,
			...options,
		}
		this.disposed = new Promise((resolve) => {
			this.resolveDisposed = resolve
		})
	}

	async start(): Promise<void> {
		this.stopRequested = false
		this.state = 'starting'
		await this.spawnServer()
	}

	async dispose(): Promise<void> {
		this.stopRequested = true
		this.state = 'stopped'
		this.rejectPendingReplies()
		await this.killServer()
		this.resolveDisposed?.()
	}

	private async spawnServer(): Promise<void> {
		if (this.stopRequested) return
		this.spawnCount++
		this.lastStderr = ''
		this.stdoutBuffer = Buffer.alloc(0)
		this.options.onSpawn?.()
		let server: ChildProcess
		try {
			server = spawn(this.options.serverPath, [], {
				cwd: this.options.workspaceFolderUri,
				env: {
					...process.env,
					BUNDLE_GEMFILE: path.join(this.options.workspaceFolderUri, DUMMY_BUNDLE_GEMFILE),
				},
				stdio: ['pipe', 'pipe', 'pipe'],
			})
			this.server = server
			this.serverPid = server.pid
			server.on('close', () => this.onServerExit(server))
			server.on('error', () => this.onServerExit(server))
			server.stdout?.on('data', (chunk) => {
				if (this.server === server) this.onServerStdout(chunk)
			})
			server.stderr?.on('data', (chunk) => {
				this.lastStderr += chunk
			})
			await this.performHandshake()
		} catch {
			await this.killServer()
			if (!this.stopRequested) this.enterDegraded()
			return
		}
		if (this.stopRequested || this.server !== server) return
		this.state = 'ready'
		this.options.onReady?.()
	}

	private async performHandshake(): Promise<void> {
		const result = (await this.sendRequest(
			'initialize',
			initializeParams(percentEncodeUri(this.options.workspaceFolderUri)),
		)) as InitializeResult | undefined
		this.warnMissingCapabilities(result)
		this.sendNotification('initialized', {})
	}

	private warnMissingCapabilities(result: InitializeResult | undefined): void {
		if (!result || this.capabilityWarningLogged) return
		const capabilities = result.capabilities
		const missing: string[] = []
		if (!capabilities?.diagnosticProvider) missing.push('diagnosticProvider')
		if (capabilities?.textDocumentSync === undefined || capabilities.textDocumentSync === null) {
			missing.push('textDocumentSync')
		}
		if (missing.length === 0) return
		this.capabilityWarningLogged = true
		console.error(
			`[lsp] initialize result lacks ${missing.join(', ')}; pull diagnostics may be unavailable`,
		)
	}

	private capabilityWarningLogged = false

	request(method: string, params: unknown): Promise<unknown> {
		return this.sendRequest(method, params)
	}

	private sendRequest(method: string, params: unknown): Promise<unknown> {
		return new Promise((resolve, reject) => {
			const id = this.nextRequestId++
			const timer = setTimeout(() => {
				this.pendingReplies.delete(id)
				reject(new Error(`timeout waiting for ${method} reply`))
			}, 5000)
			this.pendingReplies.set(id, (result) => {
				clearTimeout(timer)
				resolve(result)
			})
			this.writeMessage({ id, method, params })
		})
	}

	private pendingReplies = new Map<number, (result: unknown) => void>()
	private nextRequestId = 1

	sendNotification(method: string, params: unknown): void {
		this.writeMessage({ method, params })
	}

	private writeMessage(message: JsonRpcMessage): void {
		this.server?.stdin?.write(encodeMessage(message))
	}

	private stdoutBuffer = Buffer.alloc(0)

	private onServerStdout(chunk: Buffer): void {
		this.stdoutBuffer = Buffer.concat([this.stdoutBuffer, chunk])
		for (;;) {
			const separator = this.stdoutBuffer.indexOf('\r\n\r\n')
			if (separator < 0) break
			const header = this.stdoutBuffer.slice(0, separator).toString()
			const match = header.match(/Content-Length: (\d+)/i)
			if (!match) {
				this.stdoutBuffer = this.stdoutBuffer.slice(separator + 4)
				continue
			}
			const length = parseInt(match[1], 10)
			const bodyStart = separator + 4
			if (this.stdoutBuffer.length < bodyStart + length) break
			const body = this.stdoutBuffer.slice(bodyStart, bodyStart + length).toString()
			this.stdoutBuffer = this.stdoutBuffer.slice(bodyStart + length)
			if (!body.trim()) continue
			try {
				this.dispatchMessage(JSON.parse(body) as JsonRpcMessage)
			} catch (error) {
				console.error(
					`[lsp] ignoring malformed message: ${error instanceof Error ? error.message : String(error)}`,
				)
				return
			}
		}
	}

	private dispatchMessage(message: JsonRpcMessage): void {
		if (message.id === undefined) return
		const resolve = this.pendingReplies.get(message.id)
		if (!resolve) return
		this.pendingReplies.delete(message.id)
		if (message.error !== undefined) {
			console.error(`[lsp] request ${message.id} failed: ${describeError(message.error)}`)
			resolve(undefined)
			return
		}
		resolve(message.result)
	}

	private lastStderr = ''

	private onServerExit(server: ChildProcess): void {
		if (this.server !== server) return
		this.server = undefined
		this.serverPid = undefined
		this.rejectPendingReplies()
		if (this.stopRequested || this.state === 'stopped') return
		this.classifyExit()
	}

	private classifyExit(): void {
		if (this.stopRequested || this.state === 'stopped') return
		if (isBundlerMissingError(this.lastStderr)) {
			this.isAvailable = false
			this.enterDegraded()
			return
		}
		this.respawn()
	}

	private respawn(): void {
		const respawnIndex = this.spawnCount - 1
		if (respawnIndex >= this.options.maxRespawns) {
			this.state = 'degraded'
			this.resolveDisposed?.()
			return
		}
		this.state = 'restarting'
		const delay = backoffDelay(respawnIndex, this.options.respawnBackoffMs)
		setTimeout(() => {
			this.spawnServer().catch(() => this.enterDegraded())
		}, delay)
	}

	private rejectPendingReplies(): void {
		for (const resolve of this.pendingReplies.values()) resolve(undefined)
		this.pendingReplies.clear()
	}

	private enterDegraded(): void {
		this.state = 'degraded'
		this.resolveDisposed?.()
	}

	private async killServer(): Promise<void> {
		const server = this.server
		if (!server || server.pid === undefined) return
		this.server = undefined
		this.serverPid = undefined
		await new Promise<void>((resolve) => {
			const done = () => {
				if (this.killTimer) clearTimeout(this.killTimer)
				this.killTimer = undefined
				resolve()
			}
			server.once('exit', done)
			server.kill('SIGTERM')
			this.killTimer = setTimeout(() => {
				server.kill('SIGKILL')
				server.once('exit', done)
			}, this.options.killGraceMs)
		})
	}
}
