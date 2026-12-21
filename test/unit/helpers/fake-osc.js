// Shared osc-js stand-in for unit suites: the receiver handlers, the plugin socket's error
// channel, and the sent-message ledger. Each suite passes its own registry array so its
// `oscInstances.at(-1)` lookup stays local; receiver-recovery also passes a socket-event
// observer to count open/close ordering.
const fakeOscFor = (oscInstances, recordSocketEvent = () => {}) => {
	class FakeOsc {
		constructor() {
			this.handlers = new Map()
			this.sent = []
			this.closed = false
			oscInstances.push(this)
			const events = new Map()
			this.plugin = {
				socket: {
					connect: () => {},
					on: (name, cb) => {
						events.set(name, cb)
					},
					emit: (name, err) => {
						const cb = events.get(name)
						if (cb) cb(err)
					},
				},
			}
		}
		fire(address, message) {
			const callback = this.handlers.get(address)
			if (!callback) throw new Error(`no handler for ${address}`)
			callback(message)
		}
		sendError(error) {
			this.plugin.socket.emit('error', error)
		}
		open() {
			recordSocketEvent({ instance: this, event: 'open' })
		}
		close() {
			this.closed = true
			recordSocketEvent({ instance: this, event: 'close' })
		}
		dispose() {}
		on(address, callback) {
			if (address === 'error') {
				this.plugin.socket.on('error', callback)
				return
			}
			this.handlers.set(address, callback)
			return this.handlers.size
		}
		send(message) {
			this.sent.push(message)
		}
	}
	FakeOsc.Message = class {
		constructor(address, ...args) {
			this.address = address
			this.args = args
		}
	}
	FakeOsc.TypedMessage = class {
		constructor(address, typedArgs) {
			this.address = address
			this.types = ''
			this.args = []
			for (const arg of typedArgs) {
				this.types += arg.type
				this.args.push(arg.value)
			}
		}
	}
	FakeOsc.DatagramPlugin = class {}
	return FakeOsc
}

module.exports = { fakeOscFor }
