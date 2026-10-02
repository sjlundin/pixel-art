# The Realm – world bible

> **Current implementation:** Meadows and Woods are playable. Read
> [GAME_DIRECTION.md](GAME_DIRECTION.md) for today's journey, travel and return rules and
> [ART_QUALITY_GUIDE.md](ART_QUALITY_GUIDE.md) for composition gates. The larger realm below is a
> world plan. Sections 4–7 retain the original region-one snapshot: closed-Ward, old gate unlocks,
> risk and vault descriptions are historical, not current implementation instructions. Section 8's
> original build order is superseded by [MUST_FIXES.md](MUST_FIXES.md) for the next milestone.

How the overworld of Meadow Survivors is designed, authored and built. Meadows and Woods exist as
real art and map data. The larger realm is a future plan; expansion waits on MUST_FIXES.md.

## 1. The shape of the realm

Castle Lumen stands in the north. You begin at its foot, in the Outer Ward, looking up at a Great
Gate you cannot open. Everything else lies south, and the deeper south you go the worse it gets.
The castle's spring falls off the shelf beside the Ward, becomes a river, and runs all the way down
to Lake Lumen in the far south, where the Sunken Cathedral holds the seal that opens the keep. So
the whole realm is one loop: walk away from the castle to earn the right to walk into it.

```
                      CASTLE LUMEN            endgame: through the Great Gate
                      The Outer Ward          the hub
                      WILLOW MEADOWS      1   Kingshill, King Shroomp
        WHISPERING WOODS   2      2  REEDMARSH
        HAUNTED HOLLOW     3      3  SCORCHED DUNES
   FROZEN CROWN 5      LAKE LUMEN 4      5 EMBER PEAKS
                      the Sunken Cathedral    the crown seal
```

Two routes run south, west and east, and meet at the lake. The lake needs both tier-3 clears, so
the Cathedral is where a long run turns into a legendary one. The number is the difficulty tier,
which drives the enemy health multiplier (see `docs/design/GAME_DESIGN.md`).

Everything above stays as designed on 2026-09-09 except the castle's role: it used to be the
distant final region in the north with the village at the south edge. Putting the hub at its foot
means the biggest landmark in the game is on screen from the first minute, which is the point.

## 2. How a region is authored

Three files and one command per region. No procedural region generation: every landmark, road and
room is placed by hand.

| Step | File | What |
|---|---|---|
| brushes | `tools/mapkit.py` | `blob` `path` `rect` `ring` `scatter` `rows_of` `fringe` `speckle`, plus reachability checks and a schematic preview |
| the region | `tools/regions/<key>.py` | the composition: every call is one deliberate decision, positioned by hand |
| the data | `demo/regions/<key>.json` | terrain rows, prop list, named gameplay objects. Written by the region script |
| the look | `tools/render_region.py` | renders the region with the real exported tiles, at 1:1 or zoomed |

```bash
python tools/regions/meadow.py               # compose, validate, write JSON + schematic
python tools/render_region.py meadow --half  # the whole region with real tiles
python tools/render_region.py meadow --crop 74 66 30 17   # one 480x270 screen
```

The region script fails if any objective is unreachable from the start or any terrain character is
outside the legend, so a broken map cannot reach the game.

**Why brushes and not a text grid.** A 176x100 region is 17,600 characters per layer. Nobody edits
that twice. Brushes keep the composition editable ("move the orchard eight tiles west") while still
being authored rather than generated.

**Terrain legend** (one character per tile; `SOLID` in mapkit decides what blocks walking):

```
G grass      , flowery grass   ' tall grass    o orchard grass
p dirt road  c cobble          q flagstone     S stone stair
w deep water ~ shallow water   = bridge deck
X cliff      # mountain        M masonry       h hedge
f crop       d ploughed        R trodden earth s sand      F woodland
```

## 3. The rule that makes it read

**Carve rooms out of forest; never scatter props on open grass.** Region 1 starts as solid
woodland, and rooms are cut into it with blobs, corridors with paths. What is left over stays
woodland. That is what makes a Zelda overworld legible: enclosed rooms twenty to forty tiles
across, joined by openings eight to eleven tiles wide, never open field. Region 1 lands at 39%
walkable.

Four more rules learned building it, each one from a render that looked wrong:

* **Roads run along the axes with dog-legs.** A tiled diagonal road is a staircase of tan blocks,
  the ugliest thing a top-down tile map can do.
* **Flowery ground is a scatter, not a carpet.** Every tile being the flower variant reads as
  confetti; about a quarter of them is right.
* **Height reads through a light-to-dark ramp, not outlines.** A raised mass shows two courses of
  face on its south side: surface, 1px lip, face, base shadow. If the face is the same value as the
  top, the cliff looks like a floor.
* **Every natural prop needs a shadow.** Without one, trees and stones float.

**Interiors.** A dungeon is a region too (`tools/regions/crypt.py`), registered as `interior` in
`REGION_DEFS`: its rooms are one screen each (30x17 tiles) on a grid, the camera holds one room at a time, and
walls are `B` with a two-tile top wall so its face shows. It is entered by a stair placed in its host region's
script (the Sunken Crypt's is in Willow Meadows, section 12). See `docs/features/SUNKEN_CRYPT.md`.

## 4. Historical region-one snapshot: Castle Lumen, the Outer Ward, Willow Meadows

176 x 100 tiles (2816 x 1600 px), 5.9 x 5.9 screens. Source: `tools/regions/meadow.py`.
Reading north to south:

| Rows | What |
|---|---|
| 0-10 | mountains beyond the castle, drawn a shade darker so they read as distance |
| 3-18 | Castle Lumen: keep, four spires, curtain wall, four wall towers, two bastions, the Great Gate |
| 19-22 | the rock shelf and its cliff face, cut by the Grand Stair |
| 23-42 | the Outer Ward: plaza, fountain, avenue, cross street, keepers' houses, town wall |
| 43-100 | Willow Meadows |

The meadows' rooms, and what each is for:

| Room | Where | Holds |
|---|---|---|
| Gate Green | south of the town gate | the formal approach, first fighting ground |
| the Farm | west | wheat and ploughed fields behind hedges, windmill, barn, a beacon |
| the Orchard | east | blossom rows, one of the two chest spots (the other is the farm's south lane; at most one holds a chest per run), a beacon |
| **Kingshill** | centre | the ring of twenty standing stones, the waystone, King Shroomp |
| the Willow Pond | south-west | willows, ducks, a beacon |
| the Fairy Spring | west, tucked away | a ring of rocks around a spring |
| the Ford | east | where the ring road crosses the river; the campfire spawn point |
| the Vault Hollow | south-east | the rune gate and the vault the three beacons open |

Gates out: **the Fallen Oak** west to Whispering Woods, **the Reed Bridge** east to Reedmarsh. Both
open once the Meadows are cleared and the hero chooses to press on.

Spawn points, in the order they unlock: the Ward always; Kingshill's waystone once the Meadows are
cleared and carried home; the Ford Camp the moment the hero lights it, kept even if the run is lost.

## 5. Historical hub snapshot (September 10)

The Outer Ward is not a separate screen. You walk out of the town gate and you are in the run; you
walk back through a cleared waystone and you are home. The Ward is a safe zone (`objects.ward`,
`safe: true`): nothing spawns inside it. Keepers stand at their doors and open the same menus the
old hub had.

## 6. Historical region-one art inventory (sizes may since have changed)

New, in the project's palette, all generated procedurally from shared masonry, crown and course
functions so they stay consistent at size:

* `art/97_terrain_cliff.lua` – `tiles_cliff` and `tiles_canopy`: 25-tile autotile sets. Plan tiles
  `t0`..`t15` plus four inner corners, three interior variants for the canopy, and the stacked face
  tiles `ft` `fm` `fb`.
* `art/98_castle.lua` – `castle_keep` 144x128, `castle_gate` 80x96, `castle_tower` 32x80,
  `castle_spire` 32x112, `castle_bastion` 48x64, `castle_wall` 16x48 (tiles horizontally),
  `town_gate` 48x48, `waterfall` 16x64 (2 frames), `tiles_stair`.
* `art/99_flora_farm.lua` – `tree_oak2`, `tree_blossom`, `tree_willow`, `tree_pine`, `menhir` 16x32,
  and `tiles_farm` (wheat x2, young crop, ploughed, hedge).

Landmark architecture is the deliberate exception to the 32x32 cap; see
`docs/design/ART_DIRECTION.md` section 1.

## 7. Historical region-one implementation (September 10; superseded)

Wired and playable. `buildWorld` (`src/game/world.js`) loads `demo/regions/meadow.json` (embedded into `index.html` by
`tools/build_demo.py` as `window.__REGIONS`) and autotiles it with the same rules
`tools/render_region.py` previews with, so the preview and the game agree.

**The loop at that time; not the current return or loss contract.**

```
Title -> the Outer Ward (safe, menus open, no clock)
     -> walk south through the town gate: THE RUN BEGINS, the portcullis drops behind you
     -> Willow Meadows: farm, light beacons, open the vault, find the camp
     -> walk into the Kingshill stones: King Shroomp wakes
     -> kill him: dawn breaks and the choice opens
          GO HOME  -> bank everything: acorns, the clear, mastery, hero unlocks
          PRESS ON -> the two gates open and the whole run is at stake
     -> stand in the cleared waystone and press Enter to go home at any time
```

**What each piece did at that time.**

* **The Ward is a place, not a screen.** Keepers stand at their doors; walk up and press Enter for
  the same menus the old hub had, drawn over a paused game. Nothing spawns inside, the quest clock
  does not run, and one-run boosts are only spent when you actually leave.
* **The gate shuts behind you** (`sealWard()`), so the Ward cannot be used as a bolt-hole. The only
  ways home are a cleared waystone or giving up from the pause screen.
* **Spawn points** are chosen at the town gate: the Ward always, the Ford Camp once you have lit it
  (kept even if that run is lost, in `META.camps`), and the Kingshill waystone once the region has
  been cleared and carried home.
* **Beacons, vault, chest, camp** are props with state, triggered by walking into them. Three
  beacons open the rune gate; the vault's roll is weighted towards new weapons. The free chest is
  rolled per run over the spots in `objects.treasure` (40% farm, 40% orchard, 20% none); a chest
  tile must stay clear of solid props or the lid can never be reached.
* **The gates west and east** name what lies beyond them and say it is not built yet.
* **The camera lifts 46px while you are in the Ward** so Castle Lumen looms over the town instead
  of sitting off-screen.

**Debug harness** (`?dbg=1`, `window.__MS`): `ward()`, `start(spawnKey)`, `warp(tx, ty)`,
`toStone()`, `tick(frames)`, `render()`, `menu(kind)`, `press(key)`, `choose('home'|'on')`,
`obj(name)`, `screen`, `HUB`, `META`, `PROPS`. `tick` stops at the choice screen and at any open
menu. Note that the autopilot (`B`) is poor on this map: it was written for open fields and gets
stuck in the corridors, so drive tests with `warp` instead.

## 8. Historical build order (superseded by MUST_FIXES.md)

1. **Region 1 polish now that it is playable**: arena width at Kingshill against real crowd sizes,
   corridor widths, more canopy variants, water with foam edges, a stair balustrade that reads.
2. **Atmosphere pass** (the cheap modern-feel bundle): quantised light layer, emissive bloom from
   palette letters, per-region grading, particles, hitstop. This is where the castle at dusk earns
   its keep.
3. **Whispering Woods** and **Reedmarsh** to the same standard, then their bosses. A second region
   needs the world to hold two at once: `buildWorld` currently loads one region's JSON, so this is
   where region-to-region travel through a gate gets built.
4. The remaining six regions, tier order, one at a time.
