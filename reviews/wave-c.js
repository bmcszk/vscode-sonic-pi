// Wave C: the three unblocked P2 batches, stacked on the merged wave-A+B tip.
// The runner-hygiene lane also owns the parent's extension.ts budget relief.
const outputs = await runs.all([
	{
		key: 'p2-lsp-correctness',
		label: 'P2 LSP correctness batch',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-lsp-correctness',
		task:
			'CODER CONTRACT - bean "Task (P2): LSP client correctness batch - reply ids, error replies, spawn classification" (sonic-pi-j17f). ' +
			'Branch: fix/lsp-correctness (stacked on dev4 tip 7a504e6). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report ' +
			'if anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is wired; run `npm run build` once before the first gate run. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-j17f, then read it - the six ' +
			'numbered findings with file:line evidence are your scope; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md. ' +
			'SCOPE (all six items): (1) replies matched by id, not arrival order ({id, resolve} stored, dispatch on message.id, delete on timeout); ' +
			'(2) JSON-RPC {id, error} replies must NOT resolve as results - resolve undefined + one log line; (3) lastStderr resets per spawn, classify on ' +
			'stream close, not a fixed 25ms drain race; (4) per-spawn ready signal - settleCapability idempotent on client identity so a first-spawn crash ' +
			'before handshake cannot leave capability stuck at starting forever; (5) read the initialize result capabilities (diagnosticProvider, ' +
			'textDocumentSync), log once when absent; (6) version guard in diagnostics after the await - capture the version, return if changed. ' +
			'RED-FIRST per item where a unit can reach it (extend test/unit/lsp-client.test.js, test/unit/lsp-shared-client.test.js and the diagnostics ' +
			'suite seams); batch related items into small commits, each with its red evidence dated in the report. ' +
			'HARD RULES (binding): TDD RED-first. No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks ' +
			'beyond the real injection seams. Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, ' +
			'lint config, .githooks, protected docs. git reset forbidden; no force push; no amend; do NOT push. ' +
			'KNOWN BASE ISSUE (do not fix, do not report as yours): `npm run lint` on the base tip fails with src/source-runner/extension.ts at 1002 lines ' +
			'(max 1000) - the parent owns that budget relief in the parallel runner-hygiene lane. YOUR lint gate is: `npx eslint src/lsp src/source-runner` ' +
			'must be clean for the files YOU touch; record that the full-lint failure is the known base issue. ' +
			'GATES: node test/run-unit.js (full battery green EXCEPT the known lint step - run the battery via the individual suites if the runner ' +
			'invokes lint: node test/run-unit.js runs suites only, so use it directly); npx tsc; npm run format:check. ' +
			'Commits carry trailer: Refs: "Task (P2): LSP client correctness batch - reply ids, error replies, spawn classification". ' +
			'REPORT: per-item red/green excerpts, files, gate results, final line TASK-DONE.',
	},
	{
		key: 'p2-ui-batch',
		label: 'P2 UI correctness batch',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-ui-batch',
		task:
			'CODER CONTRACT - bean "Task (P2): UI correctness batch (13 audit findings, not item 13)" (sonic-pi-84kg). ' +
			'Branch: fix/ui-correctness (stacked on dev4 tip 7a504e6). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report if ' +
			'anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is wired; run `npm run build` once before the first gate run. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-84kg, then read it - the ' +
			'numbered findings with file:line evidence are your scope; NOTE the bean wave-note: item 13 (boot sweep for already-open documents) is OWNED by ' +
			'the didOpen bean and already landed - verify it exists, do not reimplement; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md. ' +
			'SCOPE (items 1-12 of the bean body, each with its red-first unit test): notebook stop scope (single working copy; session stop only when the ' +
			'cell belongs to none), notebook interrupt ends only stopped executions, live-loop-scope end(name, jobid) matches the job, statusbar clears the ' +
			'tempo/link state in the not-running branch, empty-device-state surfaces a message, docs preview surfaces "needs a running server" when the ' +
			'server stopped between picker steps, badges repaint on document edits (onDidChangeTextDocument + header-line decoration range), lensTitle ' +
			'"Load def" only for single top-level definitions, mixer volume rejects out-of-range while drive clamps and names it in the prompt, audio ' +
			'device restart warning gated on isRunning, lsp hover builds a real vscode.MarkdownString, HoverProvider returns null when getWordRangeAtPosition ' +
			'is undefined. ' +
			'RED-FIRST per item; batch into small commits (grouped by file) with red evidence dated per batch in the report. ' +
			'HARD RULES (binding): TDD RED-first. No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks ' +
			'beyond the real injection seams. Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, ' +
			'lint config, .githooks, protected docs. git reset forbidden; no force push; no amend; do NOT push. ' +
			'KNOWN BASE ISSUE (do not fix, do not report as yours): `npm run lint` on the base tip fails with src/source-runner/extension.ts at 1002 lines ' +
			'(max 1000) - parent-owned budget relief in the parallel runner-hygiene lane. YOUR lint gate: `npx eslint` clean for the files YOU touch ' +
			'(src/notebook.ts, src/live-loop-scope.ts, src/statusbar.ts, src/device-ports.ts, src/docs-browser.ts, src/extension.ts, ' +
			'src/live-loop-badges.ts, src/codelenses.ts, src/mixer-panel.ts, src/audio-device-picker.ts, src/lsp/hover.ts, src/HoverProvider.ts and their ' +
			'tests); record the full-lint failure as the known base issue. ' +
			'GATES: node test/run-unit.js (suites only, full battery green); npx tsc; npm run format:check. ' +
			'Commits carry trailer: Refs: "Task (P2): UI correctness batch (13 audit findings, not item 13)". ' +
			'REPORT: per-item red/green excerpts, files, gate results, final line TASK-DONE.',
	},
	{
		key: 'p2-runner-hygiene',
		label: 'P2 runner hygiene batch',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-runner-hygiene',
		task:
			'CODER CONTRACT - bean "Task (P2): runner hygiene batch - dead flags, keepalives, socket reuse, output pane" (sonic-pi-4o8m). ' +
			'Branch: fix/runner-hygiene (stacked on dev4 tip 7a504e6). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report if ' +
			'anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is wired; run `npm run build` once before the first gate run. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-4o8m, then read it - the six ' +
			'numbered findings with file:line evidence are your scope; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md. ' +
			'SCOPE (all six items): (1) dead daemonExitRequested field + interface entry + assignments - delete it (consumeShutdownReport is the real ' +
			'guard; prove zero readers by grep); (2) keepalive timer + sender socket torn down at the top of stopServer and in reportDaemonRetired; add ' +
			'OscSender.dispose() and call it where senders are dropped; (3) DELETE Main.onReplyPortTaken (byte-for-byte duplicate of osc-handlers.ts ' +
			'registration with no caller - prove by grep); (4) the receiver OSC socket leaks on restart/takeover: return the osc instance from ' +
			'registerOscHandlers, store it on Main, osc.close() before re-opening (a re-bind with exclusive:true hits our OWN socket today; ' +
			'receiver-recovery.test.js passes only because FakeOsc.open() is a no-op - make the test catch this shape); (5) initializeOutputChannels must ' +
			'not .show() both channels at activation - drop the .show() calls (or gate on first boot); (6) delete the four never-read port fields ' +
			'(serverListenToGuiPort, scsynthPort, scsynthSendPort, serverSendToGuiPort). ' +
			'PARENT BUDGET CLAUSE (binding): the merged dev4 tip has src/source-runner/extension.ts at 1002 lines (max 1000) - a parent-owned overage your ' +
			'lane must relieve: bring src/source-runner/extension.ts to <=1000 lines by deleting narration comment lines and blank-line padding ONLY ' +
			'(no behavior change, no assertion/comment that carries a decision); your full `npm run lint` must be GREEN including this budget. ' +
			'RED-FIRST where a test can reach it (keepalive teardown, socket close-before-rebind, channel show); the pure deletions prove zero callers by ' +
			'grep in the report. ' +
			'HARD RULES (binding): TDD RED-first. No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks ' +
			'beyond the real injection seams. Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, ' +
			'lint config, .githooks, protected docs. git reset forbidden; no force push; no amend; do NOT push. ' +
			'GATES: node test/run-unit.js (full battery green); npm run lint (FULL, 0 issues - your lane owns the budget relief); npx tsc; ' +
			'npm run format:check; wc -l src/source-runner/main.ts <= 1000 AND src/source-runner/extension.ts <= 1000. ' +
			'Commits carry trailer: Refs: "Task (P2): runner hygiene batch - dead flags, keepalives, socket reuse, output pane". ' +
			'REPORT: per-item red/green excerpts + grep proofs, files, gate results, final line TASK-DONE.',
	},
])
return outputs.map((r) => r.output)
