# Wave audit — UI files (`master..dev4`)

Scope: the 21 named files under `src/`, read in full at the `dev4` tip `46c7cb4` (the current checkout). `master` = `1b734ad` (tag `v0.2.2`).

**Diff limitation — read first.** The range `master..dev4` is committed and my only diff tool (`watchdog_diff`) shows working-tree changes only. I have no shell, so `git diff origin/master..dev4` was **not** run. Every finding comes from reading the full `dev4` files, not the diff. Attribution to `dev4` rests on the `v0.2.2` CHANGELOG (the baseline already shipped per-block run/stop lenses, playing-line highlight, mixer popover, cue inspector) plus `.agents/dev4-plan.md`. Findings in files the baseline already shipped are marked **[baseline?]** and may predate `dev4`; confirm against the diff before acting. Wire-contract claims were checked against the installed daemon source under `/usr/lib/sonic-pi/app/server/ruby`.

Severity: **HIGH** = wrong user-visible behaviour or a wired feature that does not work; **MEDIUM** = real edge case, leak, or stale contract text; **LOW** = rule/style.

---

## A. Functional gaps

**1. HIGH — Notebook line highlight and the "playing" cell status are unreachable for real cells**
`src/cell-flash-map.ts:143` — `if (!resolved || resolved.cellKey !== activeDocumentUri) return { kind: 'none' }`.
Evidence: a notebook run sends the joined **cell-URI** string as workspace (`src/notebook.ts:411-422` → `src/source-runner/main.ts:806-812`), but `src/playing-lines.ts:150-153` paints only workspace `'eval'`, and `src/source-runner/extension.ts:134-139` passes `flashDocks.documentOf(workspace)` — a *file* URI or `undefined`, never a cell URI — as `activeDocumentUri`. `src/extension.ts:119` has the same `'eval'` gate, so `noteFlash` never fires.
Fix: accept a workspace whose `|`-parts are tracked cell keys in `isPaintable`/`flashedCellKey` and pass the active document URI directly (skip the dock when the map is tracking); add one test with the real joined-URI workspace — the current tests call `flashPaintFor(…, 'eval', 'cell-a', 2)` directly (`test/unit/cell-flash-map.test.js:147`), a shape production never produces.

**2. HIGH — MIDI picker sends a list index where the daemon expects a port name**
`src/device-ports.ts:117` — `main.midiPortEnable(picked.port, portIndexFor(items, picked), !picked.enabled)`.
Evidence: `spider-server.rb:749` forwards `args[2]` untouched; `midi_api.rb:121` does `port = port.to_s` and sends `/midi/<dir>/enable port`. A numeric index becomes the port name `"2"` and mutes nothing while polluting the daemon's disabled-port record. `src/source-runner/extension.ts:246-253` (`pickMidiPortForTest`) encodes the same wrong shape.
Fix: carry `name` on `PortQuickPickItem` and send it; delete `portIndexFor` and fix the comment at `:121-122` plus the test seam.

**3. MEDIUM — Empty MIDI/gamepad state is a silent no-op**
`src/device-ports.ts:118` returns when no pads are known; the MIDI picker then shows only "Refresh". `lastMidi*`/`lastGamepads` start empty (`src/source-runner/main.ts:118-120`).
Fix: one `showInformationMessage` on each empty path.

**4. MEDIUM — "Preview sound" silently does nothing if the server stopped between the two steps**
`src/docs-browser.ts:112-114` discards `playPreview(entry)`'s result; `src/extension.ts:56` returns `false` when the server is not running.
Fix: `if (!playPreview(entry)) showInformationMessage('Preview needs a running Sonic Pi server')`.

**5. MEDIUM — Re-running a `live_loop` can delete its own badge (end-push race)**
`src/live-loop-scope.ts:30-39` keys by name and `end(name)` ignores `jobid`.
Evidence: `lang/core.rb:2436` pushes the new `scope` at (re)definition; `:2468` pushes `scope-ended` for the **same name** when the old thread dies — i.e. after the new push arrived. The new entry is then deleted and an alive loop shows no badge until its next re-run. The handler already has `jobid` (`src/source-runner/osc-handlers.ts:293`).
Fix: `end(name, jobid)` deletes only when `entry.jobid === jobid`.

**6. MEDIUM — Badges do not repaint on edit, so they drift onto the wrong row**
`src/source-runner/extension.ts:463-472` repaints on scope pushes and editor visibility only; `src/live-loop-badges.ts:33-39` resolves the line from the current text.
Fix: add `vscode.workspace.onDidChangeTextDocument(repaint)`; extend the decoration range to the header line's length so VS Code tracks edits.

**7. MEDIUM — Stopped server keeps a stale Link/tempo item**
`src/statusbar.ts:76-87` hides `deafItem`/`mixerItem` when not running but never `linkItem`, and never resets `linkBpm/sessionBpm/linkPeers`; `clearSessionBpm` fires only on `/runs/all-completed` (`src/source-runner/extension.ts:437`).
Fix: in the `state !== 'running'` branch also hide `linkItem` and clear the three fields.

**8. MEDIUM — `stopNotebook` stops every open notebook and the whole session**
`src/notebook.ts:286-300`: the loop over all `workingCopies` calls `stopAllScripts()` for every notebook that does *not* contain the cell, killing the named notebook's runs too and any `.pi` file runs.
Fix: locate the single working copy containing `cellUri`; call `stopAllScripts()` only when none does.

**9. MEDIUM — Notebook interrupt marks every cell ended but stops only some jobs**
`src/notebook.ts:252-262`: both loops collect every entry of every notebook, `endExecution` runs for all, then `stopCellByKeys(interruptedKeys)` — cells that keep sounding are shown as stopped (the user-report bug this handler was added for, in a new form).
Fix: end only the executions whose jobs are actually stopped (or stop everything and make the comment match).

**10. MEDIUM — `lensTitle` says "Load def" for a block that also plays sound**
`src/codelenses.ts:190-194` checks only the first code line; a block beginning with `define … end` followed by a `live_loop` is labelled "Load def" and runs both.
Fix: "Load def" only when the block has a single top-level definition (all code lines inside one `define`/`defonce` … `end`).

---

## B. Potential problems (correctness, races, leaks, swallowed errors)

**11. HIGH — `CueBenchSender` leaks a bound UDP socket per server start/restart** **[baseline?]**
`src/cue-bench.ts:33` binds and nothing ever closes it; `src/source-runner/main.ts:429,566` overwrite the field without disposing.
Fix: add `close()` (reject pending, `socket.close()`) and call it before reassigning / on stop.

**12. MEDIUM — `sendTestCue` can hang if `connect` never fires**
`src/cue-bench.ts:54-61` queues until `connectReady`; only an `error` event drains it. The awaiting command (`src/source-runner/extension.ts:674-690`) would show nothing.
Fix: arm a timeout when the first item is queued and reject on expiry.

**13. MEDIUM — Port-holder classification matches any cmdline containing `code`** **[baseline?]**
`src/port-holder.ts:22` — `cmdline.includes('code')` names e.g. `codium`, `code-oss`, or any process whose path contains `code` as "Another VS Code window", contradicting the file's own "honest fallback" comment at `:25-27`.
Fix: match argv[0]'s basename (`/(^|\/)(code|code-insiders|codium|code-oss)(\s|$)/`), which keeps `receiver-recovery.test.js:86` (`/usr/share/code/code --type=extensionHost`) green.

**14. MEDIUM — `RunResolvers.startRun` pairs job ids FIFO regardless of workspace** **[baseline?]**
`src/notebook.ts:172-175`: a whole-file run is N block jobs (`src/source-runner/main.ts:771-781`) and each `/run/started` shifts one queued notebook resolver, so cells spin until the session goes quiet. `addPending` already carries `cells`.
Fix: match on the workspace `onWorkspaceStarted` already delivers (`src/source-runner/extension.ts:103-107`).

**15. MEDIUM — Mixer volume/drive silently clamp instead of rejecting** **[baseline?]**
`src/mixer-panel.ts:100-108` clamps `-5`/`999` to 0/100 while the error text promises "from 0 to 100"; `parseDriveInput` (`:18-25`) clamps `9` to `4.0` silently. `statusbar.test.js:262` pins only the non-numeric message.
Fix: reject out-of-range with the same message (volume) and keep the clamp for drive but say so in the prompt.

**16. LOW — `filterDocsEntries` category match is a prefix match** **[baseline?]**
`src/docs-browser.ts:39`: `kind.startsWith(q.replace(/s$/, ''))` makes `s` → synths, `c` → commands, hiding other kinds. No production caller exists (the QuickPick filters itself), so impact is test-only.
Fix: `q === kind || q === kind + 's'`, or delete the function.

---

## C. Coding-rules violations

**17. MEDIUM — Duplicated comment block (5 lines verbatim ×2)**
`src/source-runner/extension.ts:708-723` vs `:725-731` is outside my file list; inside it: `src/playing-lines.ts:170-174` carries three near-identical narration lines ("A line flashed while…", "A line lit before…", "A line of the docked run…") over one method.
Fix: keep one `why` line.

**18. LOW — Narration / stale comments**
- `src/cell-flash-map.ts:1-3` and the header at `src/playing-lines.ts:11-13` — the "flash no run has reported yet goes out at the TTL" sentence is repeated at `:77-80` and `:170`.
- `src/mixer-panel.ts:4-8` — "Parse and validate drive input: finite, strictly positive…" restates the code; keep only the clamp-range clause.
- `src/flash-docks.ts:1-8` — three-paragraph header; `src/codelenses.ts:16-17` — "module-level so the command handlers… flip the same registry" is a real invariant, keep.
- `src/notebook.ts:376-377` — a `TODO..` narration comment on the cancellation timing.
- `src/statusbar.ts:44-46` and `src/mixer-panel.ts:43-45` — the same `lastSetVolume` comment written twice.
Fix: delete or shorten to the single non-obvious clause each.

**19. LOW — Vague names**
`src/codelenses.ts:84` `codeLens(line, title, …)` (a builder called like a noun), `src/notebook.ts:126` `getKey(thing)`, `src/argsParser.ts:50` `pending` is fine but `src/cue-bench.ts:23` `connectReady` vs `deliver` are okay; `src/cell-flash-map.ts:124` `flashPaintFor` is good. `src/extension.ts:117` `noteFlash` on the provider and `:119` on the map — two same-named methods with different jobs (one schedules, one records).
Fix: rename the provider's to `noteFlashAndRefresh` (or make the provider own both and drop the direct map call at `src/extension.ts:120`).

**20. LOW — Intent functions doing I/O**
`src/docs-browser.ts:83-115` `showDocsBrowser` mixes the business decision (preview vs open) with two `showQuickPick` calls; `src/cue-inspector.ts:70-79` `insertSync` (a tree-data class doing an editor edit) belongs in the command that calls it (`src/source-runner/extension.ts:664-672`).
Fix: extract `chooseDocsAction(entry)`; move `insertSync` next to the command.

**21. LOW — Dead exports (visibility rule)**
No production callers: `src/statusbar.ts:21` `parseVersionReply`, `src/codelenses.ts:152` `getPlayableCellKeys`, `src/live-runs.ts:34` `hasCellKey`, `:46` `size()`, `src/loop-mute.ts` `size()`, `src/docs-browser.ts:34` `filterDocsEntries` (see 16), `src/cue-store.ts` `pause()/resume()` (the inspector keeps its own `paused` flag and the store's is never set — `src/cue-inspector.ts:14,60` vs `src/cue-store.ts:13,43`).
Fix: delete, or in the cue case remove the duplicated `paused`/`filterText` state from `CueInspector` and delegate to the store (one source of truth).

---

## D. Ponytail improvements

**22. MEDIUM — Two registries for one concept**
`CueInspector` (`src/cue-inspector.ts:13-14,52-66`) holds `filterText`+`paused` and `CueStore` (`src/cue-store.ts:13,40-48`) holds the same two fields with its own filtering. `getChildren` re-filters what `store.list()` already filtered (double filter), and the store's pause-drop never engages.
Fix: inspector delegates: `getChildren = () => this.paused ? [] : store.list()`; delete ~25 lines.

**23. LOW — `portIndexFor` scans the item list to recover an index**
`src/device-ports.ts:124-125` — replaced entirely by finding 2 (carry the name).

**24. LOW — `LiveLoopBadgeEditor` re-declares the `vscode.TextEditor` shape**
`src/live-loop-badges.ts:44-52` duplicates the structural type that `PlayingLineEditor` (`src/playing-lines.ts:21-24`) also declares; both exist only for the unit tests' fake editors.
Fix: one `DecoratableEditor` type in a shared place, or type both deps as `Pick<vscode.TextEditor, …>` — the structural typing already permits `vscode.window.visibleTextEditors` (`src/source-runner/extension.ts:461`), so the hand-written interface is only needed for `document.languageId`.

**25. LOW — `confirmThenReopenAudioDevice` fakes a QuickPick to reuse a confirm**
`src/source-runner/extension.ts:355-369` builds a `showQuickPick` that returns a pre-chosen item so `runDevicePicker` (`src/audio-device-picker.ts:67-82`) reaches the reopen branch.
Fix: export the 6-line `confirmRunningCode(prompt)` from `audio-device-picker.ts` and call `main.reopenAudioDevice()` after it — removes the fake bridge and the `[]` device list.

**26. LOW — `flashTargetFor`'s fallback re-derives "file run" twice**
`src/source-runner/extension.ts:134-139` — `flashPaintFor` already returns `file` when not tracking (`src/cell-flash-map.ts:126`), so the `:137` rewrite only fires when tracking *and* unresolved, which is precisely the case that should stay `none`. Together with finding 1, the function collapses to: `tracking ? in-cell-by-uri : file`.

---

## Verdict

**BLOCK** on A1 and A2 (two shipped `dev4` features — notebook highlight/playing status, MIDI port toggle — do not work on the real wire path; both are masked by tests that build the wrong input shape). A5/A8/A9 and B11/B14 should be fixed before release. C and D are cleanup.

Not checked: I could not run the diff, lint, or any test command (no shell). A supervisor should run `git diff origin/master..dev4 -- <files>` to confirm the **[baseline?]** tags and `npm run lint && npm run test:unit` after any fix.
