#!/usr/bin/env node
// Workspace hover provider: builtin hovers resolve only when the cursor is on a word range.
const assert = require('assert')
const Module = require('module')

const vscodeStub = {
	Hover: class {
		constructor(contents) {
			this.contents = contents
		}
	},
}

const load = Module._load
Module._load = function (request) {
	if (request === 'vscode') return vscodeStub
	return load.apply(this, arguments)
}

const { HoverProvider } = require('../../out/HoverProvider.js')

const tests = {
	'a hover without a word range returns null without reading the document'() {
		// given a position on whitespace, where getWordRangeAtPosition is undefined
		let getTextCalls = 0
		const document = {
			getWordRangeAtPosition: () => undefined,
			getText: () => {
				getTextCalls++
				return ':reverb'
			},
		}
		const provider = new HoverProvider()

		// when the hover runs
		const hover = provider.provideHover(document, { line: 0, character: 0 })

		// then it stays empty and never asks for the whole document
		assert.strictEqual(hover, null)
		assert.strictEqual(getTextCalls, 0, 'a whitespace hover must not call getText on the full document')
	},

	'a hover with a word range still resolves a builtin'() {
		// given the cursor is on the fx builtin :reverb
		const range = { start: { line: 0, character: 0 }, end: { line: 0, character: 7 } }
		const document = {
			getWordRangeAtPosition: () => range,
			getText: (requested) => (requested === range ? ':reverb' : 'sample :loop_amen\n:reverb'),
		}
		const provider = new HoverProvider()

		// when the hover runs
		const hover = provider.provideHover(document, { line: 0, character: 3 })

		// then the builtin's docs are returned
		assert.ok(hover, 'a builtin word resolves a hover')
		assert.ok(hover.contents.includes('Reverb'), 'the hover names the fx')
	},
}

let failures = 0
const names = Object.keys(tests)

async function run() {
	for (const name of names) {
		try {
			await tests[name]()
			console.log(`ok - ${name}`)
		} catch (error) {
			failures++
			console.log(`not ok - ${name}`)
			console.log(`  ${error.message}`)
		}
	}
	console.log(
		failures === 0 ? 'all hover provider tests passed' : `${failures} of ${names.length} tests failed`,
	)
	process.exit(failures === 0 ? 0 : 1)
}

void run()
