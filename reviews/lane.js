// Wave audit: four parallel review children over the master..dev4 diff.
// Each child writes its own report file; the aggregate lands in reviews/wave-audit.md.
const reviews = await runs.all([
	{
		key: 'src-runner',
		label: 'review src-runner core',
		agent: 'worker',
		task:
			'DEEP CODE REVIEW (read-only, no edits, no commits). Review the diff master..dev4 for these files ONLY: ' +
			'src/source-runner/main.ts, src/source-runner/extension.ts, src/source-runner/osc-handlers.ts, ' +
			'src/source-runner/run-cells.ts, src/source-runner/senders.ts, src/attach.ts. ' +
			'Get the diff: git diff origin/master..dev4 -- src/source-runner/ src/attach.ts ' +
			'(read the full diff; read the current files in full where the diff is unclear). ' +
			'Read /home/blaze/.agents/skills/coding-rules/SKILL.md (binding) and /home/blaze/.agents/skills/ponytail/SKILL.md (binding) FIRST. ' +
			'Find: (1) functional gaps - incomplete wiring, unhandled paths, races, swallowed errors; ' +
			'(2) potential problems - correctness bugs, resource leaks (sockets/timers/child processes), race conditions; ' +
			'(3) coding-rules violations - intent-vs-mechanism separation, narration comments restating code, vague names, dead code; ' +
			'(4) ponytail improvements - over-engineering, needless abstraction, deletable code. ' +
			'Every finding: file:line + severity (CRITICAL/HIGH/MEDIUM/LOW) + one-line evidence quote + one-line suggested fix. ' +
			'Precision over volume. Deliver a numbered findings list grouped by category, as one markdown document.',
	},
	{
		key: 'ui-files',
		label: 'review UI files',
		agent: 'reviewer',
		task:
			'DEEP CODE REVIEW (read-only, no edits, no commits). Review the diff master..dev4 for these files ONLY: ' +
			'src/statusbar.ts, src/mixer-panel.ts, src/codelenses.ts, src/live-loop-badges.ts, src/playing-lines.ts, ' +
			'src/flash-docks.ts, src/cell-flash-map.ts, src/cell-flash-provider.ts, src/notebook.ts, src/extension.ts, ' +
			'src/port-holder.ts, src/argsParser.ts, src/device-ports.ts, src/docs-browser.ts, src/cue-bench.ts, ' +
			'src/cue-inspector.ts, src/cue-store.ts, src/audio-device-picker.ts, src/beautify.ts, src/live-runs.ts, ' +
			'src/live-loop-scope.ts. Diff: git diff origin/master..dev4 -- src/ (filter to those files). ' +
			'Read /home/blaze/.agents/skills/coding-rules/SKILL.md and /home/blaze/.agents/skills/ponytail/SKILL.md FIRST (both binding). ' +
			'Find: (1) functional gaps; (2) potential problems (correctness, races, leaks, swallowed errors); ' +
			'(3) coding-rules violations; (4) ponytail improvements. ' +
			'Every finding: file:line + severity + one-line evidence + one-line fix. Precision over volume. ' +
			'Numbered findings grouped by category, as one markdown document.',
	},
	{
		key: 'lsp-aux',
		label: 'review LSP + aux',
		agent: 'reviewer',
		task:
			'DEEP CODE REVIEW (read-only, no edits, no commits). Review the diff master..dev4 for these files ONLY: ' +
			'src/lsp/ (all files), src/midi.ts, src/init-file.ts, src/link-label.ts, src/editor-close.ts, ' +
			'src/completionItems.ts, src/HoverProvider.ts, src/run-on-save.ts, src/mixer-panel.ts, src/docs-preview.ts, ' +
			'src/audio-device-picker.ts. Diff: git diff origin/master..dev4 -- src/lsp/ src/midi.ts src/init-file.ts src/link-label.ts ' +
			'(filter; read current files where unclear). ' +
			'Read /home/blaze/.agents/skills/coding-rules/SKILL.md and /home/blaze/.agents/skills/ponytail/SKILL.md FIRST (both binding). ' +
			'Find: (1) functional gaps (LSP lifecycle holes, respawn races, capability fallback lies); ' +
			'(2) potential problems (child-process leaks, framing bugs, swallowed errors); ' +
			'(3) coding-rules violations; (4) ponytail improvements. ' +
			'Every finding: file:line + severity + one-line evidence + one-line fix. Precision over volume. ' +
			'Numbered findings grouped by category, as one markdown document.',
	},
	{
		key: 'test-suites',
		label: 'review test suites',
		agent: 'reviewer',
		task:
			'DEEP TEST-SUITE REVIEW (read-only, no edits, no commits). Review the test changes master..dev4: ' +
			'git diff origin/master..dev4 -- test/ (24k lines; sample broadly: read test/run-unit.js, test/e2e/wire.js fully, ' +
			'plus 12-15 representative unit suites incl. attach-liveness, graceful-exit, boot-failure, per-block-split, ' +
			'mixer-panel, statusbar, link-label, codelens-whole-file-eval, stopcell-eval-workspace, and 3-4 integration suites). ' +
			'Read /home/blaze/.agents/skills/coding-rules/SKILL.md FIRST (binding - its ' +
			"'Unit tests: black box, given/when/then, no mocks' section is the standard). " +
			'Find: (1) test-quality gaps - tests that pass while the feature is broken (fabricated inputs the test builds itself, ' +
			'asserted wire shapes that bypass the real path); (2) tests violating black-box/given-when-then; ' +
			'(3) mock overuse (mocks where a real collaborator was runnable); ' +
			'(4) missing coverage for user-visible behavior (name the uncovered path + which suite should cover it). ' +
			'Every finding: file:line + severity + one-line evidence + one-line suggested fix. Precision over volume. ' +
			'Numbered findings grouped by category, as one markdown document.',
	},
])
return reviews.map((r) => r.output)
