const assert = require('assert')
const vscode = require('vscode')
const host = require('../harness/host')

const RUN = 'vscode-sonic-pi.run'
const STOP = 'vscode-sonic-pi.stop'
const RUN_TEXT = 'vscode-sonic-pi.runWithText'
const MUTE = 'vscode-sonic-pi.muteLoop'
const UNMUTE = 'vscode-sonic-pi.unmuteLoop'
const STOP_CELL = 'vscode-sonic-pi.stopCell'

function messagesBetween(mark, address) {
	return host.sinceMark(mark).filter((entry) => entry.event === 'message' && entry.address === address)
}

suite('Editor controls', () => {
	suiteSetup(async () => {
		await host.activateExtension()
		const runner = host.extensionModule('source-runner/extension.js')
		if (!runner.serverIsRunning()) await runner.startServer()
	})

	test('Run, Stop, Run cell and Load def lenses are offered and send their runs', async () => {
		host.writeFixture(
			'controls.pi',
			'use_bpm 120\n\nplay :c4\n\nsleep 1\nplay :d4\n\ndefine :my_thing do\n  play :e4\nend\n',
		)
		const editor = await host.showFixture('controls.pi')
		const document = editor.document
		const lenses = await vscode.commands.executeCommand('vscode.executeCodeLensProvider', document.uri)
		const titles = lenses.map((lens) => lens.command.title)
		assert.deepStrictEqual(titles.slice(0, 2), ['$(play) Run', '$(stop) Stop'])
		// One row set per block: a second registered lens provider would repeat every row.
		assert.deepStrictEqual(
			titles.filter((title) => title !== '$(play) Run' && title !== '$(stop) Stop'),
			[
				'$(play) Run cell',
				'$(debug-pause) Mute cell',
				'$(play) Run cell',
				'$(debug-pause) Mute cell',
				'$(sync) Load def',
				'$(debug-pause) Mute cell',
			],
		)

		const lensFor = (title, line) =>
			lenses.find((lens) => lens.command.title === title && lens.range.start.line === line)

		// Since wave 3 the file Run splits into one run per playable block (per-loop mute
		// design): 'use_bpm 120' is a settings line no block carries, so the first run names
		// the first playable block's code and each block rides its own cell key.
		const runMark = host.mark()
		await vscode.commands.executeCommand(RUN, ...lensFor('$(play) Run', 0).command.arguments)
		const run = await host.waitForMessage('/run-code', runMark, (message) =>
			message.args[1].includes('play :c4'),
		)
		assert.match(run.args[2], /file:\/\/2:play :c4/, 'each block rides its own cell key')

		const stopMark = host.mark()
		await vscode.commands.executeCommand(STOP)
		await host.waitForMessage('/stop-all-jobs', stopMark)

		const cellMark = host.mark()
		const cellLens = lensFor('$(play) Run cell', 4)
		await vscode.commands.executeCommand(RUN_TEXT, ...cellLens.command.arguments)
		const cellRun = await host.waitForMessage('/run-code', cellMark)
		assert.match(cellRun.args[1], /sleep 1\nplay :d4/)
		assert.doesNotMatch(cellRun.args[1], /use_bpm/, 'a cell lens sends only its block')
		assert.deepStrictEqual(cellLens.command.arguments, ['sleep 1\nplay :d4', 4])

		const defMark = host.mark()
		await vscode.commands.executeCommand(RUN_TEXT, ...lensFor('$(sync) Load def', 7).command.arguments)
		const defRun = await host.waitForMessage('/run-code', defMark)
		assert.match(defRun.args[1], /define :my_thing do/)

		const manifest = vscode.extensions.getExtension(host.EXTENSION_ID).packageJSON
		const titleBar = manifest.contributes.menus['editor/title']
		assert.ok(
			titleBar.some((item) => item.command === RUN && /editorLangId=='sonic-pi'/.test(item.when)),
			'the title-bar play button invokes the same run command',
		)
	})

	test('Beautify asks the daemon to align the buffer and applies the reply in place', async () => {
		host.writeFixture('messy.pi', 'with_fx :reverb do\n    play :c4\n  end\n')
		const editor = await host.showFixture('messy.pi')
		const cursor = new vscode.Position(1, 3)
		editor.selection = new vscode.Selection(cursor, cursor)
		await host.waitUntil(
			() => vscode.window.activeTextEditor?.selection.active.line === 1,
			'the cursor to move',
		)

		const mark = host.mark()
		await vscode.commands.executeCommand('vscode-sonic-pi.beautify')
		const beautify = await host.waitForMessage('/buffer-beautify', mark)
		const [token, bufferId, code, line, index, firstLine] = beautify.args
		assert.strictEqual(typeof token, 'number')
		assert.strictEqual(bufferId, editor.document.uri.toString())
		assert.strictEqual(code, 'with_fx :reverb do\n    play :c4\n  end\n')
		assert.strictEqual(line, 1, 'the daemon gets the cursor line')
		assert.strictEqual(index, 3, 'the daemon gets the cursor index')
		assert.strictEqual(firstLine, 0)
		assert.ok(
			messagesBetween(mark, '/save-buffer').length >= 1,
			'the buffer is registered before the alignment request',
		)

		await host.waitUntil(
			() => editor.document.getText() === 'with_fx :reverb do\nplay :c4\nend\n',
			'the aligned reply to replace the document',
		)
	})

	test('a run that plays midi sends /midi-start once, before the run', async () => {
		const mark = host.mark()
		await vscode.commands.executeCommand(RUN_TEXT, 'midi_note_on :c4, 60')
		await host.waitForMessage('/run-code', mark, (message) => message.args[1].includes('midi_note_on'))
		const addresses = host
			.sinceMark(mark)
			.filter((entry) => entry.event === 'message')
			.map((entry) => entry.address)
		assert.deepStrictEqual(
			addresses.filter((address) => address === '/midi-start' || address === '/run-code'),
			['/midi-start', '/run-code'],
		)

		const secondMark = host.mark()
		await vscode.commands.executeCommand(RUN_TEXT, 'midi_note_off :c4')
		await host.waitForMessage('/run-code', secondMark, (message) =>
			message.args[1].includes('midi_note_off'),
		)
		assert.deepStrictEqual(messagesBetween(secondMark, '/midi-start'), [], 'midi starts once per session')
	})

	test('runReplacesSession stops the previous jobs before the run unless it is turned off', async () => {
		const replacingMark = host.mark()
		await vscode.commands.executeCommand(RUN_TEXT, 'play :c4')
		await host.waitForMessage('/run-code', replacingMark, (message) =>
			message.args[1].endsWith('play :c4'),
		)
		assert.deepStrictEqual(
			host
				.sinceMark(replacingMark)
				.filter(
					(entry) =>
						entry.event === 'message' && ['/stop-all-jobs', '/run-code'].includes(entry.address),
				)
				.map((entry) => entry.address),
			['/stop-all-jobs', '/run-code'],
		)

		await host.updateSetting('runReplacesSession', false)
		const layeringMark = host.mark()
		await vscode.commands.executeCommand(RUN_TEXT, 'play :e4')
		await host.waitForMessage('/run-code', layeringMark, (message) =>
			message.args[1].endsWith('play :e4'),
		)
		assert.deepStrictEqual(
			messagesBetween(layeringMark, '/stop-all-jobs'),
			[],
			'layering keeps the previous jobs alive',
		)
		await host.updateSetting('runReplacesSession', true)
	})

	test('Run on a two-block file stops once and prefixes safe mode on every block', async () => {
		await host.updateSetting('safeMode', true)
		host.writeFixture(
			'run-two-blocks.pi',
			'live_loop :a do\n  play :c4\n  sleep 1\nend\n\nlive_loop :b do\n  play :d4\n  sleep 1\nend\n',
		)
		await host.showFixture('run-two-blocks.pi')

		const mark = host.mark()
		await vscode.commands.executeCommand(RUN)
		await host.waitForMessage('/run-code', mark, (message) => message.args[1].includes('play :d4'))

		assert.strictEqual(
			messagesBetween(mark, '/stop-all-jobs').length,
			1,
			'one session stop before the per-block runs',
		)
		const runs = messagesBetween(mark, '/run-code')
		assert.strictEqual(runs.length, 2, 'one run per playable block')
		for (const run of runs) {
			assert.ok(
				run.args[1].startsWith('use_arg_checks true'),
				'every block payload starts with the safe-mode prefix',
			)
		}
	})

	// Two cells play in one joined run under workspace 'a|b' (the cell run path keys a job by
	// the cells that own it). Muting cell A must kill only that run's job; unmuting re-runs
	// A's original code under the same workspace without touching the rest of the session.
	test('mute stops only the muted run and unmute re-runs it under the same workspace', async () => {
		const runner = host.extensionModule('source-runner/extension.js')
		const blockA = 'live_loop :a do\n  play :c4\nend'
		const blockB = 'live_loop :b do\n  play :d4\nend'
		// The run under test must still be live when its cell is muted, and the fake reads
		// holdRuns at boot, so a held-run daemon boots first (suiteSetup booted a plain one).
		host.writeSpec({ holdRuns: true })
		await vscode.commands.executeCommand('vscode-sonic-pi.restartserver')
		const restartMark = host.mark()
		await host.waitUntil(() => host.boots(restartMark)[0], 'the held-run daemon to boot')
		try {
			const runMark = restartMark
			await runner.runScript(`${blockA}\n\n${blockB}`, ['a', 'b'])
			const started = await host.waitUntil(
				() =>
					host
						.sinceMark(runMark)
						.find(
							(entry) =>
								entry.event === 'push' &&
								entry.address === '/run/started' &&
								entry.args[1] === 'a|b',
						),
				'the fake to push /run/started with workspace a|b',
			)
			const jobId = started.args[0]

			const muteMark = host.mark()
			await runner.muteCellByKeys(['a'], blockA)
			const stopJob = await host.waitForMessage(
				'/stop-job',
				muteMark,
				(message) => message.args[1] === jobId,
			)
			assert.ok(Array.isArray(stopJob.args), 'the mute stopped that job')
			assert.deepStrictEqual(
				messagesBetween(muteMark, '/stop-all-jobs'),
				[],
				'muting one cell must not stop the whole session',
			)

			const unmuteMark = host.mark()
			const entry = runner.unmuteCellByKeys(['a'])
			assert.strictEqual(entry.code, blockA, 'the unmute carries the muted block text')
			const rerun = await host.waitForMessage(
				'/run-code',
				unmuteMark,
				(message) => message.args.length > 2,
			)
			assert.ok(
				rerun.args[1].endsWith(blockA),
				'the re-run sends the muted block text, got: ' + JSON.stringify(rerun.args[1]),
			)
			assert.strictEqual(rerun.args[2], 'a', 'the re-run keeps the muted cell workspace')
			assert.deepStrictEqual(
				messagesBetween(unmuteMark, '/stop-all-jobs'),
				[],
				'the unmute re-run must not replace the session',
			)
			assert.deepStrictEqual(
				host
					.sinceMark(muteMark)
					.filter((e) => e.event === 'message' && e.address === '/stop-job')
					.map((e) => e.args[1]),
				[jobId],
				'only the muted job was stopped',
			)
			await host.sendControl('stop-all')
			host.writeSpec({})
			const restoreMark = host.mark()
			await vscode.commands.executeCommand('vscode-sonic-pi.restartserver')
			await host.waitUntil(() => host.boots(restoreMark)[0], 'the restored daemon to boot')
		} finally {
			await host.sendControl('stop-all')
			host.writeSpec({})
		}
	})

	test('muting a playing loop stops only its job and unmute re-runs the stored code', async () => {
		// Runs stay in flight so the loop is still playing when the mute arrives.
		const runner = host.extensionModule('source-runner/extension.js')
		const codeLensModule = host.extensionModule('codelenses.js')
		try {
			host.writeSpec({ holdRuns: true })
			const restartMark = host.mark()
			await vscode.commands.executeCommand('vscode-sonic-pi.restartserver')
			await host.waitUntil(() => host.boots(restartMark).length > 0, 'the held-run daemon to boot')

			host.writeFixture('mute.pi', 'live_loop :drums do\n  play :c4\nend\n\nplay 64')
			const editor = await host.showFixture('mute.pi')
			const lenses = await vscode.commands.executeCommand(
				'vscode.executeCodeLensProvider',
				editor.document.uri,
			)
			const muteLens = lenses.find((lens) => lens.command.command === MUTE)
			assert.ok(muteLens, 'the playable block offers a Mute lens')
			assert.strictEqual(muteLens.command.title, '$(debug-pause) Mute cell')

			const runMark = host.mark()
			await vscode.commands.executeCommand(RUN_TEXT, 'live_loop :drums do\n  play :c4\nend', 0)
			await host.waitForMessage('/run-code', runMark)
			// The run map fills from the /run/started push, which lands after the fake records
			// /run-code. The extension receives the push asynchronously: wait until ITS map has
			// the entry, or the mute races ahead and falls back to stop-all.
			const runnerForJobs = host.extensionModule('source-runner/extension.js')
			const cellKey = codeLensModule.cellKeyFor(0, 'live_loop :drums do\n  play :c4\nend')
			await host.waitUntil(() => {
				const liveRuns = runnerForJobs.liveRunsForTest()
				return [...liveRuns.keys()].some((jobId) => liveRuns.get(jobId)?.includes(cellKey))
			}, 'the extension to track the run')

			const muteMark = host.mark()
			await vscode.commands.executeCommand(MUTE, ...muteLens.command.arguments)
			// Job ids start at 0 on a fresh daemon - 0 is a valid id, so the predicate must
			// check the type, not the truthiness.
			const stop = await host.waitForMessage('/stop-job', muteMark, (message) =>
				Number.isFinite(message.args[1]),
			)
			assert.ok(Number.isFinite(stop.args[1]), "the mute stopped the loop's job id")
			assert.deepStrictEqual(
				host.sinceMark(muteMark).filter((entry) => entry.address === '/stop-all-jobs'),
				[],
				'muting must not stop the whole session',
			)
			assert.ok(runner.serverIsRunning(), 'the server survived the mute')

			const relensed = await vscode.commands.executeCommand(
				'vscode.executeCodeLensProvider',
				editor.document.uri,
			)
			assert.ok(
				relensed.some(
					(lens) => lens.command.command === UNMUTE && lens.command.arguments[0] === cellKey,
				),
				"the muted block's lens flipped to Unmute",
			)
			const unmuteLens = relensed.find((lens) => lens.command.command === UNMUTE)

			const unmuteMark = host.mark()
			await vscode.commands.executeCommand(UNMUTE, ...unmuteLens.command.arguments)
			const rerun = await host.waitForMessage('/run-code', unmuteMark)
			assert.match(rerun.args[1], /live_loop :drums/, 'unmute re-runs the stored code')
			assert.deepStrictEqual(rerun.args[2], cellKey, 'unmute re-runs on the same cell workspace')
			assert.deepStrictEqual(
				host.sinceMark(unmuteMark).filter((entry) => entry.address === '/stop-all-jobs'),
				[],
				'unmute must not stop the whole session',
			)
		} finally {
			await host.sendControl('stop-all')
			host.writeSpec({})
			await vscode.commands.executeCommand('vscode-sonic-pi.restartserver')
		}
	})

	test('a playing cell offers a Stop lens that kills only that run', async () => {
		// Runs stay in flight so the block is still playing when its stop arrives.
		const codeLensModule = host.extensionModule('codelenses.js')
		try {
			host.writeSpec({ holdRuns: true })
			const restartMark = host.mark()
			await vscode.commands.executeCommand('vscode-sonic-pi.restartserver')
			await host.waitUntil(() => host.boots(restartMark).length > 0, 'the held-run daemon to boot')

			const blockA = 'live_loop :drums do\n  play :c4\nend'
			const blockB = 'live_loop :bass do\n  play :c2\nend'
			host.writeFixture('stop-cell.pi', `${blockA}\n\n${blockB}`)
			const editor = await host.showFixture('stop-cell.pi')
			const before = await vscode.commands.executeCommand(
				'vscode.executeCodeLensProvider',
				editor.document.uri,
			)
			assert.deepStrictEqual(
				before.filter((lens) => lens.command.command === STOP_CELL),
				[],
				'a block that is not playing offers no cell stop',
			)

			const runMark = host.mark()
			await vscode.commands.executeCommand(RUN_TEXT, blockA, 0)
			await host.waitForMessage('/run-code', runMark)
			const started = await host.waitUntil(
				() =>
					host
						.sinceMark(runMark)
						.find((entry) => entry.event === 'push' && entry.address === '/run/started'),
				'the fake to announce the job id on /run/started',
			)
			const jobId = started.args[0]
			// The window learns the job from the same push; the lens repaint follows it.
			const stopLens = await host.waitUntil(async () => {
				const lenses = await vscode.commands.executeCommand(
					'vscode.executeCodeLensProvider',
					editor.document.uri,
				)
				return lenses.find((lens) => lens.command.command === STOP_CELL)
			}, "the playing block's lens to offer its stop")

			assert.strictEqual(stopLens.command.title, '$(debug-stop) Stop cell')
			assert.deepStrictEqual(stopLens.command.arguments, [jobId], 'the lens carries the run it saw')
			assert.strictEqual(stopLens.range.start.line, 0, 'the stop sits on the playing block')

			const stopMark = host.mark()
			await vscode.commands.executeCommand(STOP_CELL, ...stopLens.command.arguments)
			await host.waitForMessage('/stop-job', stopMark, (message) => message.args[1] === jobId)
			assert.deepStrictEqual(
				host.sinceMark(stopMark).filter((entry) => entry.address === '/stop-all-jobs'),
				[],
				'the cell stop must not take the whole session with it',
			)
			// The block whose run is gone falls back to its plain row; the file Stop stays.
			await host.waitUntil(async () => {
				const lenses = await vscode.commands.executeCommand(
					'vscode.executeCodeLensProvider',
					editor.document.uri,
				)
				return lenses.every((lens) => lens.command.command !== STOP_CELL)
			}, 'the stop lens to revert once the run ended')
			assert.deepStrictEqual(
				host
					.sinceMark(stopMark)
					.filter((entry) => entry.event === 'message' && entry.address === '/stop-job')
					.map((entry) => entry.args[1]),
				[jobId],
				'the stop killed that one job and no other running loop',
			)
		} finally {
			await host.sendControl('stop-all')
			host.writeSpec({})
			await vscode.commands.executeCommand('vscode-sonic-pi.restartserver')
		}
	})

	test('a window dispatches mute and unmute without error', async () => {
		await vscode.commands.executeCommand(MUTE, 'file://0:play 60', 'play 60')
		await vscode.commands.executeCommand(UNMUTE, 'file://0:play 60')
	})
})
