# World and local map inspiration

Created `art/inspiration/2026-09-14/07-world-and-local-map.png` with the built-in image generation tool, plus a companion Markdown brief containing the exact generation prompt. Linked the brief from the root README.

The concept presents two matching screens: an illustrated connected world with the Waypoints sidebar active, and a local Whispering Woods atlas with the Quests sidebar active. The proposal uses one selected destination, contextual details, sparse markers, and the same tabs at both scales. Set destination is proposed walking guidance; Fast travel retains the current requirement to start inside Maple Garden.

Reviewed the current screenshots `scratch/world-travel/03-world-in-field.png` and `04-local-atlas.png`, the earlier environment inspiration image, the current map code, and the map/art design documents. Visually inspected the generated board for readable labels, matching selection states, map/sidebar balance, and routes across the pictured bridge and paths. The illustration is conceptual geography, not validated runtime pathfinding or production atlas art. No gameplay, input, rendering, travel rules, or authored region data were changed.

Validation: baseline `npm test` passed 17/17 suites. Final `npm run check` passed bundle parsing and 17/17 runtime suites. Browser tests were unnecessary because runtime code was unchanged. Sidebar filtering, persistent walking destinations, route calculation, and navigation between region atlases remain proposals.
