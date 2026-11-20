const assert = require('assert')
const fs = require('fs')
const vscode = require('vscode')
const host = require('../harness/host')

const APP_TOKEN = 700123

function runner() {
	return host.extensionModule('source-runner/extension.js')
}

suite('Attach to a running Sonic Pi app', () => {
	let appDaemon
	let spider

	suiteSetup(async function () {
		const foreign = host.foreignSpider()
		if (foreign) {
			console.log(
				`attach suite skipped: a real Sonic Pi server is running on this machine (${foreign}), ` +
					'the /proc scan would find it instead of the stand-in',
			)
			this.skip()
		}
		await host.activateExtension()
		await host.updateSetting('connectionMode', 'auto')
		await host.updateSetting('launchSonicPiServerAutomatically', 'never')
		// The app's OSC ports: runs land on its spider-listen-to-gui port (the stand-in spider
		// binds it and records every request), keep-alives on its daemon-keep-alive port.
		appDaemon = await host.openOscReceiver()
		const sendPort = await host.freePort()
		const listenPort = await host.freePort()
		spider = host.spawnFakeSpider({
			sendPort,
			listenPort,
			token: APP_TOKEN,
		})
		// A user-run app's booter already wrote this; the adopting window reads the keep-alive
		// port and token from it because it has no child process of its own.
		host.writeDaemonLog({
			daemonPort: appDaemon.port,
			sendPort,
			guiListenPort: listenPort,
			token: APP_TOKEN,
		})
		await host.waitUntil(
			() => fs.readFileSync(`/proc/${spider.pid}/cmdline`, 'utf8').includes('spider-server.rb'),
			'the stand-in app to publish its spider-server.rb cmdline',
		)
		await host.spiderReady(sendPort)
	})

	suiteTeardown(() => {
		host.killPid(spider?.pid)
		appDaemon?.close()
	})

	test('the window adopts the app, keeps its daemon alive and plays into its session', async () => {
		const mark = host.mark()
		await vscode.commands.executeCommand('vscode-sonic-pi.startserver')
		// The adoption probe is async (a 1s UDP deadline): the command resolves before the route
		// is claimed, so the suite awaits the adoption's observable outcome, not the command.
		await host.waitUntil(
			() =>
				host
					.logLines('Sonic Pi Log')
					.some((line) => line.includes('Attaching to running Sonic Pi server')),
			'the window to adopt the running app',
		)
		assert.deepStrictEqual(host.boots(mark), [], 'attaching must not boot a second daemon')
		assert.strictEqual(runner().isReceiving(), true, 'the window owns the app reply port')
		// The adoption is gated on a live answer: the window asked the app's spider for /version
		// before it claimed the route (a /proc cmdline alone outlives the daemon that wrote it).
		const probe = host.spiderProbes().find((message) => message.address === '/version')
		assert.ok(probe, 'the window probed the route before adopting')
		assert.strictEqual(probe.args[0], APP_TOKEN, 'the probe carries the app token')

		// The app's kill switch stops the audio of a playing set without a keep-alive, so the
		// session survives only if the adopting window pings the daemon port it read from the log.
		await appDaemon.waitFor('/daemon/keep-alive', (message) => message.args[0] === APP_TOKEN, 2000)
		assert.ok(
			host
				.logLines('Sonic Pi Log')
				.some((line) => line.includes(`keep-alive goes to its port ${appDaemon.port}`)),
			'the adopted keep-alive route is reported in the Sonic Pi Log channel',
		)

		await vscode.commands.executeCommand('vscode-sonic-pi.runWithText', 'play :e4')
		// The run lands on the app's spider port, which the stand-in records with its probe log.
		await host.waitUntil(
			() =>
				host
					.spiderProbes()
					.some(
						(message) =>
							message.address === '/run-code' &&
							message.args[0] === APP_TOKEN &&
							String(message.args[1]).includes('play :e4'),
					),
			'the play to arrive at the app spider port',
		)
	})
})
