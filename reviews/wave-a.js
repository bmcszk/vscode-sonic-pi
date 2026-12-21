// Wave A of the audit remediation epic: the P0 + the two runner P1s.
// Each worker fixes its bean red-first in its own worktree branch. The parent
// verifies every branch, merges into dev4 and pushes. Workers never push.
const outputs = await runs.all([
	{
		key: 'p0-settings-drop',
		label: 'P0 settings drop',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/fix-settings-drop',
		task:
			'CODER CONTRACT - bean "Bug P0: whole-file per-block split drops settings lines - use_bpm 90 plays at 60" (sonic-pi-pv38). ' +
			'Branch: fix/settings-drop (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: this worktree has no node_modules yet (gitignored). Run `npm ci` in your cwd before the first gate run; it takes a few minutes. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-pv38, then read that file - ' +
			'its root-cause repro, fix direction and acceptance criteria are OPERATIVE; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; ' +
			'(3) /home/blaze/.agents/skills/ponytail/SKILL.md. ' +
			'ROOT CAUSE (orchestrator-verified by repro): wholeFileBlocks in src/source-runner/run-cells.ts drops SETTING_LINE matches ' +
			'(use_*/set_* lines) from blocks, so a leading "use_bpm 90" never reaches the daemon and the file plays at 60. ' +
			'FIX (follow the bean body direction): capture the leading settings region (SETTING_LINE matches plus blank/comment lines ' +
			'BEFORE the first playable block) and prefix the FIRST block payload with it, keeping pad arithmetic so every line of the ' +
			'first block stays file-absolute inside the combined payload. Read src/codelenses.ts (SETTING_LINE, blocksOf) and ' +
			'src/source-runner/run-cells.ts fully before editing. ' +
			'RED-FIRST: extend test/unit/per-block-split.test.js - new test "a whole-file run with leading settings carries them in the first block payload" ' +
			'asserting the captured run-code args include "use_bpm 90" AND flash line mapping stays file-absolute; run it, SHOW THE FAILURE, then fix. ' +
			'Also per bean AC: a file with ONLY settings and no playable block still sends the settings exactly once. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/source-runner/main.ts must stay <= 1000 (and src/source-runner/extension.ts <= 1000 if you touch it). ' +
			'Commit with trailer: Refs: "Bug P0: whole-file per-block split drops settings lines - use_bpm 90 plays at 60". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-double-pad',
		label: 'P1 double padding',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/fix-double-pad',
		task:
			'CODER CONTRACT - bean "Bug P1: double line-padding on whole-file per-block runs shifts every flash/error line" (sonic-pi-6irz). ' +
			'Branch: fix/double-padding (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: this worktree has no node_modules yet (gitignored). Run `npm ci` in your cwd before the first gate run; it takes a few minutes. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-6irz, then read that file - ' +
			'its root-cause analysis and acceptance criteria are OPERATIVE; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; ' +
			'(3) /home/blaze/.agents/skills/ponytail/SKILL.md. ' +
			'ROOT CAUSE (orchestrator-verified): wholeFileBlocks in src/source-runner/run-cells.ts (~line 48) builds paddedCode with a block.line repeat ' +
			'of comment pad lines, AND the whole-file branch in src/source-runner/main.ts (~line 777) passes block.line as the offset to this.runCode, ' +
			'whose offset branch pads AGAIN (~line 781). The daemon derives line numbers from the Ruby source (eval firstline) - padding IS the offset - ' +
			'so every flash/error/scope line for multi-block files is shifted by block.line. ' +
			'FIX: in the whole-file branch call this.runCode(block.paddedCode, 0, [block.cellKey], ...) - padding stays in run-cells.ts, the second ' +
			'offset goes. ALSO read src/source-runner/extension.ts runFileCode (~lines 391-408) and fix the same shape there if it passes an offset too. ' +
			'RED-FIRST: extend test/unit/per-block-split.test.js - new test "the second block wire code starts with exactly its editor line count of pad lines" ' +
			'counting leading pad comment lines of the captured args for block B; it must equal the editor start line and FAILS today (double). ' +
			'Show the failure, then fix. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/source-runner/main.ts must stay <= 1000 (and src/source-runner/extension.ts <= 1000 if you touch it). ' +
			'Commit with trailer: Refs: "Bug P1: double line-padding on whole-file per-block runs shifts every flash/error line". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
	{
		key: 'p1-double-run',
		label: 'P1 double run',
		agent: 'worker',
		cwd: '/home/blaze/github/bmcszk/vscode-sonic-pi/.worktrees/fix-runsel',
		task:
			'CODER CONTRACT - bean "Bug P1: Run selected with empty selection runs the file twice (setting always)" (sonic-pi-s7x2). ' +
			'Branch: fix/runsel-double-run (stacked on dev4 tip 21e9e34). FIRST run: git branch --show-current AND git log --oneline -1; ' +
			'STOP and report if the branch or base tip is anything else. Work ONLY inside your cwd worktree. ' +
			'BOOTSTRAP: this worktree has no node_modules yet (gitignored). Run `npm ci` in your cwd before the first gate run; it takes a few minutes. ' +
			'Read fully before editing: (1) the bean body: ls /home/blaze/github/bmcszk/vscode-sonic-pi/.beans/ | grep sonic-pi-s7x2, then read that file - ' +
			'its root-cause analysis and acceptance criteria are OPERATIVE; (2) /home/blaze/.pi/agent/skills/coding-rules/SKILL.md; ' +
			'(3) /home/blaze/.agents/skills/ponytail/SKILL.md. ' +
			'ROOT CAUSE (orchestrator-verified): src/source-runner/extension.ts ~lines 908-930 - in the runFileWhenRunSelectedIsEmpty === "always" branch, ' +
			'runFileCode(code) runs and control FALLS THROUGH (no return) to the unconditional main.flashCode(textEditor, false) + runFileCode(code) ' +
			'below = the file runs TWICE. The modal branches ("Yes, once" / "Yes, always") also fall through - harmless only because an empty code makes ' +
			'the split produce nothing, but flashCode still fires. ' +
			'FIX: return after the "always" branch runFileCode; make the modal branches not double-fire (guard the bottom call or return inside each). ' +
			'RED-FIRST: NEW test/unit/run-selected.test.js using the FakeOsc/stub patterns from test/unit/loop-mute.test.js and test/unit/run-on-save.test.js. ' +
			'Drive the runselected command handler (seam: the command-handler registry in src/source-runner/extension.ts) with an EMPTY selection, ' +
			'runFileWhenRunSelectedIsEmpty = "always", and a two-block document: assert exactly N per-block run-code sends (N = 2), NOT 2N, and no ' +
			'/stop-all-jobs storm. Plus a modal-path test: "Yes, once" produces exactly one generation and one flash. Show the failure, then fix. ' +
			'HARD RULES (binding): TDD RED-first - the failing test run is dated in your report before any fix goes green. ' +
			'No lint suppressions, no deleted assertions, no weakened budgets; comments none by default; no mocks beyond the real injection seams. ' +
			'Do NOT edit .beans/, do NOT run any beans/tracker command (the PARENT closes the bean - a worker self-close is a contract violation), ' +
			'do NOT edit LICENSE/COPYING/NOTICE/README, lint config, .githooks, or protected docs. ' +
			'git reset forbidden in any form. No force push, no amend. Do NOT push - the parent collects. ' +
			'Checkpoint commits (conventional messages), gates green between them. ' +
			'GATES (run all, record results): node test/run-unit.js (full battery); npm run lint (0 issues); npx tsc (no errors); ' +
			'npm run format:check; wc -l src/source-runner/extension.ts must stay <= 1000. ' +
			'Commit with trailer: Refs: "Bug P1: Run selected with empty selection runs the file twice (setting always)". ' +
			'REPORT: red output excerpt, files changed, every gate result, then the final line TASK-DONE.',
	},
])
return outputs.map((r) => r.output)
