# 2026-09-14 - Agentic refactor: src/game fragments, tests/, unified build, docs map

Sebastian: "It's time for a major refactoring. This is starting to look like a game I want to continue
developing... we need an agentic-friendly code base / infrastructure... multiple agents will be working
on this." Built on branch `refactor/agentic-codebase` (from master 8dbe511), behaviour-preserving by
design so every step could be verified against the old bundle. Two other sessions were live in the tree
and were told before files moved; their uncommitted work was committed as found in separate commits
(`docs/proposals/OPEN_WORLD_PROGRESSION.md`, a PLAN.md log entry) and their untracked files
(`art/inspiration/`, `art/prototypes/`, `demo/character-density.html`, `tools/*character_density*`) were
left alone.

## What changed

* **Game source**: `demo/game.js` (3,095 lines) + `pixel-menu.js` + `pixel-map.js` became 33 fragments in
  `src/game/`, concatenated in `src/game/ORDER.txt` order into the same single IIFE by `tools/build_demo.py`.
  Verified byte-identical to the old bundle apart from per-fragment banners and the blank lines the old
  include markers produced. `demo/index.html` is build output and no longer tracked; `tools/serve.py`
  rebuilds it when stale. Debug-only additions: `?headless=1` (no animation loop), `TRACE.text` (menu text
  trace), more internals on `window.__MS`.
* **Tests**: 31 `tools/check_*.cjs` became `tests/runtime/` (17) and `tests/browser/` (14) on one harness
  (`tests/harness.cjs`), one browser helper (`tests/browser.cjs`, no page-source patching) and one runner
  (`tests/run.cjs`). `package.json`: `npm test`, `test:browser`, `test:all`, `check`, `build`, `serve`,
  `regions`; Playwright is the only dev dependency. Three suites had rotted before the refactor (they spliced
  in the menu module but not the map module); several assertions predated the 14 September tutorial,
  safe-town and open-gate rules and were brought up to date (details in the test commit message).
* **Pipeline**: `tools/build.lua` derives the repository root from its own location (`ROOT` is a global the
  art files use instead of `C:/dev/pixel-art`), takes `only=`, `out=`, `manifest=`, `root=` params, and
  merges partial builds into a manifest sorted by name, one entry per line, LF. The two pack builders that
  spliced the builder's source now pass parameters; `sync_living_assets.py`, `sync_woods_assets.py` and the
  generated `build_local.lua` are gone. `tools/export.sh` runs from any directory and strips Aseprite's CRLF.
  All Python builders take the binary from `$ASEPRITE`. Region JSON is one row/prop per line (`mapkit.save`),
  content unchanged. `tools/art_status.py` sorts a rebuild's `git status` into real changes and byte noise.
* **Hygiene**: `.gitattributes` (LF everywhere, binaries marked), `.editorconfig`, one-time normalisation of
  169 CRLF and 8 mixed files; `.claude/settings.json` allowlists the build/test/read-only git commands.
* **Docs**: `docs/ARCHITECTURE.md` (code map), `docs/AGENTS.md` (multi-agent protocol), new `CLAUDE.md` and
  `README.md`; docs sorted into `design/`, `guides/`, `features/`, `proposals/`, `log/` with every link and
  path reference repaired; `art/world/WINDMILL-FARM.md` rewritten from the pack manifest (the original was
  5,836 NUL bytes); `art/world/MEADOW-POLISH.md` re-encoded to UTF-8. `archive/` holds the retired Astra
  mailbox and pack tool, the macro-grid realm sketch and the village mockup.

## Verified

* Bundle equivalence (line multiset of old vs new `index.html`: only the four blank lines from the old
  include markers). `python tools/build_demo.py --check` parses.
* `npm test`: 17/17 runtime suites. `npm run test:browser`: 14/14 in Chrome (Playwright 1.63, channel chrome).
* Full art rebuild + export reproduce the committed sheets: every export PNG pixel-identical to HEAD except
  `tiles_canopy.png`, whose 342 differing pixels are all fully transparent (RGB of invisible pixels). The
  rebuilt `.aseprite` files differ in bytes only, so they were not committed; `art_status.py` exists because
  of this.
* Partial build (`only=10_hero.lua`) merges into the 264-entry manifest; `build_living_landscape.py` and
  `art/world/build_woods.py` run green through the new parameters (their regenerated review boards were
  reverted: same content, new sort order).
* Region JSON regenerated for meadow and woods: `json.load` equal to the committed data.

## Follow-up the same day: `npm run dev`

Sebastian asked for one command that runs the server with all the latest changes. `tools/serve.py` now
brings the derived files up to date on start and on every page load: regions whose script is newer than
their JSON are regenerated; art files whose content changed since the last build on this machine
(`scratch/.art_stamp.json`, so a `git pull` never triggers a spurious, noise-producing rebuild) are built
with `build.lua only=` and their sheets re-exported when Aseprite is present; a stale bundle is rebuilt.
It takes the next free port when 8765 is busy, honours `$PORT` for the in-app browser (`autoPort` in
`.claude/launch.json`), and `npm run dev` adds `--open`. Verified on a spare port: a touched region script
regenerated its JSON (content identical), an edited `art/10_hero.lua` rebuilt and re-exported `hero` and
the bundle followed.

While testing it, the `hero.json` re-export showed that the 105 `.aseprite` files a rebuild kept
changing were not byte noise: sprites built before the 2026-09-11 tag-range fix carried tags extended to
the last frame, in the `.aseprite` files and the sheet JSON (the manifest was right). Commit 84f6364 rebuilds
and re-exports everything (105 `.aseprite`, 105 JSON tag corrections, PNGs pixel-identical); two consecutive
builds are byte-identical, so a rebuild now leaves `git status` clean unless art changed. An early version of
the CRLF strip in `export.sh` truncated the JSON it normalised; caught before it was committed, fixed.

## Not done, on purpose

* No gameplay changes. pixel-art-f3 holds three proposed fixes (gate-arrival invulnerability exploit in
  `enterRegion`, enemy HP scaling by local rather than global minutes in `spawnEnemy`/`spawnBoss`, a
  zone-economy suite) for after the merge.
* ES modules: the fragments share one scope on purpose (a real module conversion needs the mutable `G` /
  `screen` state wrapped first). The fragment layout maps 1:1 onto a later `import`/`export` pass.
* `PLAN.md`'s existing log entries stay where they are; new notes go here, one file per session.
* The branch is not merged: master still points at 8dbe511. Merge is Sebastian's call.
