# Meadow Survivors

A Nintendo-flavoured pixel-art pack and a Vampire Survivors-style game set in one hand-authored,
gated realm. Art is text grids in `art/*.lua`, built into `aseprite/` and `export/` by Aseprite's Lua
API; the game is `src/game/*.js` fragments bundled into `demo/index.html`; regions are composed by hand
in `tools/regions/*.py`. Entirely built by agents, usually several at once.

## Read first

1. `docs/AGENTS.md` – how to work here alongside other sessions: work on `master`, no branches or
   worktrees unasked, exact-match patches, commit only your paths, never touch derived files by hand,
   session notes in `docs/log/`.
2. `docs/ARCHITECTURE.md` – the code map: folders, pipelines, every `src/game` fragment, the debug API.
3. Current direction: `docs/design/GAME_DIRECTION.md` and `docs/design/ART_QUALITY_GUIDE.md`.
   Read `docs/design/MUST_FIXES.md` before expanding content; `docs/design/QUALITY_REVIEW.md`
   explains the findings. These current directions resolve conflicting legacy descriptions below.
   For art details: `docs/design/ART_DIRECTION.md` then `docs/guides/ADDING_ART.md`.
   For the world: `docs/design/WORLD.md` (hand-authored, area by area, never procedural).
   For systems: `docs/design/GAME_DESIGN.md` (BUILT / PLACEHOLDER / PLANNED tags).
4. `README.md` – contents list of the art (keep it current). `PLAN.md` – milestones and rules.

## Commands

```
npm run dev              play: regions, art and bundle brought up to date, served, opened in the browser
npm test                 runtime suites (headless Node, seconds)     npm run test:browser  Chrome suites
npm run check            bundle parses + runtime suites             npm run build         demo/index.html
npm run serve            the same server without opening a browser (what .claude/launch.json "demo" runs)
aseprite -b --script tools/build.lua        art -> aseprite/ + export/manifest.json (only=<file> for part)
sh tools/export.sh                          aseprite/ -> export/<name>.png + .json
python tools/regions/meadow.py              compose a region; python tools/render_region.py meadow --half
```

Aseprite is `C:/dev/aseprite/build/bin/aseprite.exe` (override with `$ASEPRITE`); always run it with `-b`.
Always look at a scaled preview (`tools/preview.lua`) or a region render before calling art done.

## Non-negotiables

Playable heroes: 24x24 native (density 1), the same pixel size as the world; the 48px density-2 sheets are retired (2026-10-02). Other art: 16x16 default,
32x32 cap (landmark architecture excepted, see ART_DIRECTION section 1); the fixed
palette in `tools/build.lua`; 1px `K` outline on characters, none on ground tiles; face right, the
engine flips; enemies have exactly one 2-frame `walk`; death is the shared `poof`; original designs
only, no Nintendo character copies. Difficulty is deliberately hard; do not soften it unasked.

## Working model

Sebastian hands out the work and makes the aesthetic calls; Claude builds what is handed out and
judges its own art against the scaled preview and `docs/design/ART_DIRECTION.md`. Nothing is called
finished unseen or untested. Every session ends with a note in `docs/log/YYYY-MM-DD-<topic>.md` (one
file per session; `PLAN.md` is edited by exact-match patches only). Retired experiments (the
Astra art-director mailbox, the pack catalogs, the 48px hero studies, classic mode) were deleted on
2026-12-08; the `pre-refactor` git tag has them.
