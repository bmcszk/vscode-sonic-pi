// Micro-lane: the wire-vscode harness gap from the didOpen fix (one-file, quick gates).
const output = await runs.run('p1-wire-vscode', {
	key: 'p1-wire-vscode',
	label: 'P1 wire vscode stub',
	agent: 'worker',
	cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-wire-vscode',
	task:
		'CODER CONTRACT - bean "Bug P1: e2e wire harness fake vscode.workspace lacks textDocuments - didOpen fix crashes activation in the wire battery" (sonic-pi-ehgu). ' +
		'Branch: fix/wire-vscode-textdocuments (stacked on dev4 tip 7a504e6). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report if anything else. Work ONLY inside your cwd worktree. ' +
		'BOOTSTRAP: node_modules is wired; run `npm run build` once before gate runs. ' +
		'Read fully before editing: /home/blaze/.pi/agent/skills/coding-rules/SKILL.md. ' +
		'ROOT CAUSE (parent-verified): ensureLspClient (src/lsp/shared-client.ts) now iterates vscode.workspace.textDocuments; the e2e harness fake vscode.workspace in test/e2e/wire-vscode.js lacks the field, so activation throws "TypeError: vscode.workspace.textDocuments is not iterable" and the wire battery fails. ' +
		'FIX (per bean body): add textDocuments: [] to the fake workspace in test/e2e/wire-vscode.js (the same stub shape the didopen worker applied to 8 unit suites); then grep test/ for OTHER fake vscode.workspace objects that could reach ensureLspClient and lack the field, and patch those too (integration harness fakes included if they activate the extension). ' +
		'RED-FIRST: run node test/e2e/wire.js BEFORE the fix on your branch, capture the TypeError failure; after the fix it must pass. ' +
		'HARD RULES (binding): TDD RED-first (the red evidence here is the failing wire battery). No lint suppressions, no deleted assertions; comments none by default. Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, protected docs. git reset forbidden; no force push; no amend; do NOT push. ' +
		'KNOWN BASE ISSUE (do not fix): full `npm run lint` fails on the base tip with src/source-runner/extension.ts at 1002 lines (max 1000) - parent-owned budget relief in the parallel runner-hygiene lane; your lint gate is `npx eslint test/e2e` clean plus the full-lint failure recorded as the known base issue. ' +
		'GATES: node test/e2e/wire.js (5/5 on the real daemon - the primary gate); npm run test:integration (43 passing); node test/run-unit.js (full battery); npx tsc; npm run format:check. ' +
		'Commit with trailer: Refs: "Bug P1: e2e wire harness fake vscode.workspace lacks textDocuments - didOpen fix crashes activation in the wire battery". ' +
		'REPORT: red excerpt (the TypeError), files changed, every gate result, final line TASK-DONE.',
})
return output.output
