// The REAL Sonic Pi backend for the e2e wire battery: the installed Sonic Pi 5 server tree, booted
// exactly the way the extension boots it (ruby bin/daemon.rb, whose first stdout line carries the
// ports and the comms token). The extension itself is not attached to those ports directly
// because a UDP port has exactly one listener: the extension's receiver binds the daemon's
// gui-listen port with exclusive:true (src/source-runner/osc-handlers.ts), so a harness that
// also listened there would be the deaf one. Instead the battery owns two taps and hands the
// extension a ports line that names them (writeExtensionLauncher), the same settings seam the
// integration harness uses (sonicPiRootDirectory + ruby.interpreter.commandPath):
//
//   daemon --push--> tap(old gui-listen port) --forward--> extension receiver
//   extension sender --tap--> real daemon send port
//
// Every datagram in both directions is recorded before it is forwarded, so the ledger is the
// wire: sends prove what the extension told the daemon, pushes prove what came back.
const child_process = require('child_process')
const dgram = require('dgram')
const fs = require('fs')
const os = require('os')
const path = require('path')
const { decodeMessage, encodeMessage, typeTagsOf } = require('../integration/harness/osc')
const { parseDaemonStdout } = require('../../out/source-runner/daemonstdout.js')

const REAL_RUBY = '/usr/bin/ruby'
const REAL_DAEMON = '/usr/lib/sonic-pi/app/server/ruby/bin/daemon.rb'
const PORTS_TIMEOUT_MS = 30000
const SPIDER_READY_TIMEOUT_MS = 30000
const PING_INTERVAL_MS = 250
const DAEMON_EXIT_TIMEOUT_MS = 5000

class WireSkip extends Error {}

// A machine without the real server tree still runs every other gate: the battery says so
// loudly and the run counts as a pass, never as a silent green.
function missingPrerequisite() {
	if (!fs.existsSync(REAL_RUBY)) return `no ruby at ${REAL_RUBY}`
	if (!fs.existsSync(REAL_DAEMON)) return `no Sonic Pi server tree at ${path.dirname(REAL_DAEMON)}`
	if (!fs.existsSync(path.join(__dirname, '..', '..', 'out', 'extension.js'))) {
		return 'out/extension.js missing - run `npm run build` before this gate'
	}
	return undefined
}

function freePort() {
	return new Promise((resolve, reject) => {
		const socket = dgram.createSocket('udp4')
		socket.once('error', reject)
		socket.bind(0, '127.0.0.1', () => {
			const { port } = socket.address()
			socket.close(() => resolve(port))
		})
	})
}

function bind(socket, port) {
	return new Promise((resolve, reject) => {
		socket.once('error', reject)
		socket.bind(port, '127.0.0.1', () => {
			socket.removeListener('error', reject)
			resolve()
		})
	})
}

// The daemon prints its ports line in chunks, so only a newline-terminated line is parsed -
// a truncated tail would parse as a different token (the same rule the extension follows).
function readDaemonPorts(daemon) {
	return new Promise((resolve, reject) => {
		let received = ''
		const timeout = setTimeout(
			() => reject(new WireSkip(`the real daemon printed no ports line within ${PORTS_TIMEOUT_MS}ms`)),
			PORTS_TIMEOUT_MS,
		)
		daemon.stdout.on('data', (data) => {
			received += data.toString()
			const newline = received.indexOf('\n')
			if (newline === -1) return
			const line = received.slice(0, newline)
			const ports = parseDaemonStdout(line)
			clearTimeout(timeout)
			if (!ports) {
				reject(new Error(`daemon stdout line is not a ports line: ${JSON.stringify(line)}`))
				return
			}
			resolve(ports)
		})
		daemon.once('exit', (code) =>
			reject(new Error(`the real daemon exited with ${code} before reporting its ports`)),
		)
	})
}

function spawnRealDaemon(home) {
	// detached: the daemon leads its own process group, so a teardown that has to be brutal
	// reaches the spider and the audio engine too instead of orphaning them.
	const daemon = child_process.spawn(REAL_RUBY, [REAL_DAEMON], {
		stdio: ['ignore', 'pipe', 'pipe'],
		detached: true,
		env: { ...process.env, HOME: home },
	})
	daemon.stderr.on('data', (data) => process.stderr.write(`daemon stderr: ${data}`))
	return daemon
}

// One tap: record every datagram that lands on a port, then forward it unchanged.
function openTap({ bindPort, forwardPort, direction, ledger }) {
	const socket = dgram.createSocket('udp4')
	socket.on('message', (buffer) => {
		const entry = { direction, at: Date.now() }
		try {
			const message = decodeMessage(buffer)
			entry.address = message.address
			entry.args = message.args
			entry.tags = typeTagsOf(buffer)
		} catch (error) {
			entry.address = '<unparsed>'
			entry.args = [String(error && error.message)]
		}
		ledger.push(entry)
		socket.send(buffer, forwardPort, '127.0.0.1')
	})
	return bind(socket, bindPort).then(() => socket)
}

async function bootWireDaemon(home) {
	const daemon = spawnRealDaemon(home)
	const ports = await readDaemonPorts(daemon)
	const ledger = []

	// The extension's own ports: its receiver binds listenPort, its send queue targets sendPort.
	const listenPort = await freePort()
	const sendPort = await freePort()
	const pushTap = await openTap({
		bindPort: ports.guiListenToServerPort,
		forwardPort: listenPort,
		direction: 'push',
		ledger,
	})
	const sendTap = await openTap({
		bindPort: sendPort,
		forwardPort: ports.serverSendToGuiPort,
		direction: 'send',
		ledger,
	})
	const injectionSocket = dgram.createSocket('udp4')
	await bind(injectionSocket, 0)

	const waitFor = async (predicate, description, since = 0, timeoutMs = 15000) => {
		const deadline = Date.now() + timeoutMs
		while (Date.now() < deadline) {
			const hit = ledger.slice(since).find(predicate)
			if (hit) return hit
			await new Promise((resolve) => setTimeout(resolve, 25))
		}
		throw new Error(`timed out after ${timeoutMs}ms waiting for ${description}`)
	}

	const wire = {
		ports,
		home,
		listenPort,
		sendPort,
		ledger,
		mark: () => ledger.length,
		since: (mark) => ledger.slice(mark),
		sendsSince: (mark) => ledger.slice(mark).filter((entry) => entry.direction === 'send'),
		pushesSince: (mark) => ledger.slice(mark).filter((entry) => entry.direction === 'push'),
		waitFor,
		// Ping the spider until it answers /ack: before the runtime is up its send port is not
		// bound yet and every run would be dropped in silence.
		waitForSpider: async () => {
			const mark = ledger.length
			const ping = setInterval(() => {
				injectionSocket.send(
					encodeMessage('/ping', [ports.token, 'wire-battery']),
					ports.serverSendToGuiPort,
					'127.0.0.1',
				)
			}, PING_INTERVAL_MS)
			try {
				await waitFor(
					(entry) => entry.address === '/ack',
					'the real spider to answer /ack',
					mark,
					SPIDER_READY_TIMEOUT_MS,
				)
			} finally {
				clearInterval(ping)
			}
		},
		// A push the 5.0 server tree never emits (its spider has no /use-bpm site, unlike the
		// GUI contract the extension's session-tempo input follows). Delivered and recorded as a
		// daemon push so a scenario can exercise a label with both tempo inputs known.
		push: (address, args) => {
			ledger.push({ direction: 'push', address, args, tags: '', at: Date.now(), injected: true })
			injectionSocket.send(encodeMessage(address, args), listenPort, '127.0.0.1')
		},
		// Read-only proof that the extension's receiver bound the reply port, so a push cannot be
		// lost to a bind that has not happened yet (and polling never steals the port).
		replyPortBound: () => boundUdpPorts().includes(listenPort),
		close: async () => {
			pushTap.close()
			sendTap.close()
			injectionSocket.close()
			await stopDaemon(daemon, ports)
		},
	}
	return wire
}

// The local UDP ports this kernel has a bound socket for (/proc/net/udp lists local_address as
// hexIP:hexPort). A push path is only trustworthy once the extension's receiver is in here.
function boundUdpPorts() {
	try {
		return fs
			.readFileSync('/proc/net/udp', 'utf8')
			.split('\n')
			.slice(1)
			.map((line) => line.trim().split(/\s+/)[1])
			.filter(Boolean)
			.map((address) => parseInt(address.split(':')[1], 16))
			.filter((port) => Number.isInteger(port))
	} catch {
		return []
	}
}

// The daemon's own exit route (spider-server.rb:354-362): it stops its children and leaves.
// SIGKILL to the process group is the fallback for a daemon that stopped listening.
async function stopDaemon(daemon, ports) {
	if (daemon.exitCode !== null || daemon.signalCode !== null) return
	const exited = new Promise((resolve) => daemon.once('exit', resolve))
	const socket = dgram.createSocket('udp4')
	await new Promise((resolve) => {
		socket.send(encodeMessage('/daemon/exit', [ports.token]), ports.daemonPort, '127.0.0.1', resolve)
	})
	socket.close()
	const timeout = new Promise((resolve) => setTimeout(resolve, DAEMON_EXIT_TIMEOUT_MS))
	await Promise.race([exited, timeout])
	if (daemon.exitCode !== null || daemon.signalCode !== null) return
	try {
		process.kill(-daemon.pid, 'SIGKILL')
	} catch {
		daemon.kill('SIGKILL')
	}
}

// The extension resolves its daemon launcher from sonicPiRootDirectory and runs it with
// ruby.interpreter.commandPath, so the "daemon" it boots is this reporter: it prints the tapped
// ports line and stays alive. The real daemon was booted by the battery already.
function writeExtensionLauncher(rootPath, { ports, listenPort, sendPort }) {
	const launcherPath = path.join(rootPath, 'app', 'server', 'ruby', 'bin', 'daemon.rb')
	fs.mkdirSync(path.dirname(launcherPath), { recursive: true })
	const pidFile = path.join(rootPath, 'launcher.pid')
	const line = [
		ports.daemonPort,
		listenPort,
		sendPort,
		4560,
		ports.oscCuesPort,
		ports.token,
	].join(' ')
	fs.writeFileSync(
		launcherPath,
		[
			'#!/usr/bin/env node',
			`const line = ${JSON.stringify(line)}`,
			`require('fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid))`,
			'process.stdout.write(line + "\\n")',
			'setInterval(() => {}, 1 << 30)',
			'',
		].join('\n'),
	)
	return { rootPath, launcherPath, pidFile }
}

function stopExtensionLauncher(pidFile) {
	let pid
	try {
		pid = Number(fs.readFileSync(pidFile, 'utf8'))
	} catch {
		return
	}
	if (Number.isInteger(pid) && pid > 0) {
		try {
			process.kill(pid, 'SIGKILL')
		} catch {
			// already gone
		}
	}
}

module.exports = {
	WireSkip,
	bootWireDaemon,
	missingPrerequisite,
	stopExtensionLauncher,
	writeExtensionLauncher,
}
