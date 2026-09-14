# Architecture review: concurrent agent development

Reviewed `refactor/agentic-codebase` at `5130c80` against `master` at `8dbe511`, plus the current development workflow. Asset content, graphics and the concurrent character-study implementation are outside this review. No production code was changed.

The branch is a useful first stage: smaller source files, a code map, a shared test harness, root-relative tools and an untracked generated page all reduce friction. The remaining concern is isolation. File boundaries currently provide navigation, but little protection against shared state, concurrent writes or testing the wrong revision.

## Concrete findings

### P1: the shared-checkout commit recipe can commit another agent's work

`docs/AGENTS.md:46` recommends `git add <paths>` followed by a plain `git commit`. The index belongs to the checkout, not the agent. If B stages its file before A commits, A's commit includes both files, even when they own different paths. Reproduced in a temporary repository: A's commit contained both `agent-a.txt` and `agent-b.txt`.

Make a separate worktree and branch the default for every concurrent editing task, not only long or risky tasks. Integrate and validate changes in one place. If a shared checkout is unavoidable, the documented `git commit --only -- <paths>` alternative excludes unrelated staged paths, but it still cannot separate two agents' changes to the same file. Exact-match patches reduce accidental overwrites; they do not provide a transaction or ownership boundary.

### P1: browser tests can validate an old game

`tests/run.cjs:28` checks only that `demo/index.html` exists. `tests/browser.cjs:37` then loads it, while `npm run check` assembles the current source in memory and does not update that file. Editing source, running check, then running browser tests can therefore validate two different versions successfully. In an isolated fixture, changing source from version 1 to version 2 and running `--check` returned zero while the browser artifact remained version 1.

Have the browser runner build its input automatically into a directory unique to the run and use that immutable artifact for every suite. Record a source fingerprint with the results. A fresh worktree should not need an undocumented or easily forgotten build step before the test command works.

### P2: build synchronization stops at one server process

`tools/serve.py:98` uses `threading.Lock`, which protects requests handled by that Refresher only. The launcher supports multiple servers on different ports, and each targets the same repository output. CLI builds and browser readers also do not share the lock. `tools/build_demo.py:132` truncates and rewrites the final HTML directly, allowing another process to read partial output or overwrite a build with a different snapshot.

Use separate output directories for separate tasks/runs, plus atomic publication through a temporary file and replace. Where outputs must be shared, coordinate writers with a filesystem/process lock. Ports alone do not isolate builds. Likewise, `tests/browser.cjs:48` and several suites write screenshots to fixed per-suite directories; concurrent runs can overwrite the evidence used to judge their results. Include a run ID in artifact paths.

### P2: deleted build inputs are treated as up to date

`tools/build_demo.py:46` enumerates only currently present region files. `is_stale` at line 91 skips missing paths and compares only modification times. Deleting a region or deleting a registered JavaScript fragment can leave the previous bundle considered current. Both cases were reproduced without touching repository sources. Changes to the bundler itself are also absent from its dependency list.

Compare the complete current input set with a saved fingerprint of the successful build, include the build implementation, and fail explicitly for missing registered sources. This matters during the file moves and deletions agents routinely make. Build failures should be visible on the development page instead of appearing to show a successful current preview.

### P2: an invalid worker count produces a successful test run with no tests

`tests/run.cjs:19` converts the jobs argument to a number without validation. `--jobs invalid` becomes NaN; `Array.from` at line 58 creates zero workers; the empty result list then returns success. Actual reproduction: `node tests/run.cjs --jobs invalid` printed `0/0 suites passed` and exited zero.

Require a finite positive integer and fail unless the number of completed suites equals the number selected. Reject malformed options before launching tests.

## Architecture priorities

1. **Replace shared scope with explicit dependencies incrementally.** All 33 fragments are concatenated into one IIFE. `G` appears in 24 files, `META` in 15 and `HUB` in 16. Each file can call or mutate the others without an import or a declared interface. Introduce an explicit game state and small subsystem interfaces, then migrate to modules. Start with storage, state creation and pure rules; keep the existing integration tests during migration. Add static checks for undefined references, duplicate declarations and missing/unregistered fragments. Syntax checking alone does not enforce these boundaries.

2. **Give features ownership of their rules.** The ranger lodge's `lodgeState` is handled in eight files: combat, hub, menus, HUD, run lifecycle, spawning, map UI and world construction. A quest author and a combat author will meet in the same functions despite the file split. Move quest transitions and quest definitions behind a quest API. For example, combat can notify the quest system of an enemy death, while menus request a quest action and views read its state. Keep the few integration points explicit. Move one existing quest first to prove that adding another can mostly mean adding its own implementation and tests.

3. **Make state contracts checkable.** Define types for run state, saves, enemies, regions and quest states, using checked JavaScript or TypeScript as appropriate. Distinguish persistent progress from per-run state and derived display values. A rename or state change should identify its consumers through tools rather than requiring an agent to rediscover them by searching the entire game.

4. **Optimize source for editing and diagnosis.** The 300-line guideline hides dense code: `hub_menus.js` has a line of 865 characters and `ui_map.js` one of 1,014. Establish automatic formatting and source maps, with formatting isolated from concurrent feature changes. Keep a provider-neutral root agent brief with ownership, verification and integration rules, and make provider-specific briefs point to it. Avoid making cross-session coordination depend on one provider's `ListAgents`/`SendMessage` tools.

5. **Make verification repeatable and enforced.** Add a seedable random source and report its seed on failure; the harness currently passes through the host's unseeded Math object, and debug ticks randomly choose upgrades. Separate test scenario helpers from the expanding general-purpose debug API as module boundaries become available. Add a tracked CI gate for a fresh checkout's checks and browser tests so success is associated with the proposed revision. Run-specific results should include the revision/source fingerprint, seed and suite count.

Recommended sequence: first fix checkout isolation, test inputs and build publication; next enforce formatting/static checks and explicit state; then extract one feature into a module with owned transitions. A wholesale gameplay rewrite is unnecessary to make these improvements useful.

## Verification and limits

- `npm run check`: page assembles and all 17 runtime suites pass.
- All 14 existing browser suites pass. Before running them, verified that the saved page contains the exact current game script. The concurrent Pip character-study suite was excluded with explicit suite-name filters.
- Temporary fixtures reproduced shared-index capture, stale browser artifacts after check, missed input deletions and the invalid-worker-count false success.
- No actual concurrent output corruption was forced; the cross-process build finding follows from lock scope, common output paths and non-atomic writes.
- Existing modified and untracked work was left alone. Browser suites wrote their ordinary ignored screenshot artifacts. This note is the only authored file added by the review.
