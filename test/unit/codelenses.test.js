#!/usr/bin/env node
// Editor run controls: file lenses on line 1, per-block lenses only for multi-block documents, and
// the showEditorControls / language / notebook-cell gates.
const assert = require('assert')
const Module = require('module')
const { EventEmitter } = require('events')

const configuration = { showEditorControls: true }

class FakeRange {
	constructor(startLine, startCharacter, endLine, endCharacter) {
		this.start = { line: startLine, character: startCharacter }
		this.end = { line: endLine, character: endCharacter }
	}
}

class FakeCodeLens {
	constructor(range, command) {
		this.range = range
		this.command = command
	}
}

class FireEmitter extends EventEmitter {
	// vscode.EventEmitter.event is a bound accessor: consumers bind it off the instance.
	event = (listener) => {
		this.on('change', listener)
		return { dispose: () => this.off('change', listener) }
	}
	fire(value) {
		this.emit('change', value)
	}
	dispose() {
		this.removeAllListeners()
	}
}

const workspaceEvents = {
	configuration: new FireEmitter(),
	textDocument: new FireEmitter(),
}

const subscribeWorkspace = (emitter) => (listener) => {
	emitter.on('change', listener)
	return { dispose: () => emitter.off('change', listener) }
}

const vscodeStub = {
	EventEmitter: FireEmitter,
	Range: FakeRange,
	CodeLens: FakeCodeLens,
	workspace: {
		getConfiguration: () => ({
			get: (key, defaultValue) => (key in configuration ? configuration[key] : defaultValue),
		}),
		onDidChangeConfiguration: subscribeWorkspace(workspaceEvents.configuration),
		onDidChangeTextDocument: subscribeWorkspace(workspaceEvents.textDocument),
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	return load.apply(this, arguments)
}

const {
	SonicPiCodeLensProvider,
	MUTE_COMMAND,
	UNMUTE_COMMAND,
	STOP_CELL_COMMAND,
	cellKeyFor,
} = require('../../out/codelenses.js')
const { onRunStarted, onRunEnded } = require('../../out/source-runner/main-events.js')
const { LiveRuns } = require('../../out/live-runs.js')

const THREE_BLOCK_TEXT = [
	'live_loop :a do',
	'  play 60',
	'end',
	'',
	'live_loop :b do',
	'  play 62',
	'end',
	'',
	'play 64',
].join('\n')

const SINGLE_BLOCK_TEXT = 'play 60\nsleep 1\nplay 64'

function document(languageId, text, scheme = 'file') {
	return { languageId, uri: { scheme }, getText: () => text }
}

function lensesFor(languageId, text, scheme) {
	return new SonicPiCodeLensProvider().provideCodeLenses(document(languageId, text, scheme))
}

function summary(lens) {
	return {
		title: lens.command.title,
		command: lens.command.command,
		arguments: lens.command.arguments,
		line: lens.range.start.line,
	}
}

const tests = {
	'line 1 carries $(play) Run with the whole document and $(stop) Stop'() {
		const text = THREE_BLOCK_TEXT

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(summary(lenses[0]), {
			title: '$(play) Run',
			command: 'vscode-sonic-pi.run',
			arguments: [text],
			line: 0,
		})
		assert.deepStrictEqual(summary(lenses[1]), {
			title: '$(stop) Stop',
			command: 'vscode-sonic-pi.stop',
			arguments: undefined,
			line: 0,
		})
	},

	'each blank-line block gets a $(play) Run cell lens at its first line when a document has several blocks'() {
		const lenses = lensesFor('sonic-pi', THREE_BLOCK_TEXT)

		const cellLenses = lenses.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
		assert.strictEqual(cellLenses.length, 3)
		assert.deepStrictEqual(
			cellLenses.map((lens) => [lens.range.start.line, lens.command.title]),
			[
				[0, '$(play) Run cell'],
				[4, '$(play) Run cell'],
				[8, '$(play) Run cell'],
			],
		)
	},

	'a Run cell lens carries the block start line so fragment flashes can be mapped back'() {
		const lenses = lensesFor('sonic-pi', THREE_BLOCK_TEXT)

		const cellLenses = lenses.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
		assert.deepStrictEqual(
			cellLenses.map((lens) => lens.command.arguments),
			[
				['live_loop :a do\n  play 60\nend', 0],
				['live_loop :b do\n  play 62\nend', 4],
				['play 64', 8],
			],
		)
	},

	'a comment-only or settings-only block gets no Run cell lens'() {
		const text = ['# just a comment', '', 'use_bpm 120', '', 'play 60'].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses
				.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
				.map((lens) => lens.command.arguments[0]),
			['play 60'],
		)
	},

	'an assignment-only block gets no Run cell lens because locals do not survive the run'() {
		const text = [
			'chord_low_1 = chord :c2, :maj9',
			'',
			'chord_high_1 = chord :c4, :maj9',
			'',
			'chord_low_1 = chord :c2, :maj7',
		].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses.map((lens) => lens.command.title),
			['$(play) Run', '$(stop) Stop'],
		)
	},

	'a define-first block keeps its lens relabeled $(sync) Load def with the same runWithText wiring'() {
		const text = [
			'define :chord_player do',
			'  play chord(:c4, :maj9)',
			'end',
			'',
			'live_loop :a do',
			'  chord_player',
			'  sleep 1',
			'end',
		].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(lenses.map(summary), [
			{ title: '$(play) Run', command: 'vscode-sonic-pi.run', arguments: [text], line: 0 },
			{ title: '$(stop) Stop', command: 'vscode-sonic-pi.stop', arguments: undefined, line: 0 },
			{
				title: '$(sync) Load def',
				command: 'vscode-sonic-pi.runWithText',
				arguments: ['define :chord_player do\n  play chord(:c4, :maj9)\nend', 0],
				line: 0,
			},
			{
				title: '$(play) Run cell',
				command: 'vscode-sonic-pi.runWithText',
				arguments: ['live_loop :a do\n  chord_player\n  sleep 1\nend', 4],
				line: 4,
			},
			{
				title: '$(debug-pause) Mute cell',
				command: 'vscode-sonic-pi.muteLoop',
				arguments: [
					'file://0:define :chord_player do\n  play chord(:c4, :maj9)\nend',
					'define :chord_player do\n  play chord(:c4, :maj9)\nend',
				],
				line: 0,
			},
			{
				title: '$(debug-pause) Mute cell',
				command: 'vscode-sonic-pi.muteLoop',
				arguments: [
					'file://4:live_loop :a do\n  chord_player\n  sleep 1\nend',
					'live_loop :a do\n  chord_player\n  sleep 1\nend',
				],
				line: 4,
			},
		])
	},

	'defonce-first blocks are relabeled too'() {
		const text = ['defonce :bass do', '  play 40', 'end', '', 'play 60'].join('\n')

		const blocked = lensesFor('sonic-pi', text).filter(
			(lens) => lens.command.command === 'vscode-sonic-pi.runWithText',
		)

		assert.strictEqual(blocked.length, 2)
		assert.strictEqual(blocked[0].command.title, '$(sync) Load def')
		assert.strictEqual(blocked[0].command.arguments[0], 'defonce :bass do\n  play 40\nend')
		assert.strictEqual(blocked[1].command.title, '$(play) Run cell')
	},

	'a block that defines a function and also runs a live loop keeps the Run cell label'() {
		const text = [
			'define :chord_player do',
			'  play chord(:c4, :maj9)',
			'end',
			'live_loop :a do',
			'  chord_player',
			'  sleep 1',
			'end',
			'',
			'play 64',
		].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses
				.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
				.map((lens) => lens.command.title),
			['$(play) Run cell', '$(play) Run cell'],
			'a block that also plays is not a Load def block',
		)
	},

	'a single definition containing nested blocks still gets Load def'() {
		const text = [
			'define :voice do',
			'  with_fx :reverb do',
			'    play 60',
			'  end',
			'end',
			'',
			'play 64',
		].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses
				.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
				.map((lens) => lens.command.title),
			['$(sync) Load def', '$(play) Run cell'],
			'nested do-blocks stay inside the one top-level definition',
		)
	},

	'an assignment block that also plays keeps its Run cell lens'() {
		const text = ['chord_low_1 = chord :c2, :maj9', 'play chord_low_1', '', 'play 60'].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses
				.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
				.map((lens) => lens.command.arguments[0]),
			['chord_low_1 = chord :c2, :maj9\nplay chord_low_1', 'play 60'],
		)
	},

	'a mixed define/assignment/live_loop file classifies each block separately'() {
		const text = [
			'define :chord_player do',
			'  play chord(:c4, :maj9)',
			'end',
			'',
			'chord_low_1 = chord :c2, :maj9',
			'',
			'live_loop :a do',
			'  chord_player',
			'  sleep 1',
			'end',
		].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses.map((lens) => [lens.range.start.line, lens.command.title]),
			[
				[0, '$(play) Run'],
				[0, '$(stop) Stop'],
				[0, '$(sync) Load def'],
				[6, '$(play) Run cell'],
				[0, '$(debug-pause) Mute cell'],
				[6, '$(debug-pause) Mute cell'],
			],
		)
	},

	'comments inside an otherwise playable block do not disqualify its lens'() {
		const text = ['live_loop :a do', '  # soft', '  play 60', 'end', '', 'play 62'].join('\n')

		const lenses = lensesFor('sonic-pi', text)

		assert.deepStrictEqual(
			lenses
				.filter((lens) => lens.command.command === 'vscode-sonic-pi.runWithText')
				.map((lens) => lens.command.arguments[0]),
			['live_loop :a do\n  # soft\n  play 60\nend', 'play 62'],
		)
	},

	'a single-block document gets no Run cell lens'() {
		const lenses = lensesFor('sonic-pi', SINGLE_BLOCK_TEXT)

		assert.strictEqual(lenses.length, 2)
		assert.deepStrictEqual(
			lenses.map((lens) => lens.command.title),
			['$(play) Run', '$(stop) Stop'],
		)
	},

	'showEditorControls false hides every lens'() {
		configuration.showEditorControls = false
		try {
			// given the setting is off, when the provider runs, then nothing is shown
			assert.deepStrictEqual(lensesFor('sonic-pi', THREE_BLOCK_TEXT), [])
		} finally {
			configuration.showEditorControls = true
		}
	},

	'non Sonic Pi documents get no lens'() {
		assert.deepStrictEqual(lensesFor('ruby', THREE_BLOCK_TEXT), [])
	},

	'notebook cell documents get no lens because the cell already has its own run button'() {
		assert.deepStrictEqual(lensesFor('sonic-pi', THREE_BLOCK_TEXT, 'vscode-notebook-cell'), [])
	},

	'every playable block also gets a mute lens with its cell key and block text'() {
		const lenses = lensesFor('sonic-pi', THREE_BLOCK_TEXT)
		const muteLenses = lenses.filter((lens) => lens.command.command === MUTE_COMMAND)

		assert.deepStrictEqual(muteLenses.map(summary), [
			{
				title: '$(debug-pause) Mute cell',
				command: MUTE_COMMAND,
				arguments: ['file://0:live_loop :a do\n  play 60\nend', 'live_loop :a do\n  play 60\nend'],
				line: 0,
			},
			{
				title: '$(debug-pause) Mute cell',
				command: MUTE_COMMAND,
				arguments: ['file://4:live_loop :b do\n  play 62\nend', 'live_loop :b do\n  play 62\nend'],
				line: 4,
			},
			{
				title: '$(debug-pause) Mute cell',
				command: MUTE_COMMAND,
				arguments: ['file://8:play 64', 'play 64'],
				line: 8,
			},
		])
	},

	'the mute lens title flips to Unmute once its cell key is muted in the registry'() {
		const provider = new SonicPiCodeLensProvider()
		const text = 'live_loop :a do\n  play 60\nend\n\nplay 64'
		const cellKey = 'file://0:live_loop :a do\n  play 60\nend'
		provider.mute(cellKey, text.split('\n\n')[0])

		const muteTitles = provider
			.provideCodeLenses(document('sonic-pi', text))
			.filter((lens) => [MUTE_COMMAND, UNMUTE_COMMAND].includes(lens.command.command))
			.map((lens) => lens.command.title)
		assert.deepStrictEqual(muteTitles, ['$(play) Unmute cell', '$(debug-pause) Mute cell'])
	},

	'single-block documents get no mute lens'() {
		const lenses = lensesFor('sonic-pi', SINGLE_BLOCK_TEXT)
		assert.deepStrictEqual(
			lenses.filter((lens) => lens.command.command === MUTE_COMMAND),
			[],
		)
	},

	'the playing block row carries the stop-cell command wired to that block key'() {
		// given the first block of a three-block file is playing
		const block = 'live_loop :a do\n  play 60\nend'
		const liveRuns = new LiveRuns()
		onRunStarted.event(({ jobId, workspace }) => liveRuns.runStarted(jobId, workspace))

		// when a provider reading the runner's runs lenses the file
		onRunStarted.fire({ jobId: 21, workspace: cellKeyFor(0, block) })
		const lenses = new SonicPiCodeLensProvider(() => liveRuns).provideCodeLenses(
			document('sonic-pi', THREE_BLOCK_TEXT),
		)
		onRunEnded.fire(21)

		// then its row is the only stop affordance per block
		assert.deepStrictEqual(
			lenses.filter((lens) => lens.command.command === STOP_CELL_COMMAND).map(summary),
			[
				{
					title: '$(debug-stop) Stop cell',
					command: STOP_CELL_COMMAND,
					arguments: [21],
					line: 0,
				},
			],
		)
	},

	'a non-sonic-pi text-document change does not repaint the lens provider'() {
		// given a provider subscribed to onDidChangeCodeLenses and the workspace events
		const provider = new SonicPiCodeLensProvider()
		let repaints = 0
		provider.onDidChangeCodeLenses(() => repaints++)
		try {
			// when a document in another language changes
			workspaceEvents.textDocument.fire({ document: { languageId: 'ruby' } })

			// then no repaint is requested
			assert.strictEqual(
				repaints,
				0,
				'a ruby keystroke must not re-run provideCodeLenses for the sonic-pi provider',
			)

			// when a sonic-pi document changes
			workspaceEvents.textDocument.fire({ document: { languageId: 'sonic-pi' } })

			// then the lens repaints
			assert.strictEqual(repaints, 1, 'a sonic-pi edit still refreshes the lenses')
		} finally {
			provider.dispose?.()
		}
	},

	'disposing the provider releases its workspace subscriptions and stops repaints'() {
		// given a provider subscribed to configuration and text-document events
		const textBefore = workspaceEvents.textDocument.listenerCount('change')
		const configBefore = workspaceEvents.configuration.listenerCount('change')
		const provider = new SonicPiCodeLensProvider()
		assert.strictEqual(workspaceEvents.textDocument.listenerCount('change'), textBefore + 1)
		assert.strictEqual(workspaceEvents.configuration.listenerCount('change'), configBefore + 1)
		let repaints = 0
		provider.onDidChangeCodeLenses(() => repaints++)

		// when the provider is disposed
		assert.strictEqual(typeof provider.dispose, 'function', 'the provider exposes dispose for context.subscriptions')
		provider.dispose()

		// then its subscriptions are released and later events do not repaint
		assert.strictEqual(workspaceEvents.textDocument.listenerCount('change'), textBefore)
		assert.strictEqual(workspaceEvents.configuration.listenerCount('change'), configBefore)
		workspaceEvents.textDocument.fire({ document: { languageId: 'sonic-pi' } })
		workspaceEvents.configuration.fire()
		assert.strictEqual(repaints, 0, 'a disposed provider must not repaint')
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
			? 'all codelens tests passed'
			: `${failures} of ${Object.entries(tests).length} tests failed`,
	)
	return failures === 0 ? 0 : 1
}

runAll().then((code) => process.exit(code))
