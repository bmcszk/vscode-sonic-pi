// Wave B of the audit remediation epic: the six remaining P1s.
// Runs parallel to wave A (disjoint worktrees). The parent verifies every
// branch, stacks it on the wave-A dev4 tip and pushes. Workers never push.
const lanes = await runs.all([
	{
		key: 'p1-cue-socket',
		label: 'P1 cue socket leak',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-cue-socket',
		task:
			'CODER CONTRACT - bean "Bug P1: CueBenchSender leaks a bound UDP socket per server start/restart" (sonic-pi-0o2n). ' +
			'Branch: fix/cue-socket-leak (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-0o2n, then read that file; ' +
			'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/ponytail/SKILL.md. ' +
			'ROOT CAUSE (verified): src/cue-bench.ts CueBenchSender constructor binds a UDP socket (dgram.createSocket + bind) and nothing ever closes it; ' +
			'src/source-runner/main.ts (~line 429 and ~566) overwrite this.cueBenchSender without disposing the old one - one leaked bound socket per ' +
			'server generation, per restart, per window. ' +
			'FIX (per bean body): add close() to CueBenchSender (socket.close(), settle pending sends with an error), call it before every reassignment ' +
			'and on server stop. ' +
			'RED-FIRST: extend test/unit/cue-bench.test.js (and/or the main lifecycle suite that owns server start/stop) - "two server generations in one ' +
			'Main leave exactly one bound cue socket" and "close settles pending sends with an error"; show the failure, then fix. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/source-runner/main.ts must stay <= 1000. ' +
			'Commit with trailer: Refs: "Bug P1: CueBenchSender leaks a bound UDP socket per server start/restart". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-lsp-crash',
		label: 'P1 LSP crash paths',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-lsp-crash',
		task:
			'CODER CONTRACT - bean "Bug P1: LSP client crashes the extension host on malformed frames and spawn errors" (sonic-pi-qavv). ' +
			'Branch: fix/lsp-crash-paths (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-qavv, then read that file; ' +
			'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/ponytail/SKILL.md. ' +
			'ROOT CAUSE (verified): src/lsp/client.ts ~line 205 JSON.parse(body) is unguarded inside a stream data handler - a malformed or truncated ' +
			'frame throws synchronously out of the listener and the extension host crashes; ~lines 116-121 have no server.on("error") handler - a spawn ' +
			'error (ENOENT/EACCES, binary vanished between discovery and spawn) is an unhandled "error" event and crashes the host before the 5s ' +
			'handshake timeout can reject. ' +
			'FIX (per bean body): try/catch around the parse (one log line, return) and server.on("error", ...) routed to the existing onServerExit ' +
			'cleanup. ' +
			'RED-FIRST: extend test/unit/lsp-client.test.js - "a malformed/truncated LSP frame does not throw out of the handler (client logs + survives)" ' +
			'and "a spawn error triggers the exit cleanup instead of an unhandled event"; show the failures, then fix. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); npm run format:check. ' +
			'Commit with trailer: Refs: "Bug P1: LSP client crashes the extension host on malformed frames and spawn errors". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-didopen-bg',
		label: 'P1 didOpen background docs',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-didopen-bg',
		task:
			'CODER CONTRACT - bean "Bug P1: LSP didOpen covers only visible editors - background tabs get null hover" (sonic-pi-s45n). ' +
			'Branch: fix/didopen-background (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-s45n, then read that file; ' +
			'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/typescript/SKILL.md. ' +
			'ROOT CAUSE (verified): the only didOpen owner is the diagnostics controller (src/lsp/diagnostics.ts ~line 96, sendNotification ~124), which ' +
			'replays vscode.window.visibleTextEditors from src/source-runner/extension.ts ~lines 602-604. Documents open in background tabs are in ' +
			'workspace.textDocuments but never announced; hover/definition against them returns null (probe evidence in the bean). ' +
			'FIX (per bean body): replay over vscode.workspace.textDocuments (not visibleTextEditors) in the onLspClientReady loop - one token change; ' +
			'both controllers share the client. ALSO sweep already-open documents after registering the listener (activation via onLanguage:sonic-pi ' +
			'means the open event already passed; see src/lsp/shared-client.ts ~88-92). ' +
			'RED-FIRST: unit tests - "activating with a pre-opened document triggers didOpen" and "a background (non-visible) document gets didOpen"; ' +
			'use the existing diagnostics/LSP unit suite seams; show the failures, then fix. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/source-runner/extension.ts must stay <= 1000. ' +
			'Commit with trailer: Refs: "Bug P1: LSP didOpen covers only visible editors - background tabs get null hover". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-midi-name',
		label: 'P1 MIDI port name',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-midi-name',
		task:
			'CODER CONTRACT - bean "Bug P1: MIDI port enable/disable sends an index where the daemon expects a port name" (sonic-pi-ve7l). ' +
			'Branch: fix/midi-name (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-ve7l, then read that file - ' +
			'it cites the upstream daemon source; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/typescript/SKILL.md. ' +
			'ROOT CAUSE (verified against upstream): src/device-ports.ts ~line 130 sends midiPortEnable(picked.port, portIndexFor(items, picked), on) - a ' +
			'numeric index. Upstream /usr/lib/sonic-pi/app/server/ruby/midi_api.rb line 121 does port = port.to_s, so the index becomes the port NAME ' +
			'"2"; no real port is named "2", so enable/disable mutes nothing and pollutes the daemon disabled-ports record. ' +
			'FIX (per bean body): carry the port display name through PortPickerItem (it is already parsed in parseDevicePairs) and send THAT; ' +
			'delete portIndexFor (~lines 135-136); update the pickMidiPortForTest seam (src/source-runner/extension.ts ~lines 246-253) and the midi / ' +
			'device-pickers tests. ' +
			'RED-FIRST: unit test asserting the captured /midi-port-enable OSC args carry the port NAME string, not an index (midi.test.js or ' +
			'device-pickers.test.js); show the failure, then fix. Do NOT require a live daemon - assert at the senders/OSC-capture seam; the live toggle ' +
			'is verified by the PARENT on the real daemon after merge. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/source-runner/extension.ts must stay <= 1000. ' +
			'Commit with trailer: Refs: "Bug P1: MIDI port enable/disable sends an index where the daemon expects a port name". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-notebook-flash',
		label: 'P1 notebook flash gate',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-notebook-flash',
		task:
			'CODER CONTRACT - bean "Bug P1: notebook-run line highlight dead - \'eval\' gate rejects cell-URI workspaces" (sonic-pi-q6n7). ' +
			'Branch: fix/notebook-flash (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-q6n7, then read that file; ' +
			'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/typescript/SKILL.md. ' +
			'ROOT CAUSE (verified): notebook runs send workspace = joined cell-URI keys (src/notebook.ts ~lines 425-442; getKey(cell) = ' +
			'cell.document.uri.toString()); the daemon echoes that workspace on /flash. But src/playing-lines.ts ~line 151 isPaintable and ' +
			'src/cell-flash-map.ts ~lines 130/143 flashPaintFor both gate on workspace === "eval" - a notebook flash is rejected before the cell map ' +
			'is consulted. dev4 added the cell map (commit cd03cbb) but the eval gate blocks it - an incomplete feature of this range, not a master ' +
			'regression. ' +
			'FIX (per bean body): let a workspace whose parts are tracked cell keys paint: pass the active document URI directly when the map is ' +
			'tracking (skip the dock), and widen isPaintable/flashedCellKey to accept those workspaces. ' +
			'RED-FIRST: unit test using the REAL joined cell-URI workspace shape (current tests call flashPaintFor(..., "eval", "cell-a", 2) - a shape ' +
			'production never produces): a /flash with a joined cell-URI workspace paints in the owning cell editor; show the failure, then fix. ' +
			'Keep the per-cell playing indicator flip on run end working (existing notebook tests stay green). ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); npm run format:check. ' +
			'Commit with trailer: Refs: "Bug P1: notebook-run line highlight dead - \'eval\' gate rejects cell-URI workspaces". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-lsp-wiring',
		label: 'P1 LSP feature wiring',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-lsp-wiring',
		task:
			'CODER CONTRACT - bean "Bug P1: ruby-lsp hover + go-to-definition are dead code (never registered)" (sonic-pi-x92r). ' +
			'Branch: fix/lsp-wiring (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-x92r, then read that file; ' +
			'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/typescript/SKILL.md. ' +
			'ROOT CAUSE (verified by grep): src/lsp/hover.ts ~line 117 defines registerLspLanguageFeatures; grep src/ shows ONLY the definition. ' +
			'src/source-runner/extension.ts ~line 450 wires only registerLspDiagnostics; src/extension.ts ~line 79 registers only the static ' +
			'HoverProvider. CHANGELOG and the rubyLsp.enabled setting advertise hover + go-to-definition - the advertised feature does not exist at ' +
			'runtime. ' +
			'FIX (per bean body): call registerLspLanguageFeatures(context) from activate() - one line of wiring plus its test. ' +
			'RED-FIRST: unit test "activate() wires the hover/definition providers through the LSP client" - use the existing activation/hover test ' +
			'seam (test/unit/lsp-hover.test.js already exercises registerLspLanguageFeatures directly; assert the activate path now calls it); show ' +
			'the failure, then fix. Do NOT spawn ruby servers - the live hover AC is verified by the PARENT on the real daemon after merge. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/extension.ts must stay <= 1000. ' +
			'Commit with trailer: Refs: "Bug P1: ruby-lsp hover + go-to-definition are dead code (never registered)". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
])
return lanes.map((r) => r.output)
