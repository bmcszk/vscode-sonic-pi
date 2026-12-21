// Wave B2: the mixer.test.js lie (FAIL lines while exiting 0, stale wave-2 assertions).
// Single worker, test-file only, disjoint from wave B. Parent verifies and merges.
const output = await runs.run('p1-mixer-test', {
	key: 'p1-mixer-test',
	label: 'P1 mixer test lie',
	agent: 'worker',
	cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/wt-fix-mixer-test',
	task:
		'CODER CONTRACT - bean "Bug P1: mixer.test.js asserts the pre-wave-2 drive wire shape and exits 0 while printing FAIL" (sonic-pi-yshs). ' +
		'Branch: fix/mixer-test-lie (stacked on dev4 tip b27aaee). FIRST run: git branch --show-current AND git log --oneline -1; ' +
		'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
		'BOOTSTRAP: node_modules is already wired in this worktree. Run `npm run build` once before your first gate run (unit suites require out/*.js). ' +
		'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-yshs, then read that file; ' +
		'(2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md. ' +
		'ROOT CAUSE (parent-verified): test/unit/mixer.test.js expects /mixer-drive args (token, 1.5, 1) with the RAW amp, but the wave-2 ' +
		'drive-honesty fix correctly sends the gain-derived drive amount (log(gain/0.25)/log(16) = 0.6462 for gain 1.5, float-tagged), matching ' +
		'upstream set_drive! semantics - proven by the e2e wire drive-echo scenario on the real daemon. The suite PRINTS "FAIL - setDrive emits ' +
		'/mixer-drive..." and "0.75 !== 2" yet EXITS 0: its failure accounting does not track these assertions. ' +
		'FIX (per bean body): (1) update the two setDrive assertions to the wave-2 wire shape - derived amount + float tag; read ' +
		'src/source-runner/senders.ts gainToDriveAmount for the exact derivation; (2) fix the suite failure accounting so any FAIL line forces ' +
		'exit 1 (same invariant test/run-unit.js enforces elsewhere). ' +
		'RED-FIRST: before fixing, run node --experimental-strip-types --test test/unit/mixer.test.js and capture the FAIL-but-exit-0 output; ' +
		'then update the assertions and the accounting; show both runs in your report. ' +
		'Also prove the accounting fix: temporarily break one OTHER assertion in a scratch copy of the suite (do not commit the scratch), run it, ' +
		'and confirm exit 1 - include that output. ' +
		'HARD RULES (binding): TDD RED-first - the failing observation is dated in your report before any fix. ' +
		'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default. ' +
		'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
		'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
		'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
		'Checkpoint commits (conventional messages), gates green between them. ' +
		'GATES (run all, record results): node test/run-unit.js (full battery; mixer.test.js must be green with ZERO FAIL lines in its output); ' +
		'npm run lint (0 issues); npx tsc (no errors); npm run format:check. ' +
		'Commit with trailer: Refs: "Bug P1: mixer.test.js asserts the pre-wave-2 drive wire shape and exits 0 while printing FAIL". ' +
		'REPORT: red output excerpt, scratch-copy exit-1 proof, files changed, every gate result, then the final line TASK-DONE.',
})
return output.output
