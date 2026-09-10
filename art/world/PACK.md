# Lumenwild production pack 01

**22 sheets, 363 named tile/prop entries, 432 total frames.** These counts include connectivity masks, material variants and animation frames. They do not mean 363 distinct hand-drawn objects. This pack includes the eight environmental details from the first atlas delivery.

Open `../../export/lumenwild-pack/index.html` for a searchable, animated catalog. It works offline without a server. Every entry links to its Aseprite source, transparent PNG strip and Aseprite JSON. `../../export/lumenwild-pack/manifest.json` is a pack-only manifest with dimensions, tags, durations, source paths and bottom-centre anchors.

## Contents

| Family | Sheets | Entries | Frames |
|---|---:|---:|---:|
| Ground: meadow, woods, marsh, hollow, dunes, frost, ember, citadel, lumen | 9 | 198 | 198 |
| Liquid: river, marsh, ice, lava | 4 | 80 | 144 |
| Cliffs: meadow, sandstone, frost, basalt, limestone | 5 | 40 | 40 |
| Small props | 1 | 25 | 26 |
| Trees: oak, blossom, golden, pine, snow pine, dead oak | 1 | 6 | 6 |
| Structures: boardwalk, rails, broken planks, stair, paving | 1 | 6 | 6 |
| Earlier environmental detail sheet | 1 | 8 | 12 |

All production art is built through the project's Lua/Aseprite pipeline using its existing palette. Terrain and small props are 16×16; trees are 32×32. The pack is native pixel art, independent of the generated world painting. The terrain families deliberately share geometry and change material ramps, so a level builder can swap biomes consistently.

## Placement contract

- **Ground:** `ground_0` is flat; `ground_1` through `ground_3` add sparse marks. Prefer flat ground near dense combat. `path_fill` fills an entire tile; `paving` provides a stone-like repeat.
- **Path masks:** `path_00` through `path_15` use N=1, E=2, S=4, W=8. Bits mean a connecting path neighbor. `path_05` runs north–south; `path_10` runs east–west; `path_15` is the crossing. These are narrow visual path strips over traversable ground, **not** collision corridors. Give combat routes their own broad walkable areas.
- **Shore masks:** `shore_01` through `shore_15` use the same bits, but here a bit means adjacent **land**, not adjacent water. Place a shore on the liquid tile. `surface` has no adjacent land. For isolated diagonal land, overlay the transparent `inner_nw`, `inner_ne`, `inner_se` or `inner_sw` on a surface tile. Cardinal shores already cover their corner joins. All liquid surfaces and cardinal shores have two synchronized 500ms frames.
- **Cliffs:** `cap` includes the upper ledge; stack `face` below it, finish with `base`. Side and corner pieces close edges. These are vertical cliff-face construction pieces, not a complete terrain-height solver. Collision belongs to the level builder.
- **Structures:** `boardwalk` tiles both ways; side rails are oriented for north–south runs. Use the ordinary boardwalk for east–west spans. `broken_planks` has a transparent opening; it does not define a gameplay hazard by itself.
- **Anchors:** terrain uses top-left placement. Props/trees use bottom-centre placement (`x - w/2`, `y - h`) in a y-sorted pass. The manifest's anchor describes that prop convention; do not offset terrain by it.
- **Animation:** index frames using the named tag's inclusive `from`/`to` range and `dur` in milliseconds. The small-prop campfire uses 180ms frames. Static tags still have durations for compatibility with the existing loader.
- **Collision:** assign it explicitly. Flowers, petals, wheat and reeds should usually be non-solid. Give trees a small trunk collision, not a canopy-sized rectangle. Water and cliffs need terrain collision independently of their image alpha.

## Sources and builds

`97_lumenwild_terrain.lua`, `98_lumenwild_objects.lua` and `96_lumenwild.lua` return normal project sprite definitions. `world/pixel_brush.lua` supplies integer-coordinate drawing helpers. Existing castle/farm assets are not part of these counts and have not been replaced.

```powershell
& C:\dev\aseprite\build\bin\aseprite.exe -b --script C:\dev\pixel-art\tools\build.lua
python C:\dev\pixel-art\art\world\build_pack.py
& C:\dev\aseprite\build\bin\aseprite.exe -b --script C:\dev\pixel-art\art\world\compose_pack.lua
```

The exporter only exports this pack's sheets, validates frame dimensions/counts against the manifest, and builds the catalog. The scene composer creates `production-sample.aseprite` with separate ground, detail and tree layers and a 3× preview. The sample is an assembly check, not a designed combat level. Rebuilding that sample replaces its generated Aseprite file; save edited variants separately.

The asset sheets are ready to reference through the existing sprite loader after the usual demo bundle rebuild. This delivery does not place them in live terrain, change region generation, or define new combat behavior. Next art priorities: detailed biome-specific landmark kits, broader shoreline geometry, canopy edge tiles, gates with open/closed states, and creature animation sets.
