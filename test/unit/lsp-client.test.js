#!/usr/bin/env node
// LSP client lifecycle: binary discovery, spawn env/cwd, JSON-RPC handshake, bounded
// respawn then degraded, dispose with SIGTERM-then-SIGKILL and no orphan. The server
// under test is a plain node JSON-RPC echo script spawned for real over stdio.
const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { spawnSync, spawn } = require('child_process')

const vscodeStubModule = {
	workspace: {
		getConfiguration: (section) => ({
			get: (key) => configOverrides[section]?.[key],
		}),
	},
}
let configOverrides = {}

const Module = require('module')
const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStubModule
	return load.apply(this, arguments)
}

const { discoverRubyLsp, resolveRubyLspPathFromConfig, LspClient } = require('../../out/lsp/client.js')

const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'lsp-client-test-'))

let serverSeq = 0

const makeServerScript = (opts = {}) => {
	const dir = fs.mkdtempSync(path.join(tmpRoot, 'server-'))
	const markerDir = fs.mkdtempSync(path.join(tmpRoot, 'markers-'))
	const script = path.join(dir, `fake-ruby-lsp-${++serverSeq}.js`)
	const capabilities = opts.capabilities ?? { diagnosticProvider: true, textDocumentSync: 1 }
	const lines = [
		'#!/usr/bin/env node',
		`const MARKER_DIR = ${JSON.stringify(markerDir)}`,
		`const CAPTURE_RAW = ${opts.captureRaw ? 'true' : 'false'}`,
		`const EXIT_AFTER_INIT = ${JSON.stringify(opts.exitAfterInit || null)}`,
		`const EXIT_AFTER_INIT_DELAY_MS = ${opts.exitAfterInitDelayMs || 5}`,
		`const EXIT_FIRST_SPAWN_ONLY = ${opts.exitFirstSpawnOnly ? 'true' : 'false'}`,
		`const IGNORE_SIGTERM = ${opts.ignoreSigterm ? 'true' : 'false'}`,
		`const BUNDLER_MISSING = ${opts.bundlerMissing ? 'true' : 'false'}`,
		`const MALFORMED_FRAME = ${opts.malformedFrame ? 'true' : 'false'}`,
		`const PARTIAL_FRAME = ${opts.partialFrame ? 'true' : 'false'}`,
		`const OUT_OF_ORDER = ${opts.outOfOrder ? 'true' : 'false'}`,
		`const SILENT_SLOW = ${opts.silentSlow ? 'true' : 'false'}`,
		`const SILENT_INITIALIZE = ${opts.silentInitialize ? 'true' : 'false'}`,
		`const CAPABILITIES = ${JSON.stringify(capabilities)}`,
		`const FS = require('fs')`,
		'const FIRST_SPAWN = !FS.existsSync(`${MARKER_DIR}/spawned.flag`)',
		'if (FIRST_SPAWN) FS.writeFileSync(`${MARKER_DIR}/spawned.flag`, "1")',
		'const marker = (name, data) => {',
		'  const tmp = `${MARKER_DIR}/${name}.tmp`',
		'  FS.writeFileSync(tmp, JSON.stringify(data))',
		'  FS.renameSync(tmp, `${MARKER_DIR}/${name}.json`) // atomic: readers never see a truncated file',
		'}',
		'if (BUNDLER_MISSING) {',
		'  process.stderr.write("cannot load such file -- bundler\\n")',
		'  process.exit(1)',
		'}',
		'marker("spawn", { pid: process.pid, cwd: process.cwd(), bundleGemfile: process.env.BUNDLE_GEMFILE })',
		'if (CAPTURE_RAW) process.stdin.once("data", (chunk) => marker("raw", { head: chunk.toString().slice(0, 80) }))',
		'let buffer = Buffer.alloc(0)',
		'const reply = (msg) => {',
		'  if (msg.method === "initialize") {',
		'    marker("initialize", msg.params)',
		'    if (!SILENT_INITIALIZE) send({ id: msg.id, result: { capabilities: CAPABILITIES } })',
		'  } else if (msg.method === "initialized") {',
		'    marker("initialized", {})',
		'    if (MALFORMED_FRAME) {',
		'      const truncated = \'{"id":1,"method":\'',
		'      process.stdout.write("Content-Length: " + Buffer.byteLength(truncated) + "\\r\\n\\r\\n" + truncated)',
		'      marker("malformed-sent", {})',
		'    }',
		'    if (PARTIAL_FRAME && FIRST_SPAWN) {',
		'      process.stdout.write("Content-Length: 100\\r\\n\\r\\n{\\"id\\":1,\\"method\\":\\"")',
		'      marker("partial-sent", {})',
		'    }',
		'    if (EXIT_AFTER_INIT && (!EXIT_FIRST_SPAWN_ONLY || FIRST_SPAWN)) setTimeout(() => process.exit(EXIT_AFTER_INIT), EXIT_AFTER_INIT_DELAY_MS)',
		'  } else if (msg.method === "workspace/symbol") {',
		'    send({ id: msg.id, result: { ok: true } })',
		'  } else if (msg.method === "test/first") {',
		'    if (OUT_OF_ORDER) setTimeout(() => send({ id: msg.id, result: { which: "first" } }), 40)',
		'    else send({ id: msg.id, result: { which: "first" } })',
		'  } else if (msg.method === "test/second") {',
		'    send({ id: msg.id, result: { which: "second" } })',
		'  } else if (msg.method === "test/error") {',
		'    send({ id: msg.id, error: { code: -32603, message: "server boom" } })',
		'  } else if (msg.method === "test/slow") {',
		'    if (!SILENT_SLOW) send({ id: msg.id, result: { which: "slow" } })',
		'  } else if (msg.method === "test/live") {',
		'    send({ id: msg.id, result: { which: "live" } })',
		'  }',
		'}',
		// REAL LSP stdio framing (LSP spec base protocol): Content-Length header + \r\n\r\n + body.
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
		'    reply(JSON.parse(body))',
		'  }',
		'})',
		'if (IGNORE_SIGTERM) process.on("SIGTERM", () => marker("sigterm-ignored", {}))',
	]
	fs.writeFileSync(script, lines.join('\n'))
	fs.chmodSync(script, 0o755)
	return { script, markerDir }
}

const makeLateBundlerScript = () => {
	const dir = fs.mkdtempSync(path.join(tmpRoot, 'late-bundler-'))
	const script = path.join(dir, 'late-bundler-lsp.js')
	fs.writeFileSync(
		script,
		[
			'#!/usr/bin/env node',
			'if (process.env.LATE_BUNDLER_CHILD) {',
			'  setTimeout(() => { process.stderr.write("cannot load such file -- bundler\\n"); process.exit(1) }, 80)',
			'} else {',
			'  require("child_process").spawn(process.execPath, [__filename], { env: { ...process.env, LATE_BUNDLER_CHILD: "1" }, stdio: ["ignore", "ignore", "inherit"] })',
			'  process.exit(1)',
			'}',
		].join('\n'),
	)
	fs.chmodSync(script, 0o755)
	return { script }
}

const readMarker = (markerDir, name) => {
	const file = path.join(markerDir, `${name}.json`)
	if (!fs.existsSync(file)) return undefined
	return JSON.parse(fs.readFileSync(file, 'utf8'))
}

const waitFor = async (predicate, what, timeoutMs = 3000) => {
	const deadline = Date.now() + timeoutMs
	while (Date.now() < deadline) {
		const value = predicate()
		if (value) return value
		await new Promise((resolve) => setTimeout(resolve, 10))
	}
	throw new Error(`timed out waiting for ${what}`)
}

const mkdirWithRubyLsp = () => {
	const dir = fs.mkdtempSync(path.join(tmpRoot, 'bin-'))
	const bin = path.join(dir, 'ruby-lsp')
	fs.writeFileSync(bin, '#!/bin/sh\nexit 0\n')
	fs.chmodSync(bin, 0o755)
	return dir
}

const tests = {
	async 'requests carry the Content-Length header the LSP spec requires'() {
		const { script, markerDir } = makeServerScript({ captureRaw: true })
		const client = new LspClient({ serverPath: script, workspaceFolderUri: tmpRoot })
		await client.start()
		const raw = readMarker(markerDir, 'raw')
		assert.ok(raw, 'server received bytes')
		assert.match(raw.head, /Content-Length: \d+\r\n\r\n/, 'request bytes are header-framed')
		await client.dispose()
	},
	async 'parses Content-Length-framed replies from a spec-conformant server'() {
		// The harness send() speaks real framing; reaching ready proves the parser reads it.
		const { script, markerDir } = makeServerScript()
		const client = new LspClient({ serverPath: script, workspaceFolderUri: tmpRoot })
		await client.start()
		assert.ok(readMarker(markerDir, 'initialize'), 'initialize completed under real framing')
		await client.dispose()
	},
	async 'discovery honors the rubyLspPath setting override'() {
		const binDir = mkdirWithRubyLsp()
		const override = path.join(binDir, 'ruby-lsp')
		assert.strictEqual(discoverRubyLsp(override, ''), override)
	},

	async 'discovery falls back to a PATH scan when no override is set'() {
		const binDir = mkdirWithRubyLsp()
		assert.strictEqual(discoverRubyLsp(undefined, binDir), path.join(binDir, 'ruby-lsp'))
	},

	async 'discovery returns null when ruby-lsp is nowhere on PATH'() {
		const emptyDir = fs.mkdtempSync(path.join(tmpRoot, 'empty-bin-'))
		assert.strictEqual(discoverRubyLsp(undefined, emptyDir), null)
	},

	async 'resolveRubyLspPathFromConfig reads vscode-sonic-pi.rubyLspPath and falls back to PATH scan'() {
		const binDir = mkdirWithRubyLsp()
		configOverrides = { 'vscode-sonic-pi': { rubyLspPath: path.join(binDir, 'ruby-lsp') } }
		try {
			assert.strictEqual(resolveRubyLspPathFromConfig(), path.join(binDir, 'ruby-lsp'))
		} finally {
			configOverrides = {}
		}
	},

	async 'spawn sets BUNDLE_GEMFILE to a dummy path and cwd to the workspace folder'() {
		const { script, markerDir } = makeServerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'ws-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		await client.start()
		await waitFor(() => client.state === 'ready', 'ready state')
		const spawned = readMarker(markerDir, 'spawn')
		assert.ok(spawned, 'fake server was spawned')
		assert.strictEqual(spawned.cwd, workspace, 'cwd is the workspace folder')
		assert.ok(spawned.bundleGemfile, 'BUNDLE_GEMFILE is set')
		await client.dispose()
	},

	async 'handshake carries workspaceFolders and the sonic-pi documentSelector'() {
		const { script, markerDir } = makeServerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'handshake-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		await client.start()
		await waitFor(() => client.state === 'ready', 'ready state')
		const params = readMarker(markerDir, 'initialize')
		assert.ok(params, 'initialize reached the server')
		assert.strictEqual(params.workspaceFolders[0].uri, 'file://' + encodeUriPath(workspace))
		assert.deepStrictEqual(params.documentSelector, [{ language: 'sonic-pi', scheme: 'file' }])
		assert.ok(
			fs.existsSync(path.join(markerDir, 'initialized.json')),
			'initialized notification followed the reply',
		)
		await client.dispose()
	},

	async 'percent-encodes special characters in the workspace folder uri'() {
		const base = fs.mkdtempSync(path.join(tmpRoot, 'uri-'))
		const workspace = path.join(base, 'my dir')
		fs.mkdirSync(workspace)
		const { script, markerDir } = makeServerScript()
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		await client.start()
		await waitFor(() => client.state === 'ready', 'ready state')
		const params = readMarker(markerDir, 'initialize')
		assert.strictEqual(params.workspaceFolders[0].uri, 'file://' + encodeUriPath(workspace))
		assert.ok(!params.workspaceFolders[0].uri.includes(' '), 'spaces are percent-encoded')
		await client.dispose()
	},

	async 'crashing server respawns with backoff up to 3 attempts then goes degraded'() {
		const { script } = makeServerScript({ exitAfterInit: 1, exitAfterInitDelayMs: 10 })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'respawn-'))
		const spawnTimes = []
		const client = new LspClient({
			serverPath: script,
			workspaceFolderUri: workspace,
			respawnBackoffMs: 10,
			onSpawn: () => spawnTimes.push(Date.now()),
		})
		await client.start()
		await client.disposed
		assert.strictEqual(client.state, 'degraded', 'degraded after respawn budget is exhausted')
		assert.strictEqual(client.spawnCount, 4, 'initial spawn + 3 respawn attempts')
		assert.ok(spawnTimes.length >= 4, 'onSpawn observed every attempt')
		for (let i = 1; i < spawnTimes.length; i++) {
			assert.ok(spawnTimes[i] - spawnTimes[i - 1] >= 5, `backoff before respawn ${i}`)
		}
	},

	async 'onReady fires for every spawn that completes the handshake'() {
		const { script } = makeServerScript({ exitAfterInit: 1, exitAfterInitDelayMs: 20 })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'ready-per-spawn-'))
		let readyCount = 0
		const client = new LspClient({
			serverPath: script,
			workspaceFolderUri: workspace,
			respawnBackoffMs: 10,
			maxRespawns: 1,
			onReady: () => readyCount++,
		})

		// when: the first spawn crashes after ready and one respawn also completes
		await client.start()
		await client.disposed

		// then: each spawn reported its own ready transition
		assert.strictEqual(readyCount, 2, 'initial spawn and respawn each signaled ready')
	},

	async 'bundler-missing crash goes straight to degraded without respawn and never installs'() {
		const { script } = makeServerScript({ bundlerMissing: true })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'bundler-'))
		const client = new LspClient({
			serverPath: script,
			workspaceFolderUri: workspace,
			respawnBackoffMs: 10,
		})
		await client.start()
		await waitFor(() => client.state === 'degraded', 'degraded state')
		assert.strictEqual(client.spawnCount, 1, 'bundler-missing never respawns')
		assert.strictEqual(client.isAvailable, false, 'capability is unavailable')
	},

	async 'late bundler stderr after exit is classified on stream close without a respawn'() {
		const { script } = makeLateBundlerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'late-bundler-ws-'))
		const client = new LspClient({
			serverPath: script,
			workspaceFolderUri: workspace,
			respawnBackoffMs: 10,
		})

		// when: the process exits before its stderr child writes the bundler error
		await client.start().catch(() => {})
		await waitFor(() => client.state === 'degraded', 'degraded state', 3000)

		// then: classification waits for the stream close and never respawns on stale output
		assert.strictEqual(client.spawnCount, 1, 'late bundler stderr degrades the first spawn')
		assert.strictEqual(client.isAvailable, false, 'capability is unavailable')
	},

	async 'dispose SIGTERMs a well-behaved server and leaves no orphan'() {
		const { script, markerDir } = makeServerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'dispose-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		await client.start()
		await waitFor(() => client.state === 'ready', 'ready state')
		const pid = client.serverPid
		assert.ok(Number.isInteger(pid), 'server pid is known')
		await client.dispose()
		assert.strictEqual(client.state, 'stopped')
		await waitFor(() => !pidAlive(pid), 'process exit')
		assert.ok(!fs.existsSync(path.join(markerDir, 'sigterm-ignored.json')), 'SIGTERM was sent')
		assert.strictEqual(client.spawnCount, 1, 'dispose never respawns')
	},

	async 'dispose escalates to SIGKILL when the server ignores SIGTERM'() {
		const { script, markerDir } = makeServerScript({ ignoreSigterm: true })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'kill-'))
		const client = new LspClient({
			serverPath: script,
			workspaceFolderUri: workspace,
			killGraceMs: 100,
		})
		await client.start()
		await waitFor(() => client.state === 'ready', 'ready state')
		const pid = client.serverPid
		await client.dispose()
		await waitFor(() => !pidAlive(pid), 'SIGKILL', 3000)
		assert.ok(fs.existsSync(path.join(markerDir, 'sigterm-ignored.json')), 'SIGTERM was tried first')
	},

	async 'missing initialize capabilities log one line once across respawns'() {
		const { script } = makeServerScript({
			capabilities: {},
			exitAfterInit: 1,
			exitAfterInitDelayMs: 20,
		})
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'capabilities-missing-'))
		const logged = []
		const originalError = console.error
		console.error = (...args) => logged.push(args.join(' '))
		try {
			const client = new LspClient({
				serverPath: script,
				workspaceFolderUri: workspace,
				respawnBackoffMs: 10,
				maxRespawns: 1,
			})

			// when: two handshakes return empty capabilities
			await client.start()
			await client.disposed

			// then: one warning names both missing capabilities
			const warnings = logged.filter((line) => /diagnosticProvider|textDocumentSync/.test(line))
			assert.strictEqual(
				warnings.length,
				1,
				`expected one capability warning, got ${JSON.stringify(logged)}`,
			)
			assert.match(warnings[0], /diagnosticProvider/)
			assert.match(warnings[0], /textDocumentSync/)
		} finally {
			console.error = originalError
		}
	},

	async 'advertised initialize capabilities log no warning'() {
		const { script } = makeServerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'capabilities-present-'))
		const logged = []
		const originalError = console.error
		console.error = (...args) => logged.push(args.join(' '))
		try {
			const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
			await client.start()
			await client.dispose()
			assert.strictEqual(
				logged.filter((line) => /diagnosticProvider|textDocumentSync/.test(line)).length,
				0,
				'no capability warning when the server advertises both',
			)
		} finally {
			console.error = originalError
		}
	},

	async 'a malformed/truncated LSP frame does not throw out of the handler (client logs + survives)'() {
		const { script, markerDir } = makeServerScript({ malformedFrame: true })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'malformed-'))
		const logged = []
		const originalError = console.error
		console.error = (...args) => logged.push(args.join(' '))
		try {
			const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
			await client.start()
			await waitFor(() => readMarker(markerDir, 'malformed-sent'), 'malformed frame sent')
			const result = await client.request('workspace/symbol', {})
			assert.deepStrictEqual(result, { ok: true }, 'client survived the malformed frame')
			assert.strictEqual(
				logged.filter((line) => /malformed/i.test(line)).length,
				1,
				`the malformed frame is logged in one line, got ${JSON.stringify(logged)}`,
			)
			assert.strictEqual(client.state, 'ready', 'client stays ready after the malformed frame')
			await client.dispose()
		} finally {
			console.error = originalError
		}
	},

	async 'out-of-order replies resolve each request by its id'() {
		const { script } = makeServerScript({ outOfOrder: true })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'out-of-order-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		await client.start()

		// when: the server answers the second request before the first
		const first = client.request('test/first', {})
		const second = client.request('test/second', {})
		const [firstResult, secondResult] = await Promise.all([first, second])

		// then: each pending request received its own id's result
		assert.deepStrictEqual(firstResult, { which: 'first' })
		assert.deepStrictEqual(secondResult, { which: 'second' })
		await client.dispose()
	},

	async 'a timed-out request is removed so the next reply reaches the live request'() {
		const { script } = makeServerScript({ silentSlow: true })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'timeout-cascade-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		await client.start()

		// given: a request the server never answers
		const stale = client.request('test/slow', {})
		await assert.rejects(stale, /timeout waiting for test\/slow/)

		// when: a live request is sent after the stale one timed out
		const live = client.request('test/live', {})
		const outcome = await Promise.race([
			live,
			new Promise((resolve) => setTimeout(() => resolve('still-pending'), 500)),
		])

		// then: the live reply is matched by id and not swallowed by the dead closure
		assert.deepStrictEqual(outcome, { which: 'live' })
		await client.dispose()
	},

	async 'an error reply resolves undefined instead of a result and logs one line'() {
		const { script } = makeServerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'error-reply-'))
		const logged = []
		const originalError = console.error
		console.error = (...args) => logged.push(args.join(' '))
		try {
			const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
			await client.start()

			// when: the server returns a JSON-RPC error object for the request id
			const result = await client.request('test/error', {})

			// then: no result is surfaced and the failure is logged exactly once
			assert.strictEqual(result, undefined)
			const errorLines = logged.filter((line) => /server boom/.test(line))
			assert.strictEqual(
				errorLines.length,
				1,
				`expected one log line for the error reply, got ${JSON.stringify(logged)}`,
			)
			await client.dispose()
		} finally {
			console.error = originalError
		}
	},

	async 'a spawn error triggers the exit cleanup instead of an unhandled event'() {
		const missing = path.join(tmpRoot, 'vanished-ruby-lsp')
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'spawn-error-'))
		let spawnAttempts = 0
		const client = new LspClient({
			serverPath: missing,
			workspaceFolderUri: workspace,
			respawnBackoffMs: 1,
			maxRespawns: 1,
			onSpawn: () => spawnAttempts++,
		})
		await client.start().catch(() => {})
		await waitFor(() => client.state === 'degraded', 'degraded after spawn errors')
		assert.strictEqual(spawnAttempts, 2, 'initial spawn + one respawn through exit cleanup')
		assert.strictEqual(client.serverPid, undefined, 'failed server cleared from state')
	},

	async 'a half-received frame from a dying server does not wedge the respawned handshake'() {
		const { script, markerDir } = makeServerScript({
			partialFrame: true,
			exitAfterInit: 1,
			exitFirstSpawnOnly: true,
			exitAfterInitDelayMs: 20,
		})
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'stale-frame-'))
		const client = new LspClient({
			serverPath: script,
			workspaceFolderUri: workspace,
			respawnBackoffMs: 10,
			maxRespawns: 2,
		})
		await client.start()
		await waitFor(() => readMarker(markerDir, 'partial-sent'), 'partial frame sent')

		// when: the dying process leaves half a frame and a fresh server starts
		await waitFor(
			() => client.spawnCount === 2 && client.state === 'ready',
			'respawned server ready',
			2000,
		)

		// then: the new server's handshake reply parsed from a clean buffer
		const result = await client.request('workspace/symbol', {})
		assert.deepStrictEqual(result, { ok: true }, 'respawned server answers requests')
		await client.dispose()
	},

	async 'a first-spawn handshake timeout degrades and kills the live server'() {
		const { script, markerDir } = makeServerScript({ silentInitialize: true })
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'handshake-timeout-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })

		// when: the initialize request never gets a reply and times out
		await client.start().catch(() => {})

		// then: the client settles degraded instead of staying starting
		assert.strictEqual(client.state, 'degraded', 'timed-out handshake settles degraded')
		const pid = readMarker(markerDir, 'spawn').pid
		await waitFor(() => !pidAlive(pid), 'server process killed', 3000)
		assert.strictEqual(client.serverPid, undefined, 'dead server cleared from state')
	},

	async 'a synchronous spawn throw degrades instead of leaving the client starting'() {
		const client = new LspClient({
			serverPath: 'bad\0path',
			workspaceFolderUri: tmpRoot,
		})

		// when: spawn throws synchronously during the first start
		await client.start().catch(() => {})

		// then: no live server exists and the client settles degraded
		assert.strictEqual(client.state, 'degraded', 'sync spawn throw settles degraded')
		assert.strictEqual(client.serverPid, undefined, 'no server pid after spawn throw')
	},

	async 'dispose while starting still kills the spawned server'() {
		const { script } = makeServerScript()
		const workspace = fs.mkdtempSync(path.join(tmpRoot, 'starting-'))
		const client = new LspClient({ serverPath: script, workspaceFolderUri: workspace })
		const starting = client.start()
		await client.dispose()
		await starting
		assert.strictEqual(client.state, 'stopped')
		await waitFor(() => !pidAlive(client.serverPid), 'process exit')
	},
}

const encodeUriPath = (p) => encodeURI(p).replace(/[#?]/g, (c) => encodeURIComponent(c))
const pidAlive = (pid) => {
	try {
		process.kill(pid, 0)
		return true
	} catch {
		return false
	}
}

const cleanup = () => {
	fs.rmSync(tmpRoot, { recursive: true, force: true })
}

const run = async () => {
	const requested = process.argv[2]
	let passed = 0
	for (const [name, fn] of Object.entries(tests)) {
		if (requested && !name.includes(requested)) continue
		try {
			await fn()
			passed++
			console.log(`ok - ${name}`)
		} catch (err) {
			console.error(`FAIL - ${name}`)
			console.error(err)
			cleanup()
			process.exit(1)
		}
	}
	cleanup()
	console.log(`${passed} passed`)
}
run()
