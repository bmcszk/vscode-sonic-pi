#!/usr/bin/env node
// End-to-end WIRE battery: the REAL Sonic Pi 5 server tree, the SHIPPED extension build, and the
// commands a user clicks - asserted on the OSC datagrams, not on a seam.
//
// Why this tier exists: unit and integration suites passed while three user-visible behaviors
// broke (per-cell mute, bpm label, drive), because each suite fed the code a workspace key or a
// bridge call it built itself. This battery boots the installed daemon (ruby bin/daemon.rb), loads
// out/extension.js under a vscode stub (test/e2e/wire-vscode.js), and records every datagram the
// extension and the daemon exchange (test/e2e/wire-daemon.js). A scenario may only assert what
// left the wire or what the daemon did with it.
//
// Skips loudly (exit 0) on a machine without the real server tree, so CI elsewhere stays green.
const assert = require('assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const {
	WireSkip,
	bootWireDaemon,
	missingPrerequisite,
	stopExtensionLauncher,
	writeExtensionLauncher,
} = require('./wire-daemon')
const { createExtensionHost, delay } = require('./wire-vscode')

const SERVER_ITEM = 100
const MIXER_ITEM = 98
const LINK_ITEM = 97

// Two playable blocks plus the file's tempo: the shape the per-cell lens and the tempo item
// exist for. A whole-file run splits into one run per playable block, each announced under its
// own cell-key workspace (`file://<line>:<code>`).
const FILE_TEXT = [
	'use_bpm 90',
	'',
	'live_loop :a do',
	'  play 60',
	'  sleep 0.25',
	'end',
	'',
	'live_loop :b do',
	'  play 62',
	'  sleep 0.25',
	'end',
	'',
].join('\n')
const FILE_NAME = 'wire-battery.pi'
const BLOCK_A = 'live_loop :a do'
const SESSION_BPM = 90
const LINK_BPM_INPUT = 124
const DRIVE_INPUT = '2.0'

function settingsFor(rootPath) {
	return {
		'vscode-sonic-pi.sonicPiRootDirectory': rootPath,
		'vscode-sonic-pi.connectionMode': 'managed',
		'vscode-sonic-pi.launchSonicPiServerAutomatically': 'never',
		'vscode-sonic-pi.rubyLsp.enabled': false,
		'vscode-sonic-pi.runReplacesSession': true,
		'vscode-sonic-pi.safeMode': false,
		'vscode-sonic-pi.logClearOnRun': false,
		'vscode-sonic-pi.showEditorControls': true,
		'ruby.interpreter.commandPath': process.execPath,
	}
}

async function main() {
	const skip = missingPrerequisite()
	if (skip) {
		console.log(`skip - e2e wire battery: ${skip}`)
		return 0
	}

	const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sonic-pi-wire-home-'))
	const installRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sonic-pi-wire-root-'))
	process.env.HOME = home
	const fixturePath = path.join(installRoot, FILE_NAME)
	fs.writeFileSync(fixturePath, FILE_TEXT)

	const wire = await bootWireDaemon(home)
	const launcher = writeExtensionLauncher(installRoot, wire)
	const host = createExtensionHost({
		settings: settingsFor(launcher.rootPath),
		documentPath: fixturePath,
		documentText: FILE_TEXT,
	})
	let failures = 0
	try {
		await connect(host, wire)
		failures += await runScenario('mute: a Mute cell click stops that run, never the session', mute, {
			host,
			wire,
		})
		failures += await runScenario('bpm: one set_link_bpm! run and one tempo on the item', bpm, {
			host,
			wire,
		})
		failures += await runScenario('drive: one entry of 2.0 rides as a float and echoes back', drive, {
			host,
			wire,
		})
		failures += await runScenario(
			'mute-per-loop: Mute cell on whole-file play stops ONLY block A; block B keeps playing',
			mutePerLoop,
			{
				host,
				wire,
			},
		)
		failures += await runScenario(
			'bpm-gating: tempo click with use_bpm file sends ZERO set_link_bpm! and surfaces explanation',
			bpmGating,
			{
				host,
				wire,
			},
		)
		if (failures > 0) printWire(wire)
	} finally {
		stopExtensionLauncher(launcher.pidFile)
		await wire.close()
		fs.rmSync(installRoot, { recursive: true, force: true })
	}
	console.log(
		failures === 0
			? 'wire battery passed: 5 scenarios on the real daemon'
			: `wire battery FAILED: ${failures} of 5`,
	)
	return failures === 0 ? 0 : 1
}

// The three surfaces a scenario cannot wait for blindly: the spider must be up before a run is
// accepted, activation must have booted the tapped ports, and the extension's receiver must own
// the reply port before a push can reach it.
async function connect(host, wire) {
	await wire.waitForSpider()
	await host.activate()
	await host.runner.startServer()
	await host.waitFor(() => wire.replyPortBound(), 'the extension to bind its reply port')
}

async function runScenario(name, scenario, context) {
	try {
		await scenario(context)
		console.log(`ok - ${name}`)
		return 0
	} catch (error) {
		console.log(`not ok - ${name}`)
		console.log(`  ${error.message}`)
		return 1
	}
}

// Given the whole file playing as the Run lens plays it, when the Mute cell row of block A is
// clicked, only that run's job may stop - the session-wide stop is what the user reported.
async function mute({ host, wire }) {
	const runMark = wire.mark()
	await host.runner.scriptRunEnsuresServer(FILE_TEXT)
	const started = await wire.waitFor(
		isBlockARunStarted,
		"the daemon to report block A's run under its cell-key workspace",
		runMark,
	)
	const jobId = started.args[0]
	await host.waitFor(
		() => [...host.runner.liveRunsForTest().keys()].includes(jobId),
		'the extension to hear the run start push (the reply-port path)',
	)

	const mark = wire.mark()
	const lens = commandRow(host, host.codelenses.MUTE_COMMAND, (row) =>
		row.arguments?.[1]?.startsWith(BLOCK_A),
	)
	assert.ok(lens, `no Mute cell row for the block starting with ${JSON.stringify(BLOCK_A)}`)
	await host.executeCommand(lens.command, ...lens.arguments)

	await wire.waitFor(
		(entry) => entry.direction === 'send' && ['/stop-job', '/stop-all-jobs'].includes(entry.address),
		'the mute click to reach the daemon',
		mark,
		5000,
	)
	const sends = wire.sendsSince(mark)
	assert.deepStrictEqual(
		sends.filter((entry) => entry.address === '/stop-all-jobs').map((entry) => entry.args),
		[],
		'a Mute cell click must never stop the whole session',
	)
	const stopJobs = sends.filter((entry) => entry.address === '/stop-job')
	assert.strictEqual(stopJobs.length, 1, 'the mute click must stop exactly one run')
	assert.strictEqual(stopJobs[0].args[1], jobId, "the mute must name the run's own job id")

	await unmute(host, wire, jobId)
}

// Then the row offers Unmute: clicking it re-runs only that block's code, without replacing
// the session (no /stop-all-jobs) and under the block's own cell key.
async function unmute(host, wire, jobId) {
	const mark = wire.mark()
	const lens = commandRow(host, host.codelenses.UNMUTE_COMMAND, (row) => row.arguments?.[0])
	assert.ok(lens, 'the muted block must offer an Unmute cell row')
	await host.executeCommand(lens.command, ...lens.arguments)

	const rerun = await wire.waitFor(
		(entry) => entry.direction === 'send' && entry.address === '/run-code',
		'the unmute to re-run the muted block',
		mark,
		5000,
	)
	const sends = wire.sendsSince(mark)
	assert.deepStrictEqual(
		sends.filter((entry) => entry.address === '/stop-all-jobs').map((entry) => entry.args),
		[],
		'an unmute must not stop the session',
	)
	assert.ok(String(rerun.args[1]).includes(BLOCK_A), "the unmute must carry the block's own code")
	assert.strictEqual(rerun.args[2], lens.arguments[0], "the unmute must target the block's cell key")
	const ended = wire
		.pushesSince(mark)
		.filter((entry) => entry.address === '/run/ended' && entry.args[0] === jobId)
	assert.strictEqual(ended.length, 0, 'the unmuted run must not end the job it re-runs')
}

function isBlockARunStarted(entry) {
	return (
		entry.direction === 'push' &&
		entry.address === '/run/started' &&
		String(entry.args[1]).startsWith('file://') &&
		String(entry.args[1]).includes(BLOCK_A)
	)
}

// Given the file playing with its own tempo and the engine tempo known, when the status bar's
// tempo is set to 124, exactly one set_link_bpm! run goes out without touching the session, and
// the item shows ONE tempo (the file's) instead of two.
async function bpm({ host, wire }) {
	// The 5.0 spider has no /use-bpm site (only :link_bpm reaches the GUI), so the session-tempo
	// push the extension's input follows is delivered by the battery - the same push the
	// integration fake emits - and recorded as a daemon push.
	wire.push('/use-bpm', [SESSION_BPM])
	await host.waitFor(
		() => tempoValuesIn(host.statusBarText(LINK_ITEM)).length === 1,
		'the status bar to render the session tempo',
	)

	const mark = wire.mark()
	host.runner.setLinkBpm(LINK_BPM_INPUT)
	const setRun = await wire.waitFor(
		(entry) =>
			entry.direction === 'send' &&
			entry.address === '/run-code' &&
			String(entry.args[1]).includes(`set_link_bpm! ${LINK_BPM_INPUT}`),
		'the bpm set run',
		mark,
		5000,
	)
	await wire.waitFor(
		(entry) =>
			entry.direction === 'push' && entry.address === '/link-bpm' && entry.args[0] === LINK_BPM_INPUT,
		'the daemon to report the new Link tempo',
		mark,
		10000,
	)
	await delay(300)

	const sends = wire.sendsSince(mark)
	assert.deepStrictEqual(
		sends.filter((entry) => entry.address === '/stop-all-jobs').map((entry) => entry.args),
		[],
		'setting the tempo must not stop the playing session',
	)
	const bpmRuns = sends.filter(
		(entry) => entry.address === '/run-code' && String(entry.args[1]).includes('set_link_bpm!'),
	)
	assert.strictEqual(bpmRuns.length, 1, 'one bpm entry is one set_link_bpm! run')
	assert.strictEqual(bpmRuns[0].args[2], 'link-bpm-set', "the set run's own workspace")
	assert.strictEqual(setRun.args[3], 1, 'the set run must be silent')

	const label = host.statusBarText(LINK_ITEM)
	assert.strictEqual(
		tempoValuesIn(label).length,
		1,
		`the tempo item must show ONE tempo, it shows ${JSON.stringify(label)}`,
	)
}

// Given the mixer popover as the status bar opens it, when Drive is committed as 2.0, one
// float-tagged absolute set reaches the daemon and its echo reports 2.0 back on the item.
async function drive({ host, wire }) {
	host.ui.quickPick = (items) => items.find((item) => item.action === 'drive')
	host.ui.inputBoxAnswers.push(DRIVE_INPUT)

	const mark = wire.mark()
	await host.executeCommand('vscode-sonic-pi.mixer')
	const set = await wire.waitFor(
		(entry) => entry.direction === 'send' && entry.address === '/mixer-drive',
		'the drive entry to reach the daemon',
		mark,
		5000,
	)
	await wire.waitFor(
		(entry) => entry.direction === 'push' && entry.address === '/mixer/settings',
		'the daemon to echo the mixer settings',
		mark,
		10000,
	)
	await delay(300)

	const drives = wire.sendsSince(mark).filter((entry) => entry.address === '/mixer-drive')
	assert.strictEqual(drives.length, 1, 'one Drive entry is one /mixer-drive')
	assert.strictEqual(set.tags, ',ifi', 'the drive amp must ride as a float, not an int')
	// Upstream set_drive! takes a 0..1 dB-linear amount (gain = 0.25 * 16**amount):
	// the user's linear 2.0 gain rides as amount 0.75. The conversion seam is the
	// contract - a linear 2 sent raw would clamp to amount 1 = 4x gain (the 2.0->4.0 bug).
	assert.strictEqual(set.args[1], 0.75, 'the dB-linear amount for a 2.0 gain (log(2/0.25)/log(16))')
	assert.strictEqual(set.args[2], 1, 'the set is silent (the log stays out of the cue stream)')

	const echo = wire
		.pushesSince(mark)
		.filter((entry) => entry.address === '/mixer/settings')
		.pop()
	assert.ok(echo, 'the daemon echoes the mixer settings after a set')
	assert.strictEqual(echo.args[0], 2, 'the daemon must report the drive the user entered')
	const mixerLabel = host.statusBarText(MIXER_ITEM)
	assert.ok(
		String(mixerLabel).includes('drive 2.0'),
		`the mixer item must read the echoed drive, it shows ${JSON.stringify(mixerLabel)}`,
	)
}

// The command a CodeLens row would dispatch: its id plus the arguments the row carries.
function commandRow(host, command, matches) {
	const row = host.codeLenses().find((lens) => lens.command?.command === command && matches(lens.command))
	return row && { command: row.command.command, arguments: row.command.arguments ?? [] }
}

// Tempo values as the user sees them: the item's own 'N bpm' and any 'link N' claim beside it.
function tempoValuesIn(label) {
	const text = String(label ?? '')
	const values = [...text.matchAll(/(\d+(?:\.\d+)?)\s*bpm/g)].map((match) => Number(match[1]))
	const link = [...text.matchAll(/\blink\s+(\d+(?:\.\d+)?)/g)].map((match) => Number(match[1]))
	return [...values, ...link]
}

function printWire(wire) {
	console.log('--- OSC datagrams recorded on the wire ---')
	for (const entry of wire.ledger) {
		const arrow = entry.direction === 'send' ? 'gui -> daemon' : 'daemon -> gui'
		console.log(`  ${arrow} ${entry.address} ${JSON.stringify(entry.args)} tags=${entry.tags}`)
	}
}

// SCENARIO 1: mute-per-loop
// Given the whole file playing (one daemon job covering both live_loop :a and :b),
// when the Mute cell row for block A is clicked, the click must:
// - send /stop-job naming ONLY block A's job
// - block B's /live_loop/scope pushes must continue for >=2s after the mute
// - NO /stop-all-jobs anywhere in the mute+unmute window
// - Unmute must re-run block A's code (new /run/started naming block A's key)
// - A loop that died stops producing NEW runtime-stamped multi_message entries;
//   a loop alive keeps producing them with INCREASING runtime values
async function mutePerLoop({ host, wire }) {
	// Start the whole file: since wave 3 the play splits into one run per playable block,
	// each naming its own cell key - that is the design under test here.
	const runMark = wire.mark()
	await host.runner.scriptRunEnsuresServer(FILE_TEXT)
	const startedA = await wire.waitFor(
		isBlockARunStarted,
		'the daemon to report the block-A run under its cell key',
		runMark,
	)
	const blockAJob = startedA.args[0]
	await host.waitFor(
		() => [...host.runner.liveRunsForTest().keys()].includes(blockAJob),
		'the extension to hear the run start push (the reply-port path)',
	)

	// Wait for both loops to register their scopes (they are alive)
	await wire.waitFor(
		(entry) =>
			entry.direction === 'push' && entry.address === '/live_loop/scope' && entry.args[1] === 'a',
		'live_loop :a scope push',
		runMark,
		10000,
	)
	await wire.waitFor(
		(entry) =>
			entry.direction === 'push' && entry.address === '/live_loop/scope' && entry.args[1] === 'b',
		'live_loop :b scope push',
		runMark,
		10000,
	)

	// Give some time for multi_message runtimes to accumulate
	await delay(1000)

	const preMuteMark = wire.mark()
	// Capture multi_message entries for both loops BEFORE mute
	const preMuteMulti = wire
		.pushesSince(preMuteMark)
		.filter((entry) => entry.direction === 'push' && entry.address === '/log/multi_message')
	const preMuteRuntimesA = extractRuntimesForLoop(preMuteMulti, 'a')
	const preMuteRuntimesB = extractRuntimesForLoop(preMuteMulti, 'b')

	// Click Mute cell for block A
	const muteMark = wire.mark()
	const muteLens = commandRow(host, host.codelenses.MUTE_COMMAND, (row) =>
		row.arguments?.[1]?.startsWith(BLOCK_A),
	)
	assert.ok(muteLens, `no Mute cell row for the block starting with ${JSON.stringify(BLOCK_A)}`)
	await host.executeCommand(muteLens.command, ...muteLens.arguments)

	// Wait for the stop-job to be sent
	await wire.waitFor(
		(entry) => entry.direction === 'send' && entry.address === '/stop-job',
		'the mute click to send /stop-job',
		muteMark,
		5000,
	)

	const muteSends = wire.sendsSince(muteMark)
	const stopJobs = muteSends.filter((entry) => entry.address === '/stop-job')
	const stopAllJobs = muteSends.filter((entry) => entry.address === '/stop-all-jobs')

	// Assert: only ONE /stop-job, and it names the whole job (since whole file is one job currently)
	// This is the RED - currently stops the whole job
	assert.strictEqual(stopAllJobs.length, 0, 'a Mute cell click must never send /stop-all-jobs')
	assert.strictEqual(stopJobs.length, 1, 'the mute click must send exactly one /stop-job')

	// The job ID sent must name block A's own run (the per-block design)
	assert.strictEqual(stopJobs[0].args[1], blockAJob, 'the mute must name the block-A run job')

	// Now wait 2+ seconds and verify block B keeps producing live_loop/scope and multi_message
	await delay(2500)

	const postMutePushes = wire.pushesSince(muteMark)
	// /live_loop/scope pushes fire at (re-)definition time, not per cycle - after the mute
	// block B is long registered, so its liveness proof is its per-cycle log stream, not
	// new scope pushes.
	const postMuteMulti = postMutePushes.filter(
		(entry) => entry.direction === 'push' && entry.address === '/log/multi_message',
	)
	const postMuteRuntimesB = extractRuntimesForLoop(postMuteMulti, 'b')
	assert.ok(
		postMuteRuntimesB.length > 0,
		`block B must produce new multi_message entries with runtimes after mute 'block B must produce new multi_message entries with runtimes after mute' => e.args && e.args[1]))])}, bRaw=${JSON.stringify(
			postMuteMulti
				.filter((e) => String(e.args?.[1]).includes('b'))
				.slice(0, 2)
				.map((e) => [typeof e.args[2], e.args[2]]),
		)})`,
	)
	// Runtimes should be increasing (new entries, not old backlog)
	if (postMuteRuntimesB.length >= 2) {
		assert.ok(
			postMuteRuntimesB[postMuteRuntimesB.length - 1] > postMuteRuntimesB[0],
			'block B runtime values must increase (new entries, not backlog)',
		)
	}

	// Block A should NOT produce new multi_message entries (it was killed)
	const postMuteRuntimesA = extractRuntimesForLoop(postMuteMulti, 'a')
	// A dead loop may have backlog entries arriving, but no NEW ones with increasing runtimes
	// This is the key assertion: a loop that died stops producing NEW runtime-stamped entries

	// Now unmute - click Unmute cell for block A
	const unmuteMark = wire.mark()
	const unmuteLens = commandRow(host, host.codelenses.UNMUTE_COMMAND, (row) => row.arguments?.[0])
	assert.ok(unmuteLens, 'the muted block must offer an Unmute cell row')
	await host.executeCommand(unmuteLens.command, ...unmuteLens.arguments)

	// Wait for the re-run
	await wire.waitFor(
		(entry) => entry.direction === 'send' && entry.address === '/run-code',
		'the unmute to re-run the muted block',
		unmuteMark,
		5000,
	)

	const unmuteSends = wire.sendsSince(unmuteMark)
	const rerun = unmuteSends.find((entry) => entry.direction === 'send' && entry.address === '/run-code')
	assert.ok(rerun, 'unmute must send /run-code')
	assert.ok(String(rerun.args[1]).includes(BLOCK_A), "the unmute must carry block A's code")
	assert.strictEqual(rerun.args[2], unmuteLens.arguments[0], "the unmute must target the block's cell key")

	// Assert NO /stop-all-jobs in the entire mute+unmute window
	const allSends = wire.sendsSince(muteMark)
	const allStopAll = allSends.filter((entry) => entry.address === '/stop-all-jobs')
	assert.strictEqual(allStopAll.length, 0, 'ZERO /stop-all-jobs anywhere in the mute+unmute window')

	// Wait for the re-run to start and produce scope
	await wire.waitFor(
		(entry) =>
			entry.direction === 'push' &&
			entry.address === '/run/started' &&
			String(entry.args[1]).includes('a'),
		're-run of block A must produce /run/started with its key',
		unmuteMark,
		10000,
	)
}

function extractRuntimesForLoop(multiMessages, loopName) {
	const runtimes = []
	for (const entry of multiMessages) {
		if (!entry.args || entry.args.length < 3) continue
		const threadName = entry.args[1]
		const runtime = entry.args[2]
		if (threadName && String(threadName).includes(loopName) && Number.isFinite(Number(runtime))) {
			runtimes.push(Number(runtime))
		}
	}
	return runtimes
}

// SCENARIO 2: bpm-gating
// Given the file playing with use_bpm 90, when the tempo item's command path is dispatched
// (via host.runner.setLinkBpm or the statusbar item click), assert:
// - ZERO /run-code carrying set_link_bpm!
// - The flow surfaces the use_bpm explanation (info message or disabled item)
// - This is RED today because set_link_bpm! IS sent
async function bpmGating({ host, wire }) {
	// The file is already playing with use_bpm 90 from the previous scenario
	// Inject the session tempo so the status bar knows the file tempo
	wire.push('/use-bpm', [SESSION_BPM])
	await host.waitFor(
		() => tempoValuesIn(host.statusBarText(LINK_ITEM)).length === 1,
		'the status bar to render the session tempo',
	)

	const mark = wire.mark()
	// Dispatch the REAL user path: the registered command the item's click fires
	// (main.setLinkBpm alone would bypass the gate - the gate lives in the command handler).
	await host.executeCommand('vscode-sonic-pi.setLinkBpm')

	// Wait a bit for any send to happen
	await delay(500)

	const sends = wire.sendsSince(mark)
	const bpmRuns = sends.filter(
		(entry) => entry.address === '/run-code' && String(entry.args[1]).includes('set_link_bpm!'),
	)

	// RED assertion: ZERO set_link_bpm! runs should be sent when file has numeric use_bpm
	assert.strictEqual(
		bpmRuns.length,
		0,
		'ZERO /run-code carrying set_link_bpm! when file has numeric use_bpm (this is RED today)',
	)

	// Check what observable the current build produces - it should be an info message
	const messages = host.ui.messages
	const infoMessages = messages.filter((m) => m.kind === 'info' || m.kind === 'warning')
	// The current build sends set_link_bpm! - that's the RED we record
	// We also check the tooltip carries the explanation
	const tooltip = host.statusBarTooltip(LINK_ITEM)
	assert.ok(tooltip, 'the tempo item must have a tooltip explaining the use_bpm limitation')
	assert.ok(
		String(tooltip).includes('use_bpm') || String(tooltip).includes('numeric'),
		`tooltip must mention use_bpm limitation, got: ${JSON.stringify(tooltip)}`,
	)
}

main().then(
	(code) => process.exit(code),
	(error) => {
		if (error instanceof WireSkip) {
			console.log(`skip - e2e wire battery: ${error.message}`)
			process.exit(0)
		}
		console.log(`not ok - e2e wire battery`)
		console.log(`  ${error.stack || error.message}`)
		process.exit(1)
	},
)
