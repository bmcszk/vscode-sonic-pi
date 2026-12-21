// Wave D: the test-suite reliability batch (10 findings). Single worker; the wire-wait
// bean (rdw1) follows it, the P3 cleanup follows both.
const output = await runs.run('p2-test-reliability', {
	key: 'p2-test-reliability',
	label: 'P2 test reliability batch',
	agent: 'worker',
	cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-test-reliability',
	task:
		'CODER CONTRACT - bean "Task (P2): test-suite reliability batch (10 audit findings)" (sonic-pi-4tgt). ' +
		'Branch: fix/test-reliability (stacked on dev4 tip f0fa60a). FIRST run: git branch --show-current AND git log --oneline -1; STOP and report if anything else. Work ONLY inside your cwd worktree. ' +
		'BOOTSTRAP: node_modules is wired; run `npm run build` once before the first gate run (and REBUILD after any src change before running suites - node test/run-unit.js does not build). ' +
		'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-4tgt, then read it - the ten numbered findings with file:line evidence are your scope, plus the wave-note pointing at the closed mixer bean for the derived-amount assertion style; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md (its Unit tests section is the standard). ' +
		'SCOPE (all ten items, red-first where the item adds a failing test; the FakeOsc dedupe is mechanical): ' +
		'(1) setLinkBpm GATE feedback test - capture showInformationMessage in the harness, dispatch through getCommandHandlers asserting message + no input + no send; ' +
		'(2) DELETE the hand-filling codelens-whole-file-eval test 1; add stopcell-eval-workspace tests: eval + captured keys -> per-cell stop; eval + empty pending -> stopCell returns false, no send; ' +
		'(3) mixer-panel clamp cases (0.1/10/0.25) + new senders.test.js (real osc-js, gainToDriveAmount + float tag, ~4 lines); ' +
		'(4) per-block-split + stopcell-eval tests get given/when/then markers; daemon-liveness FakeOscSender errorHandlers per-instance (no prototype sharing); ' +
		'(5) statusbar non-reentrancy test try/finally; codelens-single-provider per-test activation reset; ' +
		'(6) extract test/unit/helpers/fake-osc.js from the most complete FakeOsc variant; mechanical dedupe across the 16 copies - behavior-neutral, battery green after; ' +
		'(7) boot-failure real-spawn modes: error (nonexistent interpreter) + exit(1) launcher with REAL spawn; keep the stub only for silent; ' +
		'(8) per-block-split asserts EXACTLY ONE stop-all (not stopIdx < runCodeIndices[0]); ' +
		'(9) run-unit.js meta-test: temp dir + an exiting-1 suite asserting exit 1 + the named culprit line (a *.bak suite must not silently drop out of the glob); ' +
		'(10) safeMode prefix on per-block runs: one test with config.safeMode = true asserting every block payload carries the prefix and the padding interplay holds. ' +
		'NOTE on item 2: the current wire battery mute scenario is covered by a SEPARATE bean (Bug P2: wire battery mute scenario waits for an eval workspace that per-block runs never announce) - do NOT change test/e2e/wire.js in this batch; note in your report if item 2 touches the same underlying stopcell seam. ' +
		'BATCHING: land each item or small group as its own commit with gates green between (build + targeted suites + full battery at each commit); the FakeOsc dedupe LAST (it touches 16 files). ' +
		'HARD RULES (binding): TDD RED-first where a test is added or an assertion strengthened - capture the failing run dated BEFORE the fix goes green. No lint suppressions, no deleted assertions (item 2 deletes ONE test whose coverage is REPLACED by stronger tests - record the reason in the commit), no weakened budgets; comments none by default. ' +
		'Do NOT edit .beans/, no tracker commands (PARENT closes beans), do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, protected docs. git reset forbidden; no force push; no amend; do NOT push. ' +
		'GATES per commit: npx tsc; node test/run-unit.js (62 suites green - battery does not lint, run `npm run lint` + `npm run format:check` at least at the final commit and whenever src/ changes); wc -l budgets (main.ts ~980, extension.ts ~990 - keep <= 1000). ' +
		'Commits carry trailer: Refs: "Task (P2): test-suite reliability batch (10 audit findings)". ' +
		'REPORT: per-item red/green excerpts, files, gate results, final line TASK-DONE.',
})
return output.output
