# World map and waypoints

Press **M** or **Tab** while playing or paused to open the **world map**. Click a zone or use the arrow keys to select it. While inside Maple Garden, choose **Fast Travel** or press **Enter** to travel to its unlocked waypoint. Outside town the map is for planning only. Grey destinations must be visited on foot first; unfinished regions remain unavailable.

Entering each built zone unlocks its waypoint immediately and permanently in the current save file, including if the expedition is later lost. The first unlock pauses play for a tutorial: **M** opens the world map, **Enter / Escape** continues, and tapping the tutorial opens the map. Its acknowledgement is saved once per file. Existing saves receive missing waypoint fields automatically and discover waypoints when entering zones.

The Meadows and Woods connect through the Fallen Oak trail in both directions. Walk into a trail entrance to cross, with no guardian clear or confirmation required. Each zone retains its enemies, pickups, encounters, gates, beacons and remaining clock during the expedition. The arrival offset and a brief cooldown prevent immediately crossing back. The town gate stays open; returning to the garden pauses combat and the expedition clock. The town gate interaction also opens the world map. **Bank & Rest** on the map while in town secures carried rewards and ends the expedition; switching heroes in town also banks the current expedition before starting fresh.

Press **R** or choose **Local Map** for the detailed field atlas. It renders the region's actual terrain, buildings, trees, bridges and scenery, with named landmarks and live objective markers. Keeper symbols appear when zoomed in. Click a symbol for its description and current status.

| Control | Action |
| --- | --- |
| R / World button | Switch between world map and local atlas |
| + / - or mouse wheel | Zoom between 1x, 2x and 4x |
| Arrow keys / WASD | Pan; hold to continue moving |
| Click terrain | Center that point and zoom in |
| C / Center | Center on the hero |
| 0 / Overview | Fit the whole region |
| L / Labels | Toggle place names |
| M / Tab / Escape / Close | Return to the game |

The portrait always marks the player, the dashed gold border marks the safe garden, and the distance scale represents ten world tiles. The sidebar shows beacon progress, vault state and the selected place. Collected treasure is muted; lit beacons are gold; open region gates use green arch symbols. Unbuilt destinations are identified in their descriptions.

Implementation lives in `src/game/ui_map.js`, bundled in `src/game/ORDER.txt` order by `tools/build_demo.py`. The map reuses the 960x540 menu canvas. Actual terrain and static props are cached once per world instance; interactive markers read live state every render. Travel actions call guarded gameplay functions in `src/game/run.js`; the local atlas only reads world state. A new world resets the cache, zoom and selection.

Rebuild with `python tools/build_demo.py`. With Playwright available on `NODE_PATH` and Chrome installed, run `node tests/browser/map.cjs` for real-browser checks of navigation, selection, all marker descriptions, pause behavior, objective states and cache reset. Review captures are written to `scratch/map-review/`.

Travel checks: `node tests/runtime/world_travel.cjs` and `node tests/browser/world_travel.cjs`. Browser captures are written to `scratch/world-travel/`; the browser check covers real movement through both trails and the town gate, pointer/keyboard travel, and persistent save reloads.
