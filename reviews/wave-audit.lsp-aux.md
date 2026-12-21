## Review — `src/lsp/` + aux files (master..dev4)

**Method / limitation.** This agent has no git access; `watchdog_diff` shows only untracked `reviews/lane.js` (out of scope) and HEAD is `refs/heads/dev4`. I reviewed the current `dev4` working-tree contents of every named file, not the commit range — "caused by the diff" could not be verified, so pre-existing-vs-new is called out per finding where it matters. `src/run-on-save.ts` does not exist; the module is `src/source-runner/run-on-save.ts` (reviewed there). Supervisor must run: `npm run lint && npm run format:check && npm run test:unit`.

### 1. Functional gaps

1. **[P1] `src/lsp/hover.ts:117` — `registerLspLanguageFeatures` is never called; ruby-lsp hover + go-to-definition are dead code in the shipped extension.** Evidence: `grep registerLspLanguageFeatures src/` matches only its definition; `src/source-runner/extension.ts:450` calls only `registerLspDiagnostics(context)`; `src/extension.ts:79` registers only the static `HoverProvider`. CHANGELOG line 11 and the `rubyLsp.enabled` setting description both advertise "hover, go to definition". Fix: call `registerLspLanguageFeatures(context)` once from `activate()`.

2. **[P1] `src/lsp/hover.ts:92-108` — even once wired, `textDocument/definition` and `hover` run against documents the server was never told about: the only `didOpen` owner is the diagnostics controller (`diagnostics.ts:96`), which starts inside `onLspClientReady` and replays only `vscode.window.visibleTextEditors` (`extension.ts:602-604`).** Background tabs (in `workspace.textDocuments` but not visible) never get `didOpen`; bean jg86's own probe recorded "hover WITHOUT didOpen -> null". Fix: replay over `vscode.workspace.textDocuments` in that loop (one-token change), which covers both controllers since they share the client.

3. **[P2] `src/lsp/client.ts:161-165` — replies are matched by arrival order, not `id`, and a timed-out request leaves its closure queued.** `sendRequest` (149-158) pushes a resolve closure and never removes it on timeout, so after one timeout the next reply is swallowed by the dead closure and the *live* request times out too (cascade). With diagnostics pulls + hover in flight this is reachable. Fix: store `{ id, resolve }`, dispatch on `message.id === entry.id`, delete the entry in the timeout callback.

4. **[P2] `src/lsp/client.ts:161-165` — JSON-RPC `error` replies are passed to callers as if they were results.** `dispatchMessage` only reads `message.result`; an `{id, error}` reply resolves `pullAndPublish` with `undefined` → `result.items ?? []` → the document's squiggles are silently *cleared* on a server error. Fix: in `dispatchMessage`, when `message.error` is present resolve `undefined` and append one line to the output channel; in `pullAndPublish` return early on `!result` (already does) — so the only change is the log.

5. **[P2] `src/lsp/client.ts:203-212, 232-243` — bundler-missing classification is a fixed 25 ms stderr-drain race, and `lastStderr` is never reset between spawns.** stderr arriving at 30 ms turns a bundler-missing exit into 3 futile respawns; conversely, once any spawn has logged the bundler string, every later crash is classified bundler-missing. Fix: reset `lastStderr = ''` at the top of `spawnServer`; classify on the stream `close` event (fires after stdio ends) or raise the delay and comment why.

6. **[P2] `src/lsp/client.ts:141-143, 118-121` — the server's `initialize` result is discarded and no capability is checked before using `textDocument/diagnostic` (pull) or full-text `didChange`.** Works with ruby-lsp today; a different server yields silent no-op diagnostics. Fix (smallest): read `capabilities.diagnosticProvider` / `textDocumentSync` from the `initialize` result and log once when absent.

7. **[P2] `src/lsp/shared-client.ts:61-68` — `settleCapability` is one-shot on `capability === 'starting'`; if the first spawn crashes *before* the handshake resolves, `start()` rejects → capability logs `starting` and never leaves it, and `readyListeners` never fire, so diagnostics/hover stay on the null client forever even after a successful respawn.** Fix: have `LspClient` expose a per-spawn ready promise (or an `onReady` callback option) and call `settleCapability` from it; make `settleCapability` idempotent on `client` identity rather than gated on `starting`.

8. **[P2] `src/lsp/shared-client.ts:55-59, 66` — `classifyCapability` cannot return `unavailable:no-binary`; the `else if` at line 66 is dead.** Report-only. Fix: delete the branch (no-binary is decided at line 104).

9. **[P2] `src/lsp/shared-client.ts:88-92` — boot is keyed on `onDidOpenTextDocument`, which does not fire for documents already open when the extension activates.** `activationEvents` includes `onLanguage:sonic-pi`, so activation *because* a `.pi` file is open means the open event has already passed; the client boots only when a second `.pi` document is opened. Whether master had this is unverified (no diff). Fix: after registering the listener, sweep `vscode.workspace.textDocuments` for `languageId === 'sonic-pi'` through the same boot path.

10. **[P2] `src/lsp/diagnostics.ts:117-125` — no version guard after the await; a slow pull for v2 can overwrite v3's diagnostics.** Fix: capture `document.version` before the request and `return` if it changed.

### 2. Potential problems

11. **[P1] `src/lsp/client.ts:205` — `JSON.parse(body)` is unguarded inside a stream `data` handler.** A malformed/truncated frame throws synchronously out of the listener → unhandled exception in the extension host. Fix: `try { … } catch { append one log line; return }`.

12. **[P1] `src/lsp/client.ts:116-121` — no `server.on('error')` handler.** `spawn()` emits `error` (ENOENT/EACCES if the binary vanished between discovery and spawn); with no listener Node treats it as an unhandled `'error'` event and the extension host crashes before the 5 s handshake timeout ever rejects. Fix: `server.on('error', () => this.onServerExit())` (it already clears state and rejects pending).

13. **[P2] `src/lsp/hover.ts:21` — `{ ...markdown, language, value }` spreads a `MarkdownString` instance into a plain object, dropping the prototype and the `support*` flags; the declared `vscode.Hover` contents type is `MarkdownString | MarkedString`, and this object is neither reliably.** Fix: `const ms = new vscode.MarkdownString(); ms.appendCodeblock(item.value, item.language); return ms`.

14. **[P2] `src/source-runner/extension.ts:589-594` and `src/lsp/hover.ts:110-115` — two identical `NullLspClient` classes.** Fix: export one from `diagnostics.ts` beside `LspClientLike`; import in both registrars (coding-rules: duplication).

15. **[P2] `src/source-runner/run-on-save.ts:15-32` — three exported functions for one decision; `runDocumentWholeFileOnSave` and `documentCanAutoRunOnSave` have no caller outside this file (test imports only `shouldAutoRunOnSave`, test line 94/116).** Fix: collapse to `shouldAutoRunOnSave` with the scheme check inline.

16. **[P2] `package.json` `vscode-sonic-pi.runOnSave` description vs `src/source-runner/extension.ts:795` — the gate `if (!main.serverStarted) return` means the setting silently does nothing on a cold window; the description does not say so.** Fix: append "Does nothing while the server is not running."

17. **[P2] `src/audio-device-picker.ts:73-77` — the "restarts your running code" warning fires unconditionally, including for `reopen` and when nothing is playing.** Fix: add `isRunning` to `DevicePrompt` and skip the warning when false; or soften to "may restart".

18. **[P2] `src/lsp/diagnostics.ts:157-159`, `src/lsp/hover.ts:84,108` — `catch {}` swallows errors with zero logging.** Acceptable for hover (retried every hover), but a diagnostics pull failing forever is invisible. Fix: one optional `onPullError` hook on `ControllerOptions`, or one output-channel line per URI.

19. **[P2] `src/HoverProvider.ts:9-10` (pre-existing, in scope by file) — `getWordRangeAtPosition` may return `undefined`; `getText(undefined)` returns the whole document and `item[0]` is then `#`/first char, so the `else` branch does a full-document `getText` plus a lookup on whitespace hovers.** Fix: `if (!range) return null`.

### 3. Coding-rules violations

20. **[P2] `src/completionItems.ts:22-33, 43-53, 63-75` — three sibling providers open with the same "line includes keyword + comma-before-caret" preamble (coding-rules: "Two sibling entry points open with the same preamble → one helper").** Fix: `const symbolCompletionAllowed = (document, position, keyword) => …` and three one-line guards.

21. **[P2] `src/lsp/client.ts:74-272` — intent (`classifyExit`, `respawn`, `dispose`) and mechanism (`sendRequest`, `onServerStdout`, `writeMessage`) share one 200-line class.** Report-only; the exit-policy trio is small enough to leave until the next touch, but if findings 5/7 land, lift `classifyExit`/`respawn`/`backoffDelay`/`isBundlerMissingError` into a free `RespawnPolicy` so the business rule is testable without a process.

22. **[P2] `src/lsp/client.ts:52-57, 80-84` — comment at 54-56 narrates the wire format the code already shows (`Buffer.byteLength`), while the *non-obvious* contract (why `BUNDLE_GEMFILE` points at a dummy path: force the global gem, never a project bundle) has no comment.** Fix: move the one comment to `DUMMY_BUNDLE_GEMFILE`.

### 4. Ponytail improvements

23. **[P2] `src/link-label.ts:30` — `linkBpmInputValue` is a one-line wrapper used once (`extension.ts:546`), no test imports it.** Inline and delete.

24. **[P2] `src/lsp/client.ts:80-84` — `Required<Omit<LspClientOptions, …>> & LspClientOptions` is a nested conditional type for three defaulted numbers.** `type ResolvedOptions = LspClientOptions & { respawnBackoffMs: number; maxRespawns: number; killGraceMs: number }` reads in one breath.

25. **[P2] `src/init-file.ts:10-23` — 13-line seed with two comment lines that restate the header.** Three lines (`# Sonic Pi init.rb — evaluated silently on every boot`, `# use_bpm 90`, blank) carry the same value. Report-only.

26. **[P2] `src/audio-device-picker.ts:58` — per-item `description` `Output`/`Input`/`Device` repeats the separator directly above it.** Drop the field.

27. **[P2] `src/docs-preview.ts:8` — `BARE_SYMBOL` carries an `i` flag that only admits uppercase names that do not exist in the docs.** Drop the flag.

### What is already good (evidence)

- One shared client per window with a one-shot latch, hint-once flag, and a spawn-counting unit proof (`test/unit/lsp-shared-client.test.js:47-70`).
- Real `Content-Length` framing both ways with byte-length via `Buffer.byteLength` (`client.ts:57`), proven against a real framing server (`lsp-client.test.js:104-119`).
- Bounded exponential-backoff respawn → `degraded`, bundler-missing short-circuit, SIGTERM→SIGKILL escalation, dispose-while-starting: all have real-process tests (`lsp-client.test.js:220-300`).
- `midi.ts` regex pins the `fmidi_note` / `use_midi_notes` edge cases with tests.
- `editor-close.ts`, `mixer-panel.ts#parseDriveInput`, `docs-preview.ts#buildPreviewCode`, `run-on-save.ts#shouldAutoRunOnSave` are pure, tiny, each with a direct test file.
- Checked and *not* a finding: respawn/backoff timers vs `dispose()` — `spawnServer` checks `stopRequested` first (`client.ts:115`), so a pending timer after dispose is a no-op.

### Merge verdict: BLOCK

Finding 1 (advertised feature never registered) and finding 2 (no `didOpen` for background tabs, so definition/hover return null) are user-facing gaps; findings 11/12 are extension-host crash paths on malformed frames and spawn errors. Findings 3–7, 10 are small correctness fixes in the same client and should land together.

**Not checked / risk:** no git access, so I could not confirm which findings are *introduced* by master..dev4 versus pre-existing (noted on 9 and 19; 21/22 are structural). Finding 5's race is reasoned from code, not reproduced; findings 11/12 are reasoned from Node semantics, not reproduced.
