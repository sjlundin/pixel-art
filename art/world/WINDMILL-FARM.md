# Windmill Farm asset pack

The western farm of Willow Meadows: barn, granary, drying shed, mill-yard equipment, vegetable beds,
fences, irrigation channels and small animated critters. **25 sheets, 85 named entries, 111 frames**,
counting growth stages, fence parts, gate states and the 16 water-connectivity masks. Everything is
native Lua/Aseprite pixel art in the fixed project palette (`art/99_windmill_farm.lua`, helpers in
`art/world/pixel_brush.lua`), exported as transparent PNG strips with named frame tags.

This file was rewritten on 2026-09-14 from the pack manifest and `tools/build_farm.py` after the
original was destroyed by concurrent writes (5,836 NUL bytes, no text left).

## Open the delivery

* `export/windmill-farm/index.html`: searchable, animated catalog; works from disk.
* `export/windmill-farm/contact-sheet.png`: every entry at integer scale, grouped by family.
* `export/windmill-farm/manifest.json`: ids, sizes, frame ranges, durations, anchors and file links.
* `export/windmill-farm/sprites/<sheet>__<tag>.png`: one strip per named entry.
* `export/windmill-farm/farm-after.png`, `mill-yard.png`, `barn-yard.png`: the farm assembled in the
  real region through `tools/render_region.py`; `farm-before.png` is the farm before this pass.
* `export/windmill-farm/layers/`: ground and object layers of that assembly, and
  `art/world/windmill-farm.aseprite` the same assembly as an editable two-layer document.
* `demo/map-review.html`: the live renderer with Windmill, Barn yard and Harvest rows shortcuts.

## Contents

| Sheet | Size | Kind | Entries |
|---|---|---|---|
| `farm_barn` | 96x80 | building | `closed`, `open` |
| `farm_granary` | 48x64 | building | `idle` |
| `farm_drying_shed` | 64x48 | building | `idle` |
| `farm_grain_wagon`, `farm_hayrick`, `farm_beehive`, `farm_cider_press`, `farm_flour_bench`, `farm_tool_rack`, `farm_henhouse`, `farm_dovecote`, `farm_grindstone`, `farm_water_pump` | 32x32 | prop | `idle` (the scarecrow's `idle` has 2 frames) |
| `farm_scarecrow` | 32x32 | prop | `idle` x2 |
| `farm_yard_lantern` | 16x32 | prop | `idle` x2 (flicker) |
| `farm_supplies` | 16x16 | prop | `grain_sack`, `flour_sack`, `seed_bag`, `wheat_bundle`, `apple_crate`, `pumpkin_crate`, `egg_basket`, `milk_churn`, `honey_pot`, `watering_can`, `bucket`, `hand_tools`, `rope_coil`, `wagon_wheel`, `feed_pan`, `mill_sign` |
| `farm_crops` | 16x16 | prop | `wheat`, `pumpkin`, `cabbage`, `beans`, each `_young` / `_growing` / `_ripe` |
| `farm_ground` | 16x16 | tileset | `soil`, `soil_damp`, `stubble`, `wheel_track`, `straw`, `seed_spill`, `clover`, `poppies` |
| `farm_fence` | 16x16 | prop | `rail`, `post`, `end_left`, `end_right`, `broken`, `corner`, `vertical` |
| `farm_field_gate` | 32x16 | prop | `closed`, `open` |
| `farm_irrigation` | 16x16 | tileset | `channel_00` to `channel_15`, 2 frames each (N=1, E=2, S=4, W=8 connectivity bits) |
| `farm_hen`, `farm_rooster`, `farm_goose`, `farm_cat` | 16x16 | critter | `idle` x2, `walk` x2 |

Buildings use the landmark size exception of `docs/ART_DIRECTION.md` section 1. Critters animate in
place; growth stages, gate states and construction pieces are art states with no farming mechanics
behind them.

## Placement contract

* **Anchors.** Tilesets (`farm_ground`, `farm_irrigation`) are placed top-left on the tile grid. Every
  prop, building and critter is anchored bottom-centre (`x - w/2`, `y - h`) and drawn in the y-sorted
  pass, so a barn overlaps the tiles behind it.
* **Collision is authored, never inferred from pixels.** In the game the footprints live in `FARM_SOLID`
  and the `PROPS` table (`src/game/props.js`); the preview renderer mirrors them in
  `tools/render_region.py`. Crops, supplies and critters are non-solid; the meadow runtime suite
  (`tests/runtime/meadow.cjs`) fails if an ambient farm detail gains collision or a farm doorway,
  the mill lane or the farm crossing becomes unreachable.
* **Where things stand** is decided in `tools/regions/meadow.py` (`farm_placements`, the hedge rails,
  the beacon's stone apron at tile 43,60). Move things there, never in the JSON it writes.
* **Animation.** Index frames with each tag's inclusive `from`/`to` range and `dur` in milliseconds
  from `export/manifest.json`; the irrigation water is two synchronised frames.

## Rebuild

```
python tools/build_farm.py              # full: tools/build.lua, then export, catalog, contact sheet, assembly
python tools/build_farm.py --skip-build # after an unchanged art build
```

The script exports the `farm_*` sheets, cuts one strip per tag (and fails on a blank one), writes the
manifest and catalog, renders the farm crops through `render_region.py`, saves the two-layer Aseprite
assembly with `art/world/save_windmill_farm.lua` and checks that Aseprite's flattened export matches the
Pillow render to within alpha rounding. Then `python tools/build_demo.py` to see it in the game and
`npm test` for the reachability and collision checks.
