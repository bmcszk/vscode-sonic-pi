// Wave E: the last two lanes, disjoint files. rdw1 fixes the wire mute wait;
// 8wxu is the P3 cleanup batch. The parent verifies, merges, and pushes dev4.
const outputs = await runs.all([
	{
		key: 'p2-wire-wait',
		label: 'P2 wire mute wait',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-wire-wait',
		task:
			'CODER CONTRACT - bean "Bug P2: wire battery mute scenario waits for an eval workspace that per-block runs never announce" (sonic-pi-rdw1). ' +
			'Branch: fix/wire-mute-wait (stacked on dev4 tip 17840aa). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report if anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is wired; run `npm run build` once before gate runs. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-rdw1, then read it; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md. ' +
			'ROOT CAUSE (parent-verified by probe /tmp/diag-runstarted.js on the real daemon): a two-block whole-file run via scriptRunEnsuresServer announces ONLY per-block cell-key workspaces on /run/started ("file://0:live_loop :a do..." job 0, "file://5:live_loop :b do..." job 1) - no eval workspace ever appears for this run shape. The mute scenario in test/e2e/wire.js waits for args[1] === "eval", so its wait satisfies from the wrong ledger entry even though the mute behavior itself is real. ' +
			'FIX (per bean body): the mute scenario waits for the per-block cell-key workspace shape (args[1] startsWith "file://") and identifies block A\'s job from the matching run/started; negative check: with the correct wait, an injected fake /run/started("eval") no longer satisfies the scenario. ' +
			'RED-FIRST: run node test/e2e/wire.js and show the scenario passing via the wrong wait is not evidence - instead capture the diag: write a small probe (or reuse the parent shape above) printing every /run/started during the mute scenario to prove the wait binds to the actual run; then change the wait and show the scenario still passes 5/5 with the corrected binding. ' +
			'HARD RULES (binding): the red-first evidence here is the diagnostic proving the current wait binds to the wrong entry, dated before the fix. No lint suppressions; comments none by default. Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, protected docs, or ANY src/ file. git reset forbidden; no force push; no amend; do NOT push. ' +
			'GATES: node test/e2e/wire.js (5/5 on the real daemon); npm test; npm run test:integration (43+ passing). ' +
			'Commit with trailer: Refs: "Bug P2: wire battery mute scenario waits for an eval workspace that per-block runs never announce". ' +
			'REPORT: the diagnostic excerpt, the negative check, files, gates, final line TASK-DONE.',
	},
	{
		key: 'p3-cleanup',
		label: 'P3 cleanup batch',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-cleanup',
		task:
			'CODER CONTRACT - bean "Task (P3): cleanup batch - coding-rules + ponytail findings (no behavior change)" (sonic-pi-8wxu). ' +
			'Branch: fix/p3-cleanup (stacked on dev4 tip 17840aa). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report if anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: node_modules is wired; run `npm run build` once before gate runs (and after any src change before running suites). ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-8wxu, then read it - the findings list with file:line anchors is your scope; NOTE: the tree has moved since the audit - several anchors have shifted or their subjects already landed (e.g. the notebook highlight fix touched flashTargetFor; the didOpen fix touched shared-client; the runner-hygiene batch deleted main.ts dead code and onReplyPortTaken; the UI batch touched HoverProvider and hover.ts). For each finding: VERIFY it still exists on this base before acting; SKIP and note findings already resolved by merged beans; adjust anchors to the current tree. ' +
			'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; (3) /home/blaze/.agents/skills/ponytail/SKILL.md (smallest complete change). ' +
			'SCOPE: the bean body findings that still apply - narration/comment deletions, dead exports (delete with a grep proving zero callers), the docs-browser filterDocsEntries prefix-match bug (delete or fix - decide by the ponytail rule), the duplicate NullLspClient (export one), run-on-save extra exports, completionItems preamble helper, port-holder argv[0] basename match (keep receiver-recovery green), the wire-format/DUMMY_BUNDLE_GEMFILE comment swap, the flat conditional type, the link-label one-line wrapper inline, the separator/description and BARE_SYMBOL \'i\' flag drops, init-file seed comment trim, the cue-inspector/cue-store registry dedupe (~25 lines deletable by delegating to the store), the shared DecoratableEditor type, confirmThenReopenAudioDevice confirm export, sendTestCue connect timeout arm. BEHAVIOR-NEUTRAL: existing tests stay green without edits, or the edit is recorded with the reason. ' +
			'BATCHING: comments in one or two commits; dead exports in one; each structural simplification its own commit. ' +
			'HARD RULES (binding): no behavior change; no lint suppressions; no deleted assertions; comments none by default (deleting narration is the point). Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, protected docs. git reset forbidden; no force push; no amend; do NOT push. ' +
			'GATES per commit: npx tsc; node test/run-unit.js (63 suites); npm run lint; npm run format:check; budgets (all files <= 1000); final commit: npm test + node test/e2e/wire.js (5/5). ' +
			'Commits carry trailer: Refs: "Task (P3): cleanup batch - coding-rules + ponytail findings (no behavior change)". ' +
			'REPORT: per-finding status (applied / already-resolved-by / skipped-with-reason), files, gate results, final line TASK-DONE.',
	},
])
return outputs.map((r) => r.output)
