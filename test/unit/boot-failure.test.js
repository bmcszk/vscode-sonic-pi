#!/usr/bin/env node
// A daemon spawn that fails to start (missing launcher, missing interpreter) emits 'error' and
// never writes stdout: without an error handler the boot promise stays pending forever and the
// start/restart hang until something kills them. The CI job timeout (run cancelled after 15
// silent minutes) was the first detector; locally the real Sonic Pi install masked it.
const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const Module = require('module')
const { EventEmitter } = require('events')
const childProcess = require('child_process')

const loggedLines = []
const errorsShown = []
const launcherDir = fs.mkdtempSync(path.join(os.tmpdir(), 'boot-failure-launcher-'))

const vscodeStub = {
	EventEmitter: class extends EventEmitter {},
	Range: class {},
	Selection: class {},
	TextEditorRevealType: { InCenterIfOutsideViewport: 0 },
	window: {
		createOutputChannel: () => ({
			append: (line) => loggedLines.push(line),
			appendLine: (line) => loggedLines.push(line),
			show() {},
			dispose() {},
		}),
		createTextEditorDecorationType: () => ({}),
		createStatusBarItem: () => ({ show() {}, hide() {}, dispose() {} }),
		showErrorMessage: async (message) => {
			errorsShown.push(message)
			return undefined
		},
		onDidChangeVisibleTextEditors() {},
	},
	workspace: { getConfiguration: () => ({}), onDidChangeConfiguration() {} },
}

// Only the silent child (never writes stdout and never exits) needs a stub; error and exit
// modes run against real child processes.
let silentSpawn = false
const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === 'child_process') {
		return {
			...childProcess,
			spawn: (...args) => {
				if (!silentSpawn) return childProcess.spawn(...args)
				const child = new EventEmitter()
				child.stdout = new EventEmitter()
				child.stderr = new EventEmitter()
				child.unref = () => {}
				child.exitCode = null
				child.signalCode = null
				child.kill = () => {}
				return child
			},
		}
	}
	if (request === './oscsender') return { OscSender: class {} }
	return load.apply(this, arguments)
}

const { Main } = require('../../out/source-runner/main.js')

const tests = {
	async 'a failed daemon spawn rejects the boot instead of hanging forever'() {
		// given a Main whose ruby interpreter does not exist
		silentSpawn = false
		loggedLines.length = 0
		errorsShown.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		main.rubyPath = '/nonexistent/sonic-pi-ruby'
		main.daemonLauncherPath = 'daemon.rb'

		// when the boot spawns the missing interpreter
		await main.startServer()

		// then the real spawn error surfaces as a boot failure and drops the server claim
		assert.ok(
			errorsShown.some((message) => /could not start/.test(String(message))),
			`the boot failure surfaces to the user, got ${JSON.stringify(errorsShown)}`,
		)
		assert.ok(
			loggedLines.some((line) => line.includes('Failed to start the Sonic Pi daemon')),
			'the failure is named in the server log',
		)
		assert.strictEqual(main.serverStarted, false, 'no server claim after a failed boot')
	},
	async 'a daemon that exits during boot rejects the boot'() {
		// given a real launcher child that exits 1 before writing stdout
		silentSpawn = false
		loggedLines.length = 0
		errorsShown.length = 0
		const launcher = path.join(launcherDir, 'exit-1-launcher.js')
		fs.writeFileSync(launcher, 'process.exit(1)\n')
		const main = new Main()
		main.spiderServerScanner = () => undefined
		main.rubyPath = process.execPath
		main.daemonLauncherPath = launcher

		// when the boot spawns the launcher (Main unrefs the child, so keep this process alive
		// until the exit event lands)
		const keepAlive = setInterval(() => {}, 1000)
		try {
			await main.startServer()
		} finally {
			clearInterval(keepAlive)
		}

		// then the early exit is a boot failure and no server is claimed
		assert.ok(
			errorsShown.some((message) => /exited during boot/.test(String(message))),
			`an exit before stdout is a boot failure, got ${JSON.stringify(errorsShown)}`,
		)
		assert.strictEqual(main.serverStarted, false, 'no server claim after an exit-during-boot')
	},
}

async function run() {
	let failures = 0
	for (const name of Object.keys(tests)) {
		try {
			await tests[name]()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.stack || error.message}`)
		}
	}
	fs.rmSync(launcherDir, { recursive: true, force: true })
	console.log(failures === 0 ? 'all boot failure tests passed' : `${failures} of 2 tests failed`)
	process.exit(failures === 0 ? 0 : 1)
}

void run()
