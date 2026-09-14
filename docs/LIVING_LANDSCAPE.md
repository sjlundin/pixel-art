# Living Landscape

## Responsive environment — September 12, 2026

The playable meadow and woods now have local wildlife routines. Four koi swim in
the garden pond; four farm animals forage in the yard; two hedgehogs and a squirrel
wander near their woodland homes. They retreat from an approaching hero, settle,
and return to their home area. Owls turn to watch the hero. Animals respect terrain
and prop collision, koi stay in water, and their movement never alters the map or saves.

Butterflies visit existing flower beds, plants bend as the hero brushes past, koi
leave small wakes, and sparse ripples appear only on water. Spores drift above
glowcap beds, leaves fall around the Hollow Oak, and waterfall spray stays local.
Warm insects circle garden and woodland lanterns; the three Mirror Spring lanterns
attract them only after being lit through the existing errand.

These additions reuse the existing sprite sheets and palette. The simulation pauses
with gameplay; new motion is disabled by the system reduced-motion preference.
Emission is capped at 90 accents per frame and distant wildlife rests. Garden,
meadow and woods review pages advance the same environment simulation.

Rebuild with `py -3 tools/build_demo.py` and `py -3 tools/build_woods_review.py`.
Run `node tools/check_environment_runtime.cjs` and, with Playwright available,
`node tools/check_environment_browser.cjs`. The checks exercise retreat/settling,
habitat boundaries, collision immutability, pause, seven rendered locations and
reduced-motion pixels. Captures are written to `scratch/environment/`.

## Landscape asset library

[Open the catalog](../export/living-landscape/index.html) or [view the four scene recipes](../export/living-landscape/scenes.png).

Five native Aseprite sheets contain **132 named entries / 143 frames**, using 23 colors
from the existing palette. The playable Willow Meadows now uses all five sheets in
ten authored planting beds: 263 terrain cells, 71 swaying plants and six small trees.
Beds dress Gate Green, the farm margin, orchard, pond, spring and eastern meadow.
Roads and objective approaches remain clear; these additions have no collision.

Placement lives in `tools/living_landscape.py`, called by the meadow authoring script.
Rebuild with `py -3 tools/regions/meadow.py` then `py -3 tools/build_demo.py`.
The demo build registers the five existing exports automatically. Ground and detail
layers draw before actors; plants and trees use the existing depth-sorted object pass.
Meadow grass blends into the established ground palette at 40% opacity.
Run `node tools/check_living_browser.cjs` with Playwright available for browser checks.

| Sheet | Contents |
|---|---|
| `life_ground` | 36 opaque 16px tiles: pale, gold, rose and volcanic sand; dry, wet, clay and peat mud; meadow, shade, dry and moss grass. Three texture arrangements per material. |
| `life_edges` | 64 transparent 16px patches: sand, mud, grass and moss, each with 16 connectivity masks. |
| `life_details` | Eight transparent 16px stamps: ripples, shells, pebbles, cracks, tracks, puddle, leaf litter and petals. |
| `life_plants` | 15 entries: short/tall/dry/beach grasses, cattails, fern, clover, berry bush, mushrooms, daisies, poppies, cornflowers, lavender, buttercups and heather. Eleven have two-frame sway at 600ms/frame. |
| `life_trees` | Nine 32px entries: oak, birch, aspen, pine, willow, rowan, copper beech, blossom and dead snag. |

## Build and files

Run `python tools/build_living_landscape.py` with Pillow installed and the project's
Aseprite binary at `C:/dev/aseprite/build/bin/aseprite.exe`. It uses the shared palette
and builder helpers, builds only this pack, and preserves the global manifest and
other pack exports. A full `tools/build.lua` run also discovers the new Lua source.

- Authoring: `art/99_living_landscape.lua`.
- Editable files: `aseprite/life_*.aseprite`.
- Horizontal sheets and Aseprite JSON: `export/life_*.png` and `.json`.
- Individual named strips, manifest, searchable offline catalog, 6x contact sheets,
  PNG and animated GIF scene recipes: `export/living-landscape/`.

The shared builder now restores tag ranges after creating all frames: Aseprite can
otherwise expand earlier tags when later frames are appended. Existing packs will
receive this correction on their next rebuild.

## Placement contract

Draw opaque terrain first, transparent patches/details second, and plants/trees in
the object pass sorted by their bottom-center origin. The manifest records origins,
layers, frame ranges and durations. Collision defaults to false for this decorative
library; map authors should assign a trunk footprint if a tree is meant to block movement.

Terrain variation suffixes `_0`, `_1`, `_2` are alternatives, not animation frames.
Choose once per map coordinate so they do not flicker. Ground is roughly 96% flat
color. Add texture stamps sparingly and concentrate flowers along route edges.

Edge tags use `N=1, E=2, S=4, W=8`: set a bit for a neighbouring tile of the same
patch material. `0` is an isolated patch; `15` is a filled center. Place these over
opaque ground. These four-neighbour masks cover basic paths and patches; they do
not encode diagonals or provide a complete 47-tile corner system. Irregular concave
junctions may need a detail stamp or a hand-authored corner. Sand edges use gold
sand and mud edges use wet mud; the other ground colors remain texture swatches.

## Validation

The build checks frame dimensions, opaque ground and matching tile borders, palette,
nonempty frames, unique nonoverlapping tags and straight-run edge compatibility.
Results are in `export/living-landscape/validation.json`. Contact sheets and assembled
scenes were inspected at integer zoom. The browser catalog supports family filtering,
text search, local downloads and reduced-motion scene previews.
