# World and local map concept

![World map with Waypoints selected; local map with Quests selected](07-world-and-local-map.png)

An inspirational UI and art concept generated with the built-in image generation tool on 2026-09-14. The current world/local map screenshots, `src/game/ui_map.js`, and the map and art direction documents informed the text prompt. No reference images were supplied to generation. This is a proposal, not an implemented interface or an approved replacement for the authored geography.

## Interaction proposal

- Keep the map around three quarters of the screen and use one sidebar with mutually exclusive **Quests** and **Waypoints** tabs at both world and local scales.
- **World / Local** changes the map scale; **Quests / Waypoints** changes the sidebar and visible markers. Preserve the selected destination when switching scale, and remember each view's pan and zoom.
- World view shows major regions and discovered zone waypoints. Selecting a row focuses its pin and displays only its details. Opening that region's local map carries the destination into the closer view.
- Local Waypoints lists the zone waypoint and any future player-saved destination pins. Distinguish saved walking destinations from actual fast-travel waypoints. The concept illustrates the alternative local Quests tab; both tabs use the same selection interaction.
- Local Quests shows a short quest list. Selecting a quest reveals its current objective and highlights the relevant location; other quest details stay collapsed.
- **Set destination** establishes one persistent navigation target and a walking route. A destination in another region points toward the connecting trail until that region is entered. Selecting another list item previews it; pressing Set destination replaces the tracked target. This navigation behavior is proposed and still needs implementation.
- **Fast travel** remains limited to unlocked zone waypoints while inside Maple Garden, matching the current game. Outside town, show the short reason beside the disabled action. Future regions remain unavailable.
- Always retain the player marker, the tracked destination, and the exit needed to reach it. Other icons follow the active tab. Show labels on selection or suitable zoom levels. Put any additional marker filters behind a compact optional control rather than displaying every category at once.
- Let the sidebar collapse when the player wants more map space. On narrower screens, use one collapsible bottom panel with the same two tabs.

## Visual direction

A continuous illustrated realm replaces the separate rectangular region thumbnails. The closer atlas uses simplified forest masses, distinct landmark silhouettes, readable paths and bridges, and sparse labels. Dark slate framing, gold selection outlines, and cyan waypoint diamonds connect it to the existing game. Selection also uses borders and icon shapes.

The generated image is deliberately aspirational: scenery is more detailed and the viewpoint more oblique than the production atlas. Its geography and dotted routes are illustrative, not collision-checked paths. Implementation should derive local geography from the real authored maps and validate routes against traversable terrain. The actual game currently lacks the proposed sidebar tabs and persistent walking-destination navigation.

## Generation prompt

```text
Use case: ui-mockup.
Asset type: one inspirational game-map interface concept board for the original pixel-art fantasy game Meadow Survivors.
Primary request: show how a beautiful WORLD MAP and a detailed LOCAL MAP can be presented inside the game with much less information competing at once. Use a shared sidebar that switches between Quests and Waypoints. Make map navigation inviting and easy.
Composition: ONE high-resolution portrait board, approximately 2304 x 2752 pixels, containing TWO complete landscape 16:9 game-interface screens stacked vertically with a narrow dark gutter. Both screens equal width and large, aligned exactly. No laptop/device frames, no external annotation arrows, no marketing title, no giant text below. The top screen is the world map with Waypoints selected; the bottom screen is the local map with Quests selected. Each screen independently feels calm and usable, not like an infographic. Map canvas occupies about 75% of each screen, sidebar 25%. Slim top header and quiet bottom controls; generous margins and clear readable text. Render all text spelled correctly.
Visual style: polished original 16-bit pixel-art fantasy cartography, crisp square pixel clusters and stepped outlines, top-down terrain with small evocative landmark sprites. Warm adventurous Saturday-morning fantasy, miniature pale-stone castle with navy roofs, cozy town, copper-red maples, moss-green meadow, deep blue-green woods, winding blue river, field paths, rounded hills. Existing UI language is dark ink #181425, slate #3a4466, pale cream #c0cbdc, restrained gold #fee761 selections, cyan #2ce8f5 waypoint diamonds, warm brown fine frame. Use these as the palette family. Fine discreet double-line borders and small pixel corner ornaments, plenty of dark negative space. Beautiful and tactile but not brown parchment, not photoreal, not painterly blur, not a generic web dashboard. UI typography is a very legible modest-sized pixel font; labels predominantly mixed case. No heavy bloom or smooth gradients.
TOP SCREEN:
Header left small "THE REALM"; centered simple segmented control "World" and "Local" with World active; top right "Paused" and a small "Close".
Map shows ONE connected and geographically coherent illustrated landscape, NOT separate rectangular terrain thumbnails. Willow Meadows occupies the northeast / upper right, with Castle Lumen above the compact red-maple town Maple Garden. Whispering Woods occupies the southwest / lower left and connects naturally via the Fallen Oak trail. A river ties the geography together. Reedmarsh to the southeast and Haunted Hollow beyond the southwest edge are subdued under simple stepped fog, with only very faint region names and no busy icons. These future lands must be secondary. Short sparse labels: "Willow Meadows", "Maple Garden", "Whispering Woods", "Fallen Oak". No many individual houses or forest labels.
A small portrait marker of Pip, the little hero with blue star cap and red scarf, labelled "You", sits in Maple Garden. Show only TWO unlocked cyan diamond waypoint pins, one near town and one at the eastern entrance to Whispering Woods. The selected Woods diamond has a clear pale-gold focus ring. One thin dotted gold route follows the actual road from Maple Garden west and southwest through Fallen Oak to that selected Woods waypoint. No straight line across mountains or water, and no other quest / treasure / shop / beacon markers.
Sidebar has prominent mutually exclusive tabs "Quests" and "Waypoints", with Waypoints active in cyan and Quests quiet.
Under a small "Discovered" heading, two generous selectable rows:
"Willow Meadows" with secondary "Maple Garden"
"Whispering Woods" with secondary "Western trail" -- this row selected.
One subtle dim line beneath: "More places await discovery".
The lower sidebar contains ONLY the selected destination, a small evocative woodland waystone thumbnail, title "Whispering Woods", status "Discovered", a button "Set destination" and primary button "Fast travel". Tiny helper "Available from Maple Garden". No paragraphs or persistent expedition stats.
Bottom control strip only "Drag to pan", "Scroll to zoom", "Enter: select"; small unobtrusive "Open local map" near the map edge. The selected destination and its marker must visually match.

BOTTOM SCREEN:
Same frame, proportions, sidebar width and controls. Header left "WHISPERING WOODS"; centered "World" and "Local" with Local active; right "Paused" and "Close".
Map is now an evocative top-down local terrain atlas at closer scale, broad calm forest masses framing readable open paths, a stream with a wooden bridge, Lanternrest clearing to the east, Old Ranger Lodge on the west side of that bridge, and a distant hollow tree silhouette. Keep the camera top-down and terrain quiet with grouped, simplified texture and minimal labels.
Sidebar tabs "Quests" active in gold, "Waypoints" inactive but clearly available in the exact same place.
Three short selectable quest rows: selected "The Heart of the Woods", then quiet "The lost book", then quiet "Lost tools". No long descriptions in the rows.
The lower sidebar shows the selected quest title "The Heart of the Woods", a single objective "Speak to Fern at the lodge.", small location "Old Ranger Lodge", and one main button "Set destination".
On the map, Pip's "You" portrait is near Lanternrest to the right. One small gold quest marker at Old Ranger Lodge matches the selected quest. ONE dotted gold walking route follows the open trail across the wooden bridge from the player to the lodge. The region-entry waypoint is a single subtle cyan diamond near the eastern edge, with no label. Labels only "Lanternrest" and "Old Ranger Lodge"; the other forest features remain purely scenery. No treasure, shop, enemy, every-quest, every-beacon or status clutter.
Bottom controls remain quiet: "Drag to pan", "Scroll to zoom", "Center on you".
Constraints: two plausible actual game screens, consistent sidebar tabs on both map scales, large beautiful maps, context details only for the selected item. Selections communicated by shape and border as well as color. All small text comfortably legible with high contrast. No huge legends, no minimap within a map, no permanent quest tracker outside sidebar, no currency or combat HUD, no percentages, no rows of toggle chips, no watermarks. This is an aspirational original art and UX concept, not an exact screenshot or production-ready map asset.
```
