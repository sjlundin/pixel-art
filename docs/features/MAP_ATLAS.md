# Map atlas and destination navigation

The map uses the approved illustrated-world concept: dark slate framing, a large map canvas, and one sidebar shared by the World and Local views. Quests and Waypoints are separate layers. Selected rows have a gold border as well as a color change.

## Working behavior

- **M / Tab** opens the map on the local atlas of the current region; the scale you last used (local or world) is remembered for the rest of the session, and a new region snaps back to where you stand. **R** switches scale; in the world view it opens the selected discovered region's local atlas. Inspecting another region does not move the player, start a run, discover a waypoint, or advance that region.
- **Q / E** selects Quests / Waypoints. Click rows or use Up / Down to select; long lists have pages and support wheel scrolling over the sidebar.
- Quests derive their next objective from the existing Morrel, Violet, Lanternrest, Fern, lost-book, and woodland-errand flags. One focused quest marker is visible. The sidebar shows only its current instruction.
- Local Waypoints lists the region waypoint, Maple Garden where applicable, camps, connecting trails and guardian waystones. These are walking destinations; only the actual region waypoints offer fast travel in world view.
- **Places [O]** optionally expands the local Waypoints layer to include treasure, beacons, shops, and other landmarks. It starts off, keeping the everyday map calm without removing access to those details.
- **Set destination** tracks one destination for the current expedition. **X** clears it. Tracking follows the live quest target when an objective changes and clears when that tracked quest disappears. During play the destination is a gold mark on the corner minimap; there is no bearing box under it any more. There is no automatic walking.
- Local routes use the real collision grid and the hero's foot box. Routes use reachable ground near solid interaction props, never a line through walls or water. An unreachable destination has no drawn route. Cross-region guidance leads to the relevant open trail, then resolves the destination inside the next region.
- **Fast travel** still starts only from Maple Garden and requires a discovered, built region. Locked and future places cannot teleport. **Bank & rest** remains available from town during an expedition.
- Drag or use WASD to pan the local atlas; wheel or +/- zoom; **0 / Fit** fits the region; **C** returns to the current region and centers the player; **L** toggles labels. Each region remembers its pan and zoom for the expedition. Escape / M closes the map.

## Artwork and limits

`art/maps/realm-atlas.png` is an AI-generated illustrated overview made with the built-in image tool. It is approved-direction cartographic artwork, not collision geography or a strict palette-limited sprite sheet. Its annotated trail shows the relationship between the two built regions. The local atlas renders actual authored terrain, landscape overlays and scenery; only its route geometry is a collision-checked walking route. Unbuilt regions remain future destinations.

The generated background has no baked-in interface or pins. Labels, selection, discovery and actions are rendered from live state. The art prompt is saved beside the image. World map location indicates the current region; the local map gives exact player position. The local renderer deliberately retains the actual geography rather than displaying the more oblique terrain in the inspiration board.

## Ownership and verification

`ui_map.js` owns atlas state, local artwork caching and input; `map_entries.js` adapts existing game data into entries; `map_render.js` owns the shared layout and local map; `map_world.js` draws the illustrated overview; `map_navigation.js` owns collision-aware routing and the compact in-game bearing. All are ordinary source fragments in `ORDER.txt`.

`tests/runtime/map_navigation.cjs` covers collision detours, closed passages, approachable props, discovery, preview isolation, cross-region tracking and changing quest objectives. `tests/browser/map_atlas.cjs` uses real pointer/keyboard input for tabs, rows, panning, zoom, tracking, close and remote browsing, and captures both map layers. Existing map and travel browser tests continue to cover map pause behavior, live marker status, bounds, save persistence and town-only fast travel.
