#!/usr/bin/env node
// Drive senders: the wire takes the daemon's dB-linear amount (0.25 * 16**amount),
// float-tagged even for whole-number gains that osc-js would otherwise int-tag.
const assert = require('assert')
const { gainToDriveAmount, setDrive } = require('../../out/source-runner/senders.js')

const tests = {
	'gainToDriveAmount maps gains 1, 2 and 4 to 0.5, 0.75 and 1'() {
		// when the UI's linear gain converts to the daemon amount
		// then the band edges and unity land on their derived values
		assert.strictEqual(gainToDriveAmount(1), 0.5)
		assert.strictEqual(gainToDriveAmount(2), 0.75)
		assert.strictEqual(gainToDriveAmount(4), 1)
	},
	'setDrive sends the derived amount float-tagged on /mixer-drive'() {
		// given a recording send queue
		const sent = []

		// when a whole-number gain is set
		setDrive({ send: (message) => sent.push(message), token: 42 }, 2)

		// then the message carries the derived amount with an explicit float tag
		assert.strictEqual(sent.length, 1)
		assert.strictEqual(sent[0].address, '/mixer-drive')
		assert.deepStrictEqual(sent[0].args, [42, 0.75, 1])
		assert.strictEqual(sent[0].types, 'ifi')
	},
}

let failures = 0
const names = Object.keys(tests)

for (const name of names) {
	try {
		tests[name]()
		console.log(`ok - ${name}`)
	} catch (error) {
		failures++
		console.log(`not ok - ${name}`)
		console.log(`  ${error.message}`)
	}
}
console.log(failures === 0 ? 'all senders tests passed' : `${failures} of ${names.length} tests failed`)
process.exit(failures === 0 ? 0 : 1)
