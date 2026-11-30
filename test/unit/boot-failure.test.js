#!/usr/bin/env node
// A daemon spawn that fails to start (missing launcher, missing interpreter) emits 'error' and
// never writes stdout: without an error handler the boot promise stays pending forever and the
// start/restart hang until something kills them. The CI job timeout (run cancelled after 15
// silent minutes) was the first detector; locally the real Sonic Pi install masked it.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

const loggedLines = []
const errorsShown = []
let spawnedChild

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

// The spawn behavior each test needs: 'error' event, early 'exit', or silent.
let spawnFailureMode = 'error'
const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	if (request === 'child_process') {
		return {
			spawn: () => {
				const child = new EventEmitter()
				child.stdout = new EventEmitter()
				child.stderr = new EventEmitter()
				child.unref = () => {}
				child.exitCode = null
				child.signalCode = null
				child.kill = () => {}
				spawnedChild = child
				setImmediate(() => {
					if (spawnFailureMode === 'error') child.emit('error', new Error('spawn ENOENT'))
					else if (spawnFailureMode === 'exit') child.emit('exit', 1, null)
					// 'silent': nothing ever fires - the pre-fix hang shape.
				})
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
		spawnFailureMode = 'error'
		loggedLines.length = 0
		errorsShown.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		// startServer surfaces boot failures through the standard error flow (it does not
		// rethrow); the settlement itself is the regression - a hang would time out the test.
		await main.startServer()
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
		loggedLines.length = 0
		errorsShown.length = 0
		const main = new Main()
		main.spiderServerScanner = () => undefined
		// Spawn succeeds but the child exits before any stdout
		spawnFailureMode = 'exit'
		await main.startServer()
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
	console.log(failures === 0 ? 'all boot failure tests passed' : `${failures} of 2 tests failed`)
	process.exit(failures === 0 ? 0 : 1)
}

void run()
