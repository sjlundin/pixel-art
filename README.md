# Meadow Survivors – pixel art pack

Nintendo-flavoured (NES/SNES palette, chunky outlines, chibi proportions) sprite set for a
Vampire Survivors–style game. Everything is authored as text grids and built into real
`.aseprite` files by Aseprite's Lua scripting, then exported to sprite sheets.

## Docs

* **[Open-world progression and zone challenges](docs/OPEN_WORLD_PROGRESSION.md)** — proposed direction and implementation handoff: cross-zone pursuit, fair travel, local pressure, objective commitments, XP incentives, character growth limits, examples and prototype validation. No gameplay changes implemented.

* **[Quest dialogue and markers](docs/QUEST_DIALOGUE.md)** — available quests, ready hand-ins, explicit acceptance, active objectives and conversations that close after confirming.

* **[Responsive environmental life](docs/LIVING_LANDSCAPE.md)** — swimming koi, foraging and startled wildlife, butterflies, brushable plants, water ripples, drifting spores and lantern insects in the playable meadow and woods.

* **[Lost book and Codex](docs/BOOK_CODEX.md)** — playable Woods retrieval quest, Unholy Book reward, eight discovered formulas, and persistent progression across the first two zones.

* **[Woodland refinements and side quests](docs/WOODS_SIDE_QUESTS.md)** — Rowan's lost toolkit, persistent spring lanterns, a healing service, and richer spring/ruin planting.

* **[The Heart of the Woods](docs/HEART_OF_THE_WOODS.md)** — expansion roadmap and playable first chapter: a refined ranger lodge, the Briar Captain encounter, Fern's journal rescue and home-only recruitment.

* **[NPC introduction and progression plan](docs/NPC_PROGRESSION_PLAN.md)** — proposed quieter opening, staged town arrivals, failure recovery, save compatibility and implementation/playtest criteria.

* **[Farm, spring and garden progression](docs/FARM_STORY.md)** — light the beacons to bring Morrel home, follow his rescue lead to recruit Violet, and choose companions in the town square.

* **[Weapon polish and balance](docs/WEAPON_BALANCE.md)** — clearer physical weapons and pixel attack trails, plus a calculated 11.63% / 8.11% reduction in the boomerang's level 1 / 2 sustained output while preserving damage and its returning, piercing flight.

* **[The Maple Garden](demo/garden-review.html)** — rebuilt playable town with a koi pond, red bridge, Japanese garden planting, distinct shops, drifting leaves, and upgraded heroes and keepers. [Source and rebuild notes](docs/GARDEN.md).

* **[Updated assembled meadow](export/meadow-polished/index.html)** — before/after comparison and detailed crops of the improved Castle Lumen, village and meadow. Applied to the live game, with [Aseprite assembly source](art/world/meadow-polished.aseprite) and [build/validation notes](art/world/MEADOW-POLISH.md).

* **[Lumenwild production asset catalog](export/lumenwild-pack/index.html)** — 22 Aseprite sheets, 363 named entries and 432 frames, including biome/material variants and connectivity masks. [Integration contract and rebuild instructions](art/world/PACK.md). Includes an editable scene assembled from the actual tiles.

* **New: [The Lumenwild visual atlas](art/world/index.html)** — a detailed nine-region world painting, zoomable explorer with ambient life and progression route previews, [editable Aseprite source](art/world/lumenwild.aseprite), and eight new 16×16 environmental accents. [Build notes and production plan](art/world/README.md). This is an art foundation; the playable demo still uses its existing four-region terrain.

* `docs/ART_DIRECTION.md` – visual identity: palette, drawing rules, animation and category specs, backlog.
* `docs/ADDING_ART.md` – how to author, build, preview, export and wire new sprites into the demo.
* `docs/GAME_DESIGN.md` – the 2.0 game: the realm and its gates, the go-home / press-on choice, beacons and vaults, slots, rerolls, evolutions, resonance, village economy, debug tools, backlog with BUILT / PLACEHOLDER / PLANNED tags.
* `docs/WORLD.md` – the realm bible: how a region is authored, the rules that make a map read, region 1 in full, and the build order.
* `PLAN.md` – the master plan: who does what (Sebastian hands out the work and decides looks, Claude builds), milestones with status tags, the dated session log.
* `astra/` – archived mailbox of the retired ChatGPT art-director experiment (2026-09-10 to 2026-09-14): `BRIEF.md`, `outbox/` (prompts, never answered), `packs/` (image panels), `DECISIONS.md` (empty). Kept for reference; nothing routes through it any more.
* `CLAUDE.md` – short brief loaded by agents working in this repo.

## Layout

| Path | What |
|------|------|
| `art/*.lua` | Sprite definitions. One letter per pixel, palette in `tools/build.lua`. |
| `tools/build.lua` | Builds `aseprite/*.aseprite` (frames, tags, durations) + `export/manifest.json`. |
| `tools/export.sh` | Exports every sprite to `export/<name>.png` (horizontal strip) + `<name>.json`. |
| `tools/preview.lua` | Contact sheet of all frames, scaled (`--script-param scale=6 only=hero,slime`). |
| `tools/mapkit.py` | Map authoring brushes (blob, path, ring, scatter, fringe) plus reachability checks and a schematic preview. Needs Pillow. |
| `tools/regions/*.py` | One hand-composed region each. Running one writes `demo/regions/<key>.json` and a schematic. |
| `tools/render_region.py` | Renders a region with the real exported tiles, at 1:1 or zoomed. The quality gate before anything is wired into the game. |
| `tools/astra.py` | Review-pack kit kept from the retired Astra loop: `pack` builds labelled image panels (screens, crops, sprites, palettes, game frames) for any visual review; `new` / `copy` / `reply` / `status` drove the old prompt mailbox. |
| `tools/serve.py` | Dev server for the demo (what `.claude/launch.json` runs) plus `POST /shot` that saves canvas frames as PNG for review packs. |
| `tools/realm_map.py` | The superseded 80x34 macro-grid sketch of the whole realm. Kept for reference only. |
| `tools/mockup_village.lua` | Composes `export/village_mockup.png`, the hub laid out as a scene (`--script-param scale=4`). |
| `aseprite/` | Editable source files – open them in Aseprite. |
| `export/` | Sheets, JSON (Aseprite json-array format with frame tags), `manifest.json`, `showcase.png`. |
| `demo/` | Playable game (2.0 "The Realm"). `game.js` + `page.html` + `regions/*.json` are bundled into `index.html` by `tools/build_demo.py`. Title -> the Outer Ward at the foot of Castle Lumen (the hub, inside the world) -> out through the open town gate -> Willow Meadows: farm, light three beacons to open the vault, find the Ford Camp -> the Kingshill stones wake King Shroomp -> kill him and go home to bank everything before the next expedition. M opens the world map; first-entry waypoints allow fast travel from town. Walk both ways along the Fallen Oak trail between the Meadows and Woods. [Map controls](docs/MAP.md). Weapon slots, rerolls, evolutions and element resonance as in `docs/GAME_DESIGN.md`; the region and what is wired in `docs/WORLD.md`. `?dbg=1` enables `window.__MS`. The page is fullscreen: the 480x270 game fills the viewport; `F` or the `[ ]` button toggles browser fullscreen. |
| `demo/regions/*.json` | Composed region data (terrain rows, props, gameplay objects). Written by `tools/regions/<key>.py`, never edited by hand. |
| `.claude/launch.json` | `demo` / `demo-alt` configs: `python tools/serve.py` on 8765 / 8766 for previewing `demo/index.html` over http (scripts are inert when the file is opened as a snapshot). |

## Rebuild everything

```
C:/dev/aseprite/build/bin/aseprite.exe -b --script tools/build.lua
sh tools/export.sh
python tools/build_demo.py
```

## Contents (135 sprites)

* **Hero** 16x16 – idle (2), walk (4), hurt (1). Flip horizontally for left.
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
  * Wired in `demo/game.js` (`village hub` section): hero_hall = character select (`portrait`), smithy / apothecary =
    one-run boosts, library = hero + weapon unlocks (`ui_lock`), shrine = stat levels (`ui_stat` + `ui_pip`, paid in `acorn`),
    tavern = records, notice_board = bestiary (silhouettes until met, weaknesses once discovered), portal = start run.
    Keepers stand in front of their doors and play `talk` while their menu is open.
  * Hub UI: `ui_stat` 8x8 (might, armor, haste, luck, magnet, greed, cooldown, area, revive, xp, amount, growth),
    `ui_pip` (empty/full/max), `ui_glyph` (check, cross, arrow, arrow_sel, star, star_empty, plus, minus),
    `acorn` 8x8 meta currency, `ui_lock` (locked/open), `ui_panel_gold` 24x24 (gold/wood), `ui_bubble` (dots/alert/coin).

## Windmill Farm asset expansion

The western Willow Meadows farm now has a dedicated barn, granary, drying shed, equipment,
vegetable beds and animated farm critters. **25 new sheets, 85 named entries, 111 frames**
(including growth stages, construction masks and animation states). All are native Lua/Aseprite
pixel art with transparent PNG exports and named tags.

Open [the searchable animated catalog](export/windmill-farm/index.html),
[the full contact sheet](export/windmill-farm/contact-sheet.png), or
[the placement and rebuild guide](art/world/WINDMILL-FARM.md).
The [live map review](demo/map-review.html) includes Windmill, Barn yard and Harvest rows shortcuts.

## Palette

Endesga-32 based. Outline `#181425`, key colours: red `#e43b44`, gold `#feae34`,
yellow `#fee761`, green `#63c74d`/`#3e8948`, blue `#0099db`/`#124e89`, purple `#b55088`/`#68386c`,
brown `#b86f50`/`#743f39`, skin `#f5cba0`.

* **[Living Landscape sprite library](export/living-landscape/index.html)** — 132 named assets across five sheets. Now used in Willow Meadows: ten planted areas with terrain patches, animated flowers and grasses, and small trees. [Build and placement guide](docs/LIVING_LANDSCAPE.md).
