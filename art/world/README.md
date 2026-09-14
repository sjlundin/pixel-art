# The Lumenwild

A first visual world for Meadow Survivors: warm village paths, blossom orchards and an old hill; the luminous cathedral in the middle distance; two increasingly dangerous journeys toward a ruined crown.

Open `index.html` in a browser, or serve the repository and visit `/art/world/`. Drag to pan, scroll to zoom, select a region to look closer, and use **Whole realm** to return. The focused map also accepts arrow keys, +/−, and Home. Landmarks, route sketches, ambient particles, and a first-arrival state can be toggled independently. Reduced-motion preferences disable particles.

## Delivered files

| File | Purpose |
| --- | --- |
| `../../export/world/lumenwild.png` | Original generated visual map, 1254 × 1254 pixels. |
| `lumenwild.aseprite` | Editable Aseprite document: nine geographic crop layers, a hidden anchor guide, twelve named landmark slices. |
| `../../export/world/lumenwild-aseprite.png` | Flattened Aseprite round trip; verified pixel-identical to the original plate. |
| `realm-data.js` | Region descriptions, difficulty tiers, prerequisites, ten route sketches and progression intent. Coordinates normalized to 1000 × 1000. |
| `../../export/world/realm-data.json` | Portable copy of that design data for future engine integration. |
| `../96_lumenwild.lua` | Eight independently authored production-size environmental accents using the existing palette. |
| `../../aseprite/lumenwild_details.aseprite` | 16 × 16 sprite strip with eight named tags and twelve frames. |
| `../../export/lumenwild_details.png` and `.json` | Engine-ready sprite sheet and Aseprite metadata. |
| `../../export/world/details-preview.png` | Six-times nearest-neighbor contact sheet of all new detail frames. |

The large image is an AI-generated **art-direction plate**, subsequently organized in Aseprite. Geographic layers separate rectangular areas of the plate; buildings, trees and water are not individual cutouts. The art evokes SNES adventure maps, but the large plate is not a strict 16 × 16 tiled or palette-limited game map. The separately authored detail sheet follows the existing 16 × 16 size and palette conventions.

The atlas is a **visual explorer**, not a new combat mode. Its route lines are topology sketches, not precise walking paths. Region markers locate areas rather than collision boundaries. It does not replace the existing four-region world, change saves, unlock characters, or implement the proposed new bosses. The rebuilt demo contains the new detail sheet for later use, but it is not yet placed in its terrain.

## The journey

Start in Willow Meadows. Clearing Kingshill offers the established bank-or-risk choice, then opens both Whispering Woods and Reedmarsh. The western route climbs through Haunted Hollow into Frozen Crown. The eastern route crosses Scorched Dunes toward Ember Peaks. Clearing both Hollow and Dunes restores the approach to Lake Lumen. The Cathedral yields the final seal; either mountain route reaches the Citadel plateau. Entering the final keep requires both the seal and a cleared mountain route.

Every region should have three beacons, a vault, a boss arena, an optional story detour and a recognizable safe approach. These remain design requirements, not claims that all of those objects are present in the concept painting. Keep the whole realm visible from the first arrival: distant goals create anticipation even while gates remain shut.

Three weapon slots initially; a fourth through the shrine. Rerolls belong to permanent progression with limited run charges. Reuse the existing weapon evolution and resonance systems. Character affinities should help a route, never make a character mandatory. Before committing to press on, show: **“If you die, you lose everything unbanked from this run.”**

## Build on it, one playable area at a time

1. **Willow Meadows vertical slice.** Rebuild the village approach, fairy stone, windmill, pond, Kingshill ring and two gated exits with real tiles. Use 16 × 16 tiles, existing 16 × 16 heroes and the new accent sheet. Aim for an initial 96 × 80 tile area, then tune against actual combat density. This is a proposed local area size, not the pixel dimensions of the atlas.
2. **Protect movement first.** Reserve a roughly 28 × 20 tile hill arena and at least 6–8 tiles of usable width on major combat routes. Keep decorative flowers non-solid. Define water, cliff and tree collisions explicitly. Flood-fill the walkable layer from spawn to objectives and gate approaches; test with gates both closed and open.
3. **Layer the world.** Separate ground, shore, blocking terrain, lower props, overhead canopy, animated water, ambient details and gameplay objects. Preserve readable ground while concentrating detail around the edges. Aseprite's geographic plate layers provide reference crops; replace them progressively with real production art.
4. **Add life locally.** The new sheet supplies flowers, fallen petals, a water lily, swaying reeds, stepping stones, a flickering stone lantern, a pulsing runestone and an animated glowcap. The explorer adds snow, petals, water glints and embers, but these particles are illustrative and are not game simulation.
5. **Expand into Woods and Marsh.** Finish their tile sets, bottleneck gates and looping arenas before implementing their new bosses. Reuse the same interaction and metadata contract for every later region.

`../../archive/realm_map.py` remains the earlier 80 × 34 macro-grid draft. Its wide layout and these square illustration coordinates are different spaces; do not use one as the other's collision map. Preserve the nine-region topology from `../../docs/design/WORLD.md`, then revise the gameplay grid around measured arena and corridor sizes.

## Rebuild

From PowerShell:

```powershell
& C:\dev\aseprite\build\bin\aseprite.exe -b --script C:\dev\pixel-art\art\world\build_atlas.lua
& C:\dev\aseprite\build\bin\aseprite.exe -b --script C:\dev\pixel-art\tools\build.lua
& C:\dev\aseprite\build\bin\aseprite.exe -b C:\dev\pixel-art\aseprite\lumenwild_details.aseprite --sheet-type horizontal --sheet C:\dev\pixel-art\export\lumenwild_details.png --data C:\dev\pixel-art\export\lumenwild_details.json --list-tags --format json-array
python C:\dev\pixel-art\tools\build_demo.py
python -m http.server 8777 --bind 127.0.0.1 --directory C:\dev\pixel-art
```

The atlas source is stored outside the ordinary `aseprite/` sprite directory, so the normal bulk sprite exporter does not accidentally turn the world plate into a gameplay sprite strip. Re-running `build_atlas.lua` reconstructs the document from the plate and replaces the generated `.aseprite`; save hand-edited variants under a new name before rebuilding.
