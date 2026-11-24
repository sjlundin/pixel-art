# Meadow Survivors

A Nintendo-flavoured (NES/SNES palette, chunky outlines, chibi proportions) pixel-art pack and a
Vampire Survivors-style game set in one hand-authored, gated realm. Art is authored as text grids in
Lua and built into real `.aseprite` files by Aseprite's scripting; the game is plain script fragments
bundled into a single page; regions are composed by hand with brushes. Everything here was built by
agents, usually several at once: `CLAUDE.md` is their brief, `docs/AGENTS.md` their working rules,
`docs/ARCHITECTURE.md` the code map.

## Start here

```
npm run dev                       play: brings regions, art and the bundle up to date, serves, opens the game
npm install                       once: Playwright for the Chrome suites (Chrome itself must be installed)
npm test                          runtime suites, headless Node, a few seconds
npm run check                     bundle parses + tooling regressions + runtime suites
npm run test:browser              fresh private build + Chrome suites; report under scratch/tests/<run>/
npm run test:browser -- book      focus one area; add --seed <name> to reproduce random choices
npm run build                     src/ + export/ + demo/regions/ -> demo/index.html (not tracked)
npm run serve                     the same server without opening a browser (what .claude/launch.json runs);
                                  the game is /demo/index.html, ?dbg=1 exposes window.__MS
```

Art needs Aseprite (`C:/dev/aseprite/build/bin/aseprite.exe`, or `$ASEPRITE`), always with `-b`:

```
aseprite -b --script tools/build.lua                      art/*.lua -> aseprite/*.aseprite + export/manifest.json
aseprite -b --script-param only=99_windmill_farm.lua --script tools/build.lua    one art file, manifest merged
sh tools/export.sh                                        aseprite/*.aseprite -> export/<name>.png + .json
python tools/regions/meadow.py && python tools/render_region.py meadow --half    compose, then look
python tools/art_status.py                                after a rebuild: which art really changed
```

## Docs

**Working here**: [`AGENTS.md`](AGENTS.md) (agent entry point), [`CLAUDE.md`](CLAUDE.md) (the brief), [`docs/AGENTS.md`](docs/AGENTS.md) (rules for
parallel sessions: exact-match patches, own paths only, derived files, session notes),
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) (folders, pipelines, every `src/game` fragment, the debug
API), [`tests/README.md`](tests/README.md), [`PLAN.md`](PLAN.md) (milestones and rules; the dated log up to
2026-09-14), [`docs/log/`](docs/log/) (one note per session since).

**Current direction** (`docs/design/`): [Quality review](docs/design/QUALITY_REVIEW.md) (strengths,
weaknesses and evidence), [Game direction](docs/design/GAME_DIRECTION.md) (player promise, current
journey, progress lifetimes and agent delivery rules), [Art quality guide](docs/design/ART_QUALITY_GUIDE.md)
(approved baseline, composition, combat readability and acceptance gates),
[Must fixes before expansion](docs/design/MUST_FIXES.md) (prioritized, checkable stabilization queue).
Read these first; the references below contain explicitly superseded historical descriptions.

[Final stabilization acceptance](docs/log/2026-09-16-final-stabilization-acceptance.md): complete
fresh-save journey, deaths/retries, verified fixes, test reports and pending unfamiliar-player script.

**Detailed references** (`docs/design/`): [Art direction](docs/design/ART_DIRECTION.md) (palette, drawing
rules, animation and category specs, backlog), [Game design](docs/design/GAME_DESIGN.md) (the realm and its
gates, the go-home choice, beacons and vaults, slots, rerolls, evolutions, resonance, economy, debug tools,
backlog with BUILT / PLACEHOLDER / PLANNED tags), [The realm](docs/design/WORLD.md) (how a region is
authored, the rules that make a map read, region 1 in full, build order), [World map and
waypoints](docs/design/MAP.md), [Weapon and character sweep](docs/design/WEAPON_CHARACTER_SWEEP.md)
(planned roles, progression, techniques, expedition performance panel, artist/developer guidelines
and evidence gates).

**Guides** (`docs/guides/`): [Adding art](docs/guides/ADDING_ART.md): author, build, preview, export and
wire new sprites into the game.

**Feature notes** (`docs/features/`, what shipped and how it was verified):
[Combat performance panel: per-source damage and utility](docs/features/COMBAT_PERFORMANCE.md),
[Escape menu, settings, controls, shared UI and combat readability](docs/features/STABILIZATION_UX.md),
[Illustrated map atlas and destination navigation](docs/features/MAP_ATLAS.md),
[First map and farm introduction](docs/features/MAP_ONBOARDING.md),
[Quest dialogue and markers](docs/features/QUEST_DIALOGUE.md),
[Quest journal and persistent acceptance](docs/features/QUEST_JOURNAL.md),
[Violet's Covenant Candle, Alder's grimoire and quest map markers](docs/features/GATEWAY_RITUAL.md),
[Voluntary return and continued expeditions](docs/features/EXPEDITION_RETURN.md),
[Queued upgrade rewards and consumed healing](docs/features/UPGRADE_REWARDS.md),
[Shrine preparation and expedition-wide Sand Glass](docs/features/PREPARATION_BONUSES.md),
[Luck drop probabilities and regression evidence](docs/features/LUCK_DROPS.md),
[Progression lifetimes and expedition outcomes](docs/features/PROGRESSION_CONTRACT.md),
[Local save failures, recovery and file protection](docs/features/STORAGE_RELIABILITY.md),
[Responsive environmental life](docs/features/LIVING_LANDSCAPE.md),
[Lost book and Codex](docs/features/BOOK_CODEX.md),
[Woodland refinements and side quests](docs/features/WOODS_SIDE_QUESTS.md),
[The Ranger Journal and Heart of the Woods](docs/features/HEART_OF_THE_WOODS.md),
[Farm, spring and garden progression](docs/features/FARM_STORY.md),
[Weapon polish and balance](docs/features/WEAPON_BALANCE.md),
[The Maple Garden](docs/features/GARDEN.md) ([live review page](demo/garden-review.html)),
[Whispering Woods](docs/features/WHISPERING_WOODS.md).

[Arcana asset library](docs/features/ARCANA_ASSETS.md): spell effects, enchanted props, menu and dialogue sprites (art only).

**Proposals** (`docs/proposals/`, not built): [Open-world progression and zone
challenges](docs/proposals/OPEN_WORLD_PROGRESSION.md), [NPC introduction and progression
plan](docs/proposals/NPC_PROGRESSION_PLAN.md).

**Art packs and references** (catalogs are generated; notes sit next to their sources in `art/world/`):
[Arcana animated catalog](export/arcana/index.html) ([all frames at 6×](export/arcana/all-frames-6x.png)),
[World and local map concept](art/inspiration/2026-09-14/07-world-and-local-map.md) (proposed Quests / Waypoints sidebar and destination navigation),
[Playable-character density standard and production builds](docs/features/HERO_DENSITY.md),
[Pip’s approved 48px design and live combat comparison](demo/pip-review.html) ([48px study and build notes](art/prototypes/pip-refinement/README.md)),
[Windmill Farm](export/windmill-farm/index.html) ([placement and rebuild guide](art/world/WINDMILL-FARM.md)),
[Living Landscape sprite library](export/living-landscape/index.html) (132 named assets across five sheets, now
planted in Willow Meadows), [Whispering Woods pack](art/world/whispering-woods/index.html)
([brief](art/world/WHISPERING-WOODS.md)), [Updated assembled meadow](export/meadow-polished/index.html)
([notes](art/world/MEADOW-POLISH.md)), [Lumenwild production asset catalog](export/lumenwild-pack/index.html)
([integration contract](art/world/PACK.md)), [The Lumenwild visual atlas](art/world/index.html) (an
art-direction plate and explorer, [notes](art/world/README.md); not the playable geography).

## Layout

| Path | What |
|------|------|
| `art/*.lua` | Sprite definitions, the only art source. One letter per pixel, palette in `tools/build.lua`; `art/world/pixel_brush.lua` for procedural pieces. |
| `art/world/` | Asset-pack notes and builders, the Lumenwild plate and explorer, editable Aseprite assemblies. |
| `aseprite/` | Built `.aseprite` files, one per sprite (committed because Aseprite is a custom build). Rebuilt from `art/`, never hand-edited. |
| `export/` | Built sheets `<name>.png` + Aseprite JSON, `manifest.json` (sorted by name, one entry per line), generated pack catalogs. |
| `src/page.html`, `src/game/*.js` | The game. Fragments bundled in `src/game/ORDER.txt` order into one IIFE; table of fragments in `docs/ARCHITECTURE.md`. |
| `demo/` | The served web root: `index.html` (built, not tracked), `regions/*.json` (built by `tools/regions/<key>.py`, one row/prop per line), `*-review.html` pages that drive the game for visual review. |
| `tools/build.lua` | `art/*.lua` -> `aseprite/` + `export/manifest.json`; `only=`, `out=`, `manifest=`, `root=` script params; works from any directory. |
| `tools/export.sh` | Every `.aseprite` -> `export/<name>.png` (horizontal strip) + `<name>.json`. |
| `tools/preview.lua` | Contact sheet of all frames, scaled (`--script-param scale=6 --script-param only=hero,slime`). |
| `tools/build_demo.py` | The bundler (`npm run build`); `--check`, `--js-only`, `--out <html>`, `--if-stale`; input fingerprints and atomic page writes. |
| `tools/serve.py` | Dev server (`npm run dev`, `npm run serve`, `.claude/launch.json`). On start and on every page load it regenerates stale regions, rebuilds changed art (with Aseprite) and a stale bundle; picks the next free port when 8765 is busy; `POST /shot` saves canvas PNGs. |
| `tools/mapkit.py`, `tools/regions/*.py`, `tools/render_region.py` | Region brushes, one hand-composed region per script, the real-tile renderer that gates wiring. |
| `tools/build_farm.py`, `build_living_landscape.py`, `build_garden.py`, `art/world/build_woods.py`, `build_pack.py` | Pack catalog generators on top of `build.lua`. |
| `tools/art_status.py` | After a rebuild: which `aseprite/` and `export/` changes are real and which are byte noise (`--revert`). |
| `tests/` | `runtime/` (headless Node through `harness.cjs`), `browser/` (Playwright through `browser.cjs`), `run.cjs`. |
| `docs/` | `AGENTS.md`, `ARCHITECTURE.md`, `design/`, `guides/`, `features/`, `proposals/`, `log/`. |
| `archive/` | Retired: the Astra art-director mailbox and its pack tool (`archive/astra/`), the 2026-09-09 macro-grid realm sketch, the old village mockup. |
| `.claude/` | `launch.json` (`demo` / `demo-alt` serve on 8765 / 8766), `settings.json` (permission allowlist for the build and test commands). |
| `scratch/` | Ignored: previews, screenshots, throwaway scripts. |

## Rebuild everything

```
aseprite -b --script tools/build.lua
sh tools/export.sh
npm run regions
npm run build
npm run test:all
```

## Contents (300 sheets in `export/manifest.json`)

The original pack, by family (the asset packs above add the farm, garden, Living Landscape, Woods and
Lumenwild sheets):

* **Playable heroes** (`art/15_heroes_24.lua`): `pip_24`, `violet_24`, `fern_24`, native 24x24 at density 1
  (idle/walk/hurt/talk with the approved timings). The 48px density-2 sheets (`pip_refined`, `*_density`) and the
  old 16x16 skins are legacy assets.
  Skins with the same silhouette: `hero_ranger` (green hood, brown tunic), `hero_witch` (pointed hat, plum robe).
* **Enemies** 16x16, 2-frame walk: shroomp, slime, bat, ghost, skeleton, spiny,
  crab (scuttler), cactus (stationary), stormcloud (flyer, bolt telegraph on frame 2), beetle (tank), imp (fire hopper).
* **Bosses** 32x32, 2 frames: king_shroomp, grand_spook (crowned ghost), bone_knight (skull, shield, greatsword).
* **Weapons** fireball 16x16x3, star 16x16x2, boomerang 16x16x4, slash 24x24 (held sword; runtime arc animation),
  lightning 16x24x3, orb 8x8x2, axe 16x16x4, bomb 16x16x2, hammer 16x16x4 (spin),
  ice_shard 16x16x2, holy_book 16x16x2 (orbiter, glow frame), whip 32x16 (`icon` frame 0 + `swing` x3). Projectiles face right.
* **Pickups** gem_blue/green/red 8x8x2, heart 8x8x2, coin 8x8x4, chest 16x16 (closed/open),
  magnet, potion, key, clock (freeze), bomb_crate.
* **Quest props** (`art/94_quest.lua`): `waystone` 16x16, 2-frame `glow` (rune pulses cyan -> white). Marks each region's boss arena; drawn on the map overlay too.
* **Region 1 terrain** (`art/97_terrain_cliff.lua`): `tiles_cliff` and `tiles_canopy`, 25-tile autotile sets
  (plan tiles `t0`-`t15`, four inner corners, canopy interior variants `t0b`/`t0c`, stacked face tiles `ft`/`fm`/`fb`).
* **Castle Lumen** (`art/98_castle.lua`): `castle_keep` 144x128, `castle_gate` 80x96 (sealed doors, crown seal),
  `castle_tower` 32x80, `castle_spire` 32x112, `castle_bastion` 48x64, `castle_wall` 16x48 (tiles horizontally,
  `plain` + `slit`), `town_gate` 48x48, `waterfall` 16x64 (2 frames), `tiles_stair` (tread, rail).
* **Flora and farmland** (`art/99_flora_farm.lua`): `tree_oak2`, `tree_blossom`, `tree_willow`, `tree_pine` 32x32,
  `menhir` 16x32, `tiles_farm` (wheat x2, young crop, ploughed, hedge).
* **Realm props** (`art/95_realm.lua`): `gate` 16x16 (`closed` bramble with a golden lock, `open` vines drawn to the sides) walls the regions off; `rune_gate` is the same shape in stone with cyan runes and seals each region's vault; `beacon` 16x16 brazier (`unlit`, `lit` 2-frame flame); `ui_stat2` 8x8 shrine glyphs `reroll` and `arsenal`.
* **FX** hit 16x16x3, poof 16x16x4, levelup 32x32x4, explosion 32x32x4, shadow 16x8.
* **Sunken Crypt** (`art/99_crypt.lua`): `crypt_tiles` (floor x3, floor_shadow, floor_rune, wall_top, wall_face x2),
  `crypt_door_h` 32x32 and `crypt_door_v` 16x32 (open/closed/locked), `crypt_torch` (3-frame burn), `crypt_pot`
  (idle/broken), `crypt_bigchest` 32x32, `crypt_statue` 16x32 (owl warden), `crypt_stairs`, `crypt_entrance` 32x32 (idle/sealed: a spore-crusted plank door until the King falls),
  `crypt_heart` (Heart Container), `crypt_sigil` (4-frame summoning tell). [Feature note](docs/features/SUNKEN_CRYPT.md).
* **The Drowned Vaults, dressed** (`art/99_crypt_vaults.lua`): `crypt_lamp` (B2's cold cyan wall lamp, 3-frame burn), `crypt_vine` (hanging moss x3, over a wall face), `crypt_rubble` (fallen masonry x3, floor litter),
  `crypt_crystal` (spring crystals: a shimmering cluster and a small one), `crypt_spring` 32x32 (3-frame glow, still), `crypt_skull` (the thrown skull, 2-frame spin), `gravekeeper` 32x32 (the pit's mini-boss, 2-frame walk).
  `crypt2_tiles` also gained a 2-frame `water_low` (the cistern draining). **Not yet built by Aseprite**: see `docs/log/2026-11-23-crypt-b2-polish.md`.
* **The Crypt Depths** (`art/99_crypt_depths.lua`, [plan](docs/features/CRYPT_DEPTHS.md)): `crypt2_tiles` (B2 wet stone: floor x3, floor_shadow, wall_top, wall_face x2, 2-frame water, water_edge, pit, pit_edge,
  3-frame crumble, cracked_wall, wet_floor x3, drained), `crypt_cracked` (b1, b2 secret walls), `crypt_stairs_down` 32x32, `crypt_altar` 32x32 (closed/open: the open frame is the stair),
  `crypt_statue_b` 16x32 (warden knight, broken owl, grave headstone).
* **Ember Lantern and brambles** (`art/99_ember_lantern.lua`): `ember_lantern` (2-frame breathing ember, the crypt's
  dungeon item), `warden_oath` (the Bone Knight's medallion, 3-frame glint), `bramble` (two thorn tangles `a`/`b` and
  the burnt `ash`). Field-and-arena slice only; [feature note](docs/features/FIELD_SLICE.md).
* **Long grass** (`art/99_long_grass.lua`): `long_grass` tuft_a/b/c + stubble, the cuttable grass of terrain `'`.
* **Arcana** (`art/61_arcana_fx.lua`, `82_arcana_ui.lua`, `99_arcana_world.lua`): 18 optional sheets / 62 frames;
  rune seal, frost/ember/leaf bursts, comet, crescent, spell glints; six enchanted props; nine-slice panels,
  loadout slots, six spell icons, dialogue bubbles and markers. Rebuild with `python tools/build_arcana.py`.
  Exported artwork only; no gameplay or region integration.
* **Tiles** 16x16 `tiles`: 3 grass, dirt, 4 edges, 4 outer + 4 inner corners (autotile-ready),
  bush, rock, fence, sign, tallgrass, mushrooms, stump. Plus tree 32x32 and water 16x16x2.
  `tiles_pond`: grass-to-water edges (4 edges, 4 outer, 4 inner) + bridge_h / bridge_v.
  `tiles_desert`, `tiles_snow`: the 16 ground tiles recoloured, plus props (cactus, bones / snowman, ice_rock, snow_bush).
  `tiles_graveyard`: gravestone_round, gravestone_cross, grave_mound, dead_tree. `tree_snow`, `tree_dead` 32x32.
* **UI** heart full/half/empty, 24x24 9-slice panel (normal/selected), xp bar pieces,
  skull + clock icons, cursor, `ui_digits` 4x6 font (0-9 x / : + - % .), `ui_slot` 16x16 rarity frames
  (common/rare/epic/legendary), `ui_logo` 96x32 title.
* **Village hub** (meta progression between runs, `art/9*_*.lua`):
  * `tiles_village` 16x16: cobble1-3, plaza, planks, cobble-to-grass autotile (`street_*`, same naming as `path_*`),
    flowerbed decal, barrel, crate, crate_apples, sack, hay_bale, bench, pot_plant, notice_board, stone_wall (+end),
    hedge, dummy (training), anvil, banner_red/blue/green, fountain (2 frames). `lamp_post` 16x32 (2-frame flicker).
  * Buildings 32x32: `smithy` (weapons, smoke), `apothecary` (potions/passives), `tavern` (flickering windows),
    `library` (skills/unlocks), `hero_hall` (character select, flag waves), `shrine` (stat investing, pulsing gem),
    `portal` (start run, 3-frame swirl), `market_stall`, `well`, `windmill` (2-frame blades). `cart` 32x16.
  * NPCs 16x16, `idle` (blink) + `talk`: npc_brann (smith), npc_morrel (alchemist), npc_ollo (merchant),
    npc_marta (innkeeper), npc_elwin (sage), npc_greta (captain), npc_sera (priestess), npc_bo (farmer),
    npc_tam (kid, `walk`), dog and chicken (`idle` + `walk`). `portrait` 16x16 busts: pip, fern, violet, locked.
  * Wired in `src/game/hub.js` and `hub_menus.js`: hero_hall = character select (`portrait`), smithy / apothecary =
    one-run boosts, library = hero + weapon unlocks (`ui_lock`), shrine = stat levels (`ui_stat` + `ui_pip`, paid in `acorn`),
    tavern = records, notice_board = bestiary (silhouettes until met, weaknesses once discovered), portal = start run.
    Keepers stand in front of their doors and play `talk` while their menu is open.
  * Hub UI: `ui_stat` 8x8 (might, armor, haste, luck, magnet, greed, cooldown, area, revive, xp, amount, growth),
    `ui_pip` (empty/full/max), `ui_glyph` (check, cross, arrow, arrow_sel, star, star_empty, plus, minus),
    `acorn` 8x8 meta currency, `ui_lock` (locked/open), `ui_panel_gold` 24x24 (gold/wood), `ui_bubble` (dots/alert/coin).
* **Windmill Farm** (`art/99_windmill_farm.lua`): 25 sheets, 85 named entries, 111 frames: barn, granary, drying shed,
  mill-yard equipment, supplies, crops in three growth stages, fences, gate, 16 irrigation masks, hen, rooster, goose,
  cat. [Catalog](export/windmill-farm/index.html), [contact sheet](export/windmill-farm/contact-sheet.png),
  [placement and rebuild guide](art/world/WINDMILL-FARM.md); `demo/map-review.html` has Windmill, Barn yard and
  Harvest rows shortcuts.
* **Living Landscape** (`art/99_living_landscape.lua`): 132 named assets across five sheets (ground materials, edge
  masks, details, plants, trees), planted in ten authored beds in Willow Meadows.
  [Catalog](export/living-landscape/index.html), [build and placement guide](docs/features/LIVING_LANDSCAPE.md).
* **Whispering Woods** (`art/99_whispering_woods.lua`), **Maple Garden** (`art/99_zen_garden.lua`,
  `art/12_garden_characters.lua`), **meadow polish** (`art/99_meadow_polish.lua`, `art/99_opening_landmarks.lua`) and
  **Lumenwild** (`art/96_lumenwild.lua`, `art/97_lumenwild_terrain.lua`, `art/98_lumenwild_objects.lua`): see the packs above.

## Palette

Endesga-32 based. Outline `#181425`, key colours: red `#e43b44`, gold `#feae34`,
yellow `#fee761`, green `#63c74d`/`#3e8948`, blue `#0099db`/`#124e89`, purple `#b55088`/`#68386c`,
brown `#b86f50`/`#743f39`, skin `#f5cba0`. The full letter table is in `tools/build.lua` and
`docs/design/ART_DIRECTION.md` section 2.
