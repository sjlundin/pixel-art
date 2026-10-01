# World map and waypoints

New files begin with the hero thinking about fetching a map from Tam beside the south gate. Accept **Take map & quest** to receive the map and the lead to find Morrel at Windmill Farm. Until then, walking out of Maple Garden and fast travel are blocked, and the map and minimap are unavailable. Opening or declining the conversation does not accept it. Existing saves retain map and departure access.

After receiving the map, press **M** or **Tab** while playing or paused to open the map. It opens on the **local atlas** of the region you stand in and afterwards remembers the scale (local or world) you last looked at; a new region snaps both scales to where you are. In the **world map** click a zone or use the arrow keys to select it. While inside Maple Garden, choose **Fast Travel** or press **Enter** to travel to its unlocked waypoint. Outside town the map is for planning only. Grey destinations must be visited on foot first; unfinished regions remain unavailable.

Entering each built zone unlocks its waypoint immediately and permanently in the current save file, including if the expedition is later lost. Accepting Tam's map and lead opens an interactive guide inside the atlas: **Q / Quests**, **E / Waypoints**, **R / Local**, then **Q / Quests** to locate Morrel. Each matching keyboard or button action advances the guide. Progress persists per file, including if the player closes the map or reloads. It also explains **Enter** for destination guidance and **M / Tab** to close. Older saves retain the previous first-waypoint tutorial if still unacknowledged. See [first-map behavior](../features/MAP_ONBOARDING.md).

The Meadows and Woods connect through the Fallen Oak trail in both directions once the route is unlocked. Walk into an open trail entrance to cross without another confirmation. Each zone retains its enemies, pickups, encounters, gates, beacons and remaining clock during the expedition. The arrival offset and a brief cooldown prevent immediately crossing back. The town gate stays open; walking into the garden automatically banks and ends the expedition. The town gate interaction also opens the world map. H asks Recall home? and, on yes, flies the hero home at once. See [current expedition and persistence rules](GAME_DIRECTION.md) and [Expedition Return](../features/EXPEDITION_RETURN.md).

The world view is a connected illustrated realm with live discovery pins. Its portrait identifies the player's current region. **R / Local** opens the selected discovered region's detailed atlas without entering it. The local atlas renders that region's actual terrain, buildings, landscape, trees and bridges, with an exact player marker when viewing the current region.

Both scales share **Quests [Q] / Waypoints [E]** tabs. Quests displays a short list of current objectives and only the focused quest marker on the local map. Waypoints provides travel destinations in the world view and walking destinations (waystones, camps, town and trails) locally. **Places [O]** optionally adds treasure, beacons, keepers and other landmarks to the local Waypoints layer. Details appear only for the selected entry; lists have four rows per page.

The corner minimap also marks live quest targets and ready/available conversations with gold pins,
including Alder east of the town fountain after claiming the ritual chest. Alder remains a point
of interest in local Waypoints after gifting his grimoire. The Quests tab and journal show the
pending gift until collected; nearby player/quest labels use separate positions.

**Set destination** tracks one walking destination per expedition. A dotted local route follows the collision grid; after closing the map the destination is only a gold mark on the corner minimap, so nothing sits over the field during play. Cross-region tracking first points to the connecting trail. Quest targets follow live objective changes. **X** clears tracking. These controls never walk the hero automatically or teleport to camps; world-map **Fast travel** retains the existing town-only rule. The illustrated world trail is schematic; the local route is the collision-checked path.

| Control | Action |
| --- | --- |
| R / World / Local | Switch scale; Local requires a discovered, built region |
| Q / E | Quests / Waypoints |
| Up / Down, [ / ] | Select a list entry |
| + / - or mouse wheel | Zoom between 1x, 2x and 4x |
| WASD / Left / Right, or drag terrain | Pan the local map |
| C / Center | Center on the hero |
| 0 / Fit | Fit the whole region |
| O / Places | Toggle optional landmarks in local Waypoints |
| L / Labels | Toggle place names |
| M / Tab / Escape / Close | Return to the game |

Selection uses a gold border as well as color. Local labels are sparse and may be toggled with L. Per-region pan/zoom and tab selections survive switching views during an expedition. A new expedition resets navigation. Unbuilt destinations remain unavailable and are identified in their descriptions.

Implementation is split between `ui_map.js`, `map_entries.js`, `map_render.js`, `map_world.js` and `map_navigation.js`, bundled in `src/game/ORDER.txt` order. The map reuses the 960x540 menu canvas. The bundler embeds `art/maps/realm-atlas.png`, keeping the generated game page self-contained. Terrain and static props are cached; entries read live state every render. Travel calls guarded gameplay functions in `src/game/run.js`. See [the feature notes](../features/MAP_ATLAS.md) for artwork limits and behavior.

Rebuild with `npm run build`. Run `npm run test:browser -- map world_travel` for map layout, real input, navigation, pause and travel checks. The test runner builds a private snapshot and prints its screenshot report path. `tests/runtime/map_navigation.cjs` verifies collision routing, preview isolation and live destination updates.

Travel checks: `node tests/runtime/world_travel.cjs` and `node tests/browser/world_travel.cjs`. Browser captures are written to the printed run's `world-travel/` directory; the browser check covers real movement through both trails and the town gate, pointer/keyboard travel, and persistent save reloads.
