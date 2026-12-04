# Architecture: where everything lives and how it is built

The code map for Meadow Survivors. Read this before changing code; `docs/AGENTS.md` says how to work
in the tree alongside other agents, `docs/design/` says what the game is meant to be.

## 1. The repository at a glance

```
art/            production sprite definitions: text grids in Lua, one file per topic
  world/        asset-pack notes, pack builders, the Lumenwild atlas plate, pixel_brush.lua helpers
  prototypes/   isolated art studies; Python pixel recipes in tools/ build their review assets
aseprite/       BUILT .aseprite files, one per sprite (committed: Aseprite is a custom build)
export/         BUILT sheets <name>.png + Aseprite json, manifest.json, catalogs of the asset packs
src/            the game: page.html shell + game/*.js fragments bundled in game/ORDER.txt order
demo/           the served web root: index.html (BUILT, not tracked), regions/*.json (BUILT, committed),
                the *-review.html pages that drive the game for visual review
tools/          build and pipeline scripts (Aseprite Lua, Python, sh)
  regions/      one hand-composed region script per region (mapkit brushes -> demo/regions/<key>.json)
tests/          runtime/ (headless Node) and browser/ (Playwright) suites, harness, runner
docs/           this file, AGENTS.md, design/ (of record), guides/, features/ (delivery notes),
                proposals/ (not built), log/ (one note per session)
archive/        retired: the Astra art-director mailbox and its pack tool, the 2026-09-09 macro-grid
                realm sketch, the old village mockup. Nothing routes through archive/.
scratch/        ignored by git: previews, screenshots, throwaway scripts
```

## 2. Three pipelines

```
 art/*.lua ──tools/build.lua──▶ aseprite/*.aseprite + export/manifest.json
                                       │
                               tools/export.sh (Aseprite CLI per sheet)
                                       ▼
                               export/<name>.png + <name>.json
                                       │
 tools/regions/<key>.py ──▶ demo/regions/<key>.json ──┤
 src/game/*.js (ORDER.txt) ───────────────────────────┤
 src/page.html ───────────────────────────────────────┴──tools/build_demo.py──▶ demo/index.html
```

| Step | Command | Notes |
|---|---|---|
| build art | `aseprite -b --script tools/build.lua` | all of `art/`; `--script-param only=<file.lua or sprite,...>` rebuilds part of it and merges into the manifest; `out=`/`manifest=` redirect a pack build. Works from any directory. |
| export sheets | `sh tools/export.sh` | every `aseprite/*.aseprite` to `export/`; `$ASEPRITE` overrides the binary |
| preview | `aseprite -b --script-param scale=6 --script-param only=hero,slime --script-param out=<png> --script tools/preview.lua` | look before calling a sprite done |
| compose a region | `python tools/regions/meadow.py` (`npm run regions` for all) | validates reachability and the legend, writes the JSON one row / prop per line |
| render a region | `python tools/render_region.py meadow --half` | real tiles, same autotile rules as the game; missing art is a labelled magenta box |
| bundle the game | `python tools/build_demo.py` (`npm run build`) | `--check` validates fragment registration, parses with Node and writes nothing; `--js-only out.js`; `--out <html>` for a private page; `--if-stale` compares a fingerprint of every input |
| serve | `npm run dev` (opens the game) / `npm run serve` (`.claude/launch.json`) / `python tools/serve.py [port]` | on start and on every page load: stale regions are regenerated from their scripts, art whose `.lua` content changed is rebuilt and re-exported (when Aseprite is present; tracked in `scratch/.art_stamp.json`), a stale bundle is rebuilt. Next free port when 8765 is busy. `POST /shot` saves canvas PNGs |
| test | `npm test`, `npm run test:browser`, `npm run test:all` | see `tests/README.md` |

Everything under `aseprite/`, `export/`, `demo/index.html` and `demo/regions/` is derived. Change the
source (`art/*.lua`, `tools/regions/*.py`, `src/`) and rebuild; never hand-edit a derived file. The
derived art is committed because rebuilding it needs the custom Aseprite build; `demo/index.html` is
not, because every code change would rewrite a 770 KB file.

The asset packs (`tools/build_farm.py`, `tools/build_living_landscape.py`, `tools/build_garden.py`,
`art/world/build_woods.py`, `art/world/build_pack.py`) are catalog generators: they call the same
`tools/build.lua` (with `only=`) and `render_region.py`, then write searchable HTML catalogs and
contact sheets under `export/<pack>/` or `art/world/<pack>/`. Their sprite sources are the ordinary
`art/*.lua` files; the copies of `.aseprite`/`.png` files inside a pack folder are review output.

`tools/build_arcana.py` builds only the three Arcana art files (`61_arcana_fx.lua`, `82_arcana_ui.lua`,
`99_arcana_world.lua`) through the same pipeline. It exports `arc_*` sheets, uses `tools/preview.lua`
for a six-times frame plate, and generates an animated catalog plus a dialogue vignette in
`export/arcana/`. It does not change game code or region placement. `--catalog-only` reuses existing
exports. The preview controls and sheet/tag contracts are checked by `tests/browser/arcana.cjs`.

## 3. The game: src/game

One IIFE, one shared scope. `tools/build_demo.py` concatenates the fragments in `ORDER.txt` order and
wraps them in `(() => { 'use strict'; ... })();`, so a fragment is a plain script: function
declarations hoist across fragments, but a top-level `const`/`let` must be defined in an earlier
fragment than the first line that *evaluates* it while loading. Data tables therefore sit before the
code that reads them at load; everything else can call anything. Each fragment starts in the bundle
with a `// >>> src/game/<file>` banner, so a stack-trace line number maps back to a file.

Shared state, all defined once and mutated in place: `G` (the current run: player, map, enemies,
projectiles, clocks, region state; `null` on the title), `META` (the save file being played: acorns,
unlocks, story flags, bestiary; three files in localStorage, `parseMeta` migrates old shapes), `HUB`
(keeper proximity and the open menu), `screen` (`title | files | run`), `sheets` (loaded sprite sheets
by name).

| Fragment | Holds |
|---|---|
| `boot.js` | `A` (bundled assets), `W`/`H` 480x270, the back buffer and visible canvas, `DBG` (`?dbg=1`), `HEADLESS` (`?headless=1`), `TRACE` |
| `assets.js` | `Sheet` (anim lookup, `draw` with flip/rot/alpha/scale, white flash copy), `loadAll` |
| `audio.js` | WebAudio blips, the `SFX` table |
| `helpers.js` | `rnd`, `hash`, `text`, 9-slice panels, `wrap`, `dim` |
| `title_backdrop.js` | the endless meadow behind the title and file screens |
| `data_enemies.js` | `ELEMENTS`, weak/resist multipliers, `ETYPES` (every beast and boss, flags, bestiary lines), `elemMul` |
| `data_weapons.js` | `WEAPONS`, `PASSIVES`, slot caps, `EVOS`, `RESONANCE` |
| `regions.js` | `REGION_DEFS` / `REGION_ORDER`: the registry of authored regions (names, tiers, clocks, pools) |
| `terrain.js` | autotiling of terrain characters onto tilesets; mirrors `tools/render_region.py` |
| `props.js` | `PROPS` (sprite, anim, anchor, shadow, solid footprint, keeper `npc`/`menu`), garden and farm tables, minimap colours |
| `world.js` | `buildWorld` (region JSON to a live map: tiles, props, keepers, objects, gates, beacons), `openGate`, collision (`solidAt`, `footBlocked`, `freeSpot`), reachability (`buildComps`, `compAt`, `clearWalk`, `offScreen`), where a walker may be put (`reachSpot`, `homeComp`), the walk to the hero (`navField` flood from the hero's tile, `navDir` heading for one walker, `walkClear`) |
| `storage.js` | safe localStorage access, per-key pending snapshots, read cache, retry/conflict protection and truthful failure wording |
| `meta.js` | save files and migration, `STATS`, `HEROES`, `SHOPS`, `UNLOCKS`, `BOOK_FORMULAS`, `parseMeta`/`useFile`/`saveMeta`, reroll allowance, `weaponOpen` |
| `run.js` | `newGame`, spawn points, `beginRun`/`endRun`/`runStake`, story routes, waypoints and fast travel, `enterRegion`/`travelGate`, `startRun`/`returnToWard` |
| `input.js` | keyboard, pointer and touch, sword aim, `onPress` (key routing per state) |
| `recall.js` | the Recall home question, the spin-out flight, the landing back in town, and their drawing helpers |
| `onboarding.js` | first-map thought, saved map possession and departure prerequisite, Tam's map/lead acceptance, interactive atlas guide |
| `levelup.js` | `rollChoices`/`applyChoice`/`reroll`, `levelUp`, `openChest`, `evoReady`, resonance recompute |
| `spawning.js` | `spawnEnemy`/`spawnSpot`/`relocate`, `spawnBoss`, boss entrances, `wakeBosses`, `updateSpawns` (pools by region minutes), `banner`/`tickBanner` (banners take turns on the message row: the newest shows at once, one it cut short comes back) |
| `combat.js` | banners, fx and floating text, `damageEnemy`/`interruptEnemy`/`killEnemy`, drops, `nearestEnemies` |
| `combat_stats.js` | observational expedition/region damage and utility totals, explicit effect ownership helpers, build checkpoints, session-only last result and detached debug snapshots; see `docs/features/COMBAT_PERFORMANCE.md` |
| `weapons.js` | `shoot`, the Star Sword (aim, swing, swept hits), orbiters, `updateWeapons` (firing), `updateProjectiles` (motion and hit rules), `explode`, `hurtPlayer` |
| `roll.js` | the Pegasus roll: `tryRoll`, `updateRoll` (tumble, wall bonk), `rollDodges` (invulnerable opening, asked by `hurtPlayer`), its drawing |
| `cuttables.js` | long grass and soft plants cut by blade and roll (`cutAt`, `cutIndex`, `CUT_PROPS`), their drops, the shared `G.bits` debris |
| `crypt.js` | the Sunken Crypt's rules (two floors, fourteen rooms, `docs/features/CRYPT_DEPTHS.md`): the live terrain grid (`M.get`/`cryptSetTile`), rooms and the room camera slide, shutters, trials and sigils, hand-placed packs, keys and locks, chests by `contents`, puzzle groups (`cryptSolve`), the `CRYPT_MECH` registry and `cryptHit(x, y, r, by)`, bosses and the Warden's Heart Container, the item-get state |
| `crypt_floors.js` | the crypt's floors: `roomCam` (one fixed screen per room, following the hero inside a bigger one), stairs and their fade, `cryptFall` (arena defeat: wake at the floor's checkpoint, everything solved kept), which rooms the corner map shows |
| `crypt_blocks.js`, `crypt_fire.js`, `crypt_pegs.js`, `crypt_traps.js`, `crypt_pits.js`, `crypt_gravekeeper.js` | room mechanics that register in `CRYPT_MECH`: sarcophagi and plates; braziers, the dark and each room's gloom (`cryptGloom`); orb and pegs; blade traps; the Sinking Gallery's crumbling slabs and pit falls; the Gravekeeper's patterns (registered into `BOSS_MOVES` when a crypt is built) |
| `crypt_water.js`, `crypt_secrets.js` | the cistern's lever and its animated drain (it waits for the hero), B2's puddle drips; the Forgotten Spring; cracked walls (a roll or the ember breaks a secret door), tablets read with E, the secrets count |
| `field.js` | field and arena, the default game (`SLICE`; `?classic=1` turns it off and plays the old blend): field packs (`packSteer`), no waves/clock/XP in the meadow and the Woods, the clean arena kit (`G.kit`, `arenaBegin`/`arenaEnd`, `arenaDefeat` from `gameOver`) for the crypt, the boss rings and the Covenant Candle, the gated order (crypt after the King, the Fallen Oak trail's thorns), halved shrine blessings (`SLICE_SHRINE`), the Ember Lantern (Q), brambles and caches; [feature note](features/FIELD_SLICE.md) |
| `boss_patterns.js` | the slice's pattern bosses (`patternBoss` from `bossBrain`): telegraphed hazards (circle, lane, arc, wave) through `hurtPlayer`, three phases for the Warden, the King and the Hollow Oak, and the Warden's Oath riposte (`oathRiposte` from a roll's dodge) |
| `update.js` | `moveDir`/`botDir` (debug autopilot), `update(dt)` (the simulation step), `bossBrain`, `gainXp` |
| `render_map.js` | `drawMap` (visible terrain), prop shadows |
| `environment.js` | ambient life: animals, koi, butterflies, ripples, spores; pause and reduced-motion aware |
| `render_props.js` | `drawProp` (y-sorted props, keepers, labels), `drawServiceLabel` |
| `render_weapons.js` | sword, trails, accents and orbiter drawing |
| `render_readability.js` | spatial damage samples, preserved threat paths and player locator; presentation only |
| `render_crypt.js` | crypt ground autotiling (`cryptGround`), wall edges, doors, ritual circles, furniture, banded torchlight, crypt HUD and corner map, the item-get pose and panel |
| `render.js` | `render()`: camera, layers, entities, overlays |
| `hud.js` | HUD, icons and wrappers for level-up and expedition outcome screens; the one message row (`hudMessage`: banner, then what you stand at, then a new objective, then the town line, then a WEAK TO discovery; one at a time, above the slots) |
| `ui_outcomes.js` | presentation-only carried-discovery snapshot, completion/death/home panels; separates banked progress, carry-home discoveries and temporary power |
| `title.js` | title and file-select screens, `toTitle` |
| `hub.js` | `HUB`, keeper visibility, quest states and objectives, `openKeeper`, dialogue, `say`/`spend` |
| `gateway_ritual.js`, `render_gateway.js` | Violet's Covenant Candle lead, southeast Wizard, shortened summoning waves, flame/retry state, Duplicator gift and Alder's town grimoire; filling rune circle, carried candle and ritual HUD |
| `hub_menus.js` | `menuItems`/`menuConfirm` for every keeper menu (shrine, shops, unlocks, hall, records, bestiary, codex), navigation and clicks |
| `ui_menu.js` | the 960x540 pixel menu layer: text and panels, keeper menus, cards, file select (was `pixel-menu.js`) |
| `ui_controls.js`, `ui_pressure.js` | shared visible field hit areas, pause controls and read-only pressure/clock explanation |
| `ui_combat_stats.js`, `render_combat_stats.js` | paused Performance snapshot navigation and presentation: current/last, regional source rates, damage/utility details, build context and exact return-state restoration |
| `ui_map.js` | shared atlas state, per-region terrain caches, World/Local switching, tab selection, keyboard/pointer navigation |
| `map_entries.js` | live quest and waypoint entries, optional landmarks, read-only region previews |
| `map_render.js`, `map_world.js` | shared map chrome/sidebar and local atlas; illustrated realm overview with live pins and travel actions |
| `ui_journal.js` | J journal: current/completed quests across regions, live objectives, map links and paused keyboard/pointer navigation |
| `map_navigation.js` | expedition-scoped destinations, collision-aware walking routes, cross-region trail guidance (the HUD shows the destination only as a minimap mark) |
| `ui_storage.js` | persistent DOM save-health notice, manual/automatic retry; `main.js` reserves its space outside the canvas |
| `main.js` | `loop`, `fit`/`present` (integer upscale), fullscreen, idle cursor |
| `debug.js` | `tick`, `dbgRender`, `dbgMenu`, `window.__MS` (the debug API; only with `?dbg=1`) |
| `start.js` | load fonts and sheets, then start the loop (unless `HEADLESS`) |

Adding a fragment: create the file, add it to `ORDER.txt` at the right place, run `npm run check`.
Splitting a fragment that has grown: cut at function boundaries, keep the pieces adjacent in
`ORDER.txt`, and the bundle is unchanged. The `docs/guides/ADDING_ART.md` section "Wiring into the
game" names the table or function each kind of content goes into.

## 4. The debug API

`?dbg=1` puts `window.__MS` on the page (`src/game/debug.js`). It is what the tests, the review pages
and a hidden browser pane use: `start(spawnKey)`, `ward()`, `warp(tx, ty)`, `toStone()`, `tick(n)`
(advances the simulation headless, auto-picking level-ups, stopping at choice screens and open
menus), `render()`, `menu(kind)`, `press(key)`, `choose('home')`, `inspect(tx, ty)` (combat-free
review state used by `demo/*-review.html`), plus the state objects and data tables. `?headless=1`
keeps the game from starting its own animation loop so a test controls time. `TRACE.text`, set
through `__MS.trace`, records every menu text draw for layout checks.

## 5. Regions

A region is authored by hand in `tools/regions/<key>.py` with the brushes in `tools/mapkit.py`, written
to `demo/regions/<key>.json` (terrain rows, props, named objects, landscape cells) and rendered with
real tiles by `tools/render_region.py` before anything is wired. The game loads every region JSON
(bundled as `window.__REGIONS`) through `buildWorld`; `PROPS` in `src/game/props.js` and the `PROPS`
table in `tools/render_region.py` must agree or the preview lies. Rules of composition and the region
bible: `docs/design/WORLD.md`.

## 6. Conventions that keep agents out of each other's way

* Source of truth is always the smallest authored file: `art/*.lua`, `tools/regions/*.py`, `src/`.
  Derived files are rebuilt, never patched.
* The manifest is sorted by sprite name, one entry per line; region JSON is one row/prop per line;
  the bundle is not tracked. Two agents building different sprites or regions merge without conflict.
* No absolute paths: every tool derives the repository root from its own location; the Aseprite
  binary is `$ASEPRITE` or the default `C:/dev/aseprite/build/bin/aseprite.exe`. Worktrees in other
  folders build themselves, not the main checkout.
* Tests are plain scripts discovered by folder; a new suite is a new file. Anything a test needs from
  the game is exposed in `debug.js` under `if (DBG)`, never spliced into the source.
* Browser tests build one private game per run using `tests/session.cjs`. `tests/browser.cjs` serves
  that page at the usual game URL; `shotDir()` keeps screenshots in the run's directory. The runner
  writes `scratch/tests/<run>/index.html` with screenshots, logs, seed and a build hash. It does not
  overwrite the development page. See `tests/README.md` for focused runs and visual inspection.
* Test randomness is seeded in the Node harness and browser helper, without changing production
  gameplay. The default seed is `meadow`; use `--seed <name>` to reproduce another sequence.
* The bundler fingerprints the complete input set (including deletions, images and its own code),
  validates that every fragment is listed exactly once, and publishes the page with an atomic replace.
  If inputs change during assembly, it asks for another build. A failed game build is shown as an
  HTTP 503 on reload so the previous page cannot be mistaken for a successful current preview.

## 7. Higher-density character studies

`tools/build_character_density.py` builds the initial three-hero 48px experiment in
`art/prototypes/character-density/`. `tools/pip_refinement_art.py` authors Pip's second pass;
`tools/build_pip_refinement.py` builds `art/prototypes/pip-refinement/`, with layered Aseprite
sources imported by `tools/import_pip_refinement.lua`. These are separate from the production
Lua/manifest pipeline initially; approved Pip now enters that pipeline through `art/13_pip_refined.lua`.
`python tools/build_pip_refinement.py --production` rebuilds the source strip, production Aseprite,
exported sheet and bundle. The Lua adapter reads the committed strip and its timing metadata.

`demo/pip-review.html` and its CSS/JS compare the three Pip versions. `pip-review-combat.js` drives
the existing `__MS` API in a private game snapshot at `scratch/pip-refinement/game.html`, built
from `build_demo.build_html()` without altering the game's script. `pip-review-memory.js` runs
before that snapshot's scripts to isolate every localStorage operation. The review adapter
substitutes the original and study sheets without changing simulation. Production now also uses a
960×540 backing canvas with 480×270 logical coordinates. `Sheet.sourceW/sourceH` crop physical
pixels; `w/h` divide by optional manifest `pixelDensity` for logical placement. Optional animation
`durations` preserve authored per-frame timing. Pip uses `pip_refined` in gameplay, town and menus. `--preview-only` rebundles this snapshot;
`--use-built-game` explicitly uses the existing demo bundle during concurrent asset rebuilding.

The regression suite is `tests/browser/pip_refinement.cjs`; it uses real simulation and exports
comparison screenshots to the test run's `pip-refinement/` folder through `shotDir()`; its preview
input remains at `scratch/pip-refinement/game.html`. Details: `docs/features/PIP_REFINEMENT.md`.

Fern and Violet now enter the same production pipeline through `art/14_hero_density.lua`,
which reads their committed 48px strips and timing metadata. `python tools/build_character_density.py
--production` regenerates the studies, exports `fern_density` / `violet_density` and bundles the game.
All three `HEROES` entries own their production sheet selection; town and rescue keepers reuse it.
Since 2026-10-02 production uses the native 24px sheets from `art/15_heroes_24.lua` (`pip_24`, `violet_24`,
`fern_24`); the 48px pipelines above are kept for the studies only.
The standard is in `docs/features/HERO_DENSITY.md`; `tests/browser/hero_density.cjs` checks the
shared density contract, timing, menu crops, rescue bindings and playable movement.
