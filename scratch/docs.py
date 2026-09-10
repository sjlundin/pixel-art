import re

# ---------------------------------------------------------------- ART_DIRECTION: the landmark exception
p = 'docs/ART_DIRECTION.md'
s = open(p, encoding='utf-8').read()
s = s.replace("""| Title logo | 96x32 | UI only, the single exception to the 32px cap. |

Rule: stay at 16x16 unless something genuinely cannot read there. Never exceed 32x32.""",
              """| Title logo | 96x32 | UI only. |
| Landmark architecture | any | Castle pieces, great trees, cathedrals. See below. |

Rule: stay at 16x16 unless something genuinely cannot read there. Actors and props stay within
32x32: hero, enemies, trees, buildings, weapons, FX.

**The landmark exception.** Architecture that the world is arranged around may be as large as it
needs to be, because a castle drawn at 32x32 is a cottage. Authorised on 2026-09-09 for landmarks,
characters and bosses that the smaller cap would not do justice. Current landmarks: `castle_keep`
144x128, `castle_spire` 32x112, `castle_gate` 80x96, `castle_tower` 32x80, `castle_bastion` 48x64,
`town_gate` 48x48, `waterfall` 16x64. Rules for them:

* Compose them procedurally from shared functions (masonry course, battlement, roof course, arched
  window, banner), never as a typed grid. A 144x128 keep typed by hand cannot stay consistent with
  a 16x48 wall segment, and the shared functions guarantee it does.
* A landmark is anchored at the bottom-centre of one tile and drawn in the y-sorted pass, so it
  overlaps upward into the screen. That is how a keep behind a wall reads as being behind it.
* Repeating parts (curtain wall) are one tile-wide sprite that tiles horizontally, so a wall can be
  any length.
* Keep the palette and the top-left light. Pale ashlar is `w L E k K`; blue slate roofs are
  `c B b`; gold is `Y o`; lit windows are `Y o` and unlit ones `k K`, never mid-blue, or they read
  as banners.""")
open(p, 'w', encoding='utf-8').write(s)

# terrain conventions into the backlog section
s = open(p, encoding='utf-8').read()
s = s.replace("""Still wanted:""", """Done for 2.0 region 1 (`art/97_terrain_cliff.lua`, `98_castle.lua`, `99_flora_farm.lua`): the cliff
and canopy autotile sets, Castle Lumen, four trees, the farm tiles, the Kingshill menhir.
Conventions set:

* **Autotile sets** for raised masses use a 16-tile cardinal mask (`t0`..`t15`, N=1 E=2 S=4 W=8,
  a set bit meaning open ground on that side) plus four inner corners (`in_ne`..`in_nw`) and the
  stacked face tiles `ft` `fm` `fb`. Interior variants are `t0b`, `t0c`; without them a wood reads
  as a quilt.
* **Height** reads through a light-to-dark ramp down the south face, never through outlines:
  surface, 1px lip, face body, base shadow. The face body's shadow columns run its full height so
  stacked courses read as one wall, and its horizontal variation repeats every four rows so the
  middle course tiles against itself.
* **Ground tiles stay calm.** A pattern with five values across sixteen pixels reads as a fence.
  Two or three, sparsely broken, reads as stone.
* **Trees** are 32x32, built from `crown()` (an outlined ellipse in three tones, lit top-left) and
  `trunk()`. Species is carried by silhouette alone: round oak, cloud blossom, drooping willow,
  conical pine.

Still wanted:""")
open(p, 'w', encoding='utf-8').write(s)
print('ART_DIRECTION updated')

# ---------------------------------------------------------------- README
p = 'README.md'
s = open(p, encoding='utf-8').read()
s = s.replace("| `tools/realm_map.py` | The realm's macro grid (1 char = 3x3 tiles) and its preview renderer (`--scale N` -> `scratch/realm_map.png`). Needs Pillow. |",
              """| `tools/mapkit.py` | Map authoring brushes (blob, path, ring, scatter, fringe) plus reachability checks and a schematic preview. Needs Pillow. |
| `tools/regions/*.py` | One hand-composed region each. Running one writes `demo/regions/<key>.json` and a schematic. |
| `tools/render_region.py` | Renders a region with the real exported tiles, at 1:1 or zoomed. The quality gate before anything is wired into the game. |
| `tools/realm_map.py` | The superseded 80x34 macro-grid sketch of the whole realm. Kept for reference only. |""")
s = s.replace("* `docs/WORLD.md` – the realm bible: the hand-authored overworld (`tools/realm_map.py`), nine regions, gates, spawn points, area-by-area build order.",
              "* `docs/WORLD.md` – the realm bible: how a region is authored, the rules that make a map read, region 1 in full, and the build order.")
s = s.replace('## Contents (99 sprites)', '## Contents (135 sprites)')
s = s.replace("""* **Realm props** (`art/95_realm.lua`):""", """* **Region 1 terrain** (`art/97_terrain_cliff.lua`): `tiles_cliff` and `tiles_canopy`, 25-tile autotile sets
  (plan tiles `t0`-`t15`, four inner corners, canopy interior variants `t0b`/`t0c`, stacked face tiles `ft`/`fm`/`fb`).
* **Castle Lumen** (`art/98_castle.lua`): `castle_keep` 144x128, `castle_gate` 80x96 (sealed doors, crown seal),
  `castle_tower` 32x80, `castle_spire` 32x112, `castle_bastion` 48x64, `castle_wall` 16x48 (tiles horizontally,
  `plain` + `slit`), `town_gate` 48x48, `waterfall` 16x64 (2 frames), `tiles_stair` (tread, rail).
* **Flora and farmland** (`art/99_flora_farm.lua`): `tree_oak2`, `tree_blossom`, `tree_willow`, `tree_pine` 32x32,
  `menhir` 16x32, `tiles_farm` (wheat x2, young crop, ploughed, hedge).
* **Realm props** (`art/95_realm.lua`):""")
open(p, 'w', encoding='utf-8').write(s)
print('README updated')

# ---------------------------------------------------------------- GAME_DESIGN pointer
p = 'docs/GAME_DESIGN.md'
s = open(p, encoding='utf-8').read()
s = s.replace("""**2026-09-09, later the same day:** the grid of four recoloured lands below was judged too lazy for the game we want.""",
              """**2026-09-09, third pass:** the hub moved to the foot of Castle Lumen and region 1 (Castle Lumen, the Outer Ward,
Willow Meadows) is now designed and drawn for real: `docs/WORLD.md` has the topology, the authoring pipeline and the
region spec; `tools/regions/meadow.py` is the composition; `art/97`-`99` are its tiles, castle and flora. It is not
yet wired into `demo/game.js`, which still runs the slice described below.

**2026-09-09, second pass:** the grid of four recoloured lands below was judged too lazy for the game we want.""")
s = s.replace("""1. Sign-off on the realm picture (`docs/WORLD.md`), then build it area by area in the order of WORLD.md section 6,
   starting with the macro-grid world builder and Willow Meadows.""",
              """1. Wire region 1 into the game (`docs/WORLD.md` section 7, step 1): load `demo/regions/meadow.json`, autotile with
   the rules in `tools/render_region.py`, draw props y-sorted with shadows, fold the hub in as the safe Outer Ward,
   put King Shroomp at Kingshill, hook the beacons, vault, camp and the two gates.""")
open(p, 'w', encoding='utf-8').write(s)
print('GAME_DESIGN updated')
