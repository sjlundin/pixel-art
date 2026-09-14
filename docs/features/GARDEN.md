# The Maple Garden

The Outer Ward is now an authored Japanese garden inspired town beneath Castle Lumen. A crescent koi pond and red footbridge form the centre; a torii frames the western prayer garden. Pruned pines, crimson maples, cherries, bamboo, mossy stones and stone lanterns replace the repeated houses and crates. The forge, dojo, tea house, herb shop and three-tier wizard pavilion each have their own silhouette.

Pip, Fern and Violet use new 24 × 24 art with walk, idle and hurt animations. Seven keepers have matching role-specific art and talk animations. Feet remain aligned to the original world position; character collision radii and save IDs are unchanged. Hero selection uses the upgraded sprites. Existing 16px portrait icons remain in the small map and locked cards.

Elwin the Wizard sells Thunder and Magic Orb. His lost-book quest now unlocks the Unholy Book and Codex; see [book progression](BOOK_CODEX.md). Brann sells the permanent axe and bomb blueprints alongside his existing one-run supplies.

Wind bends the foliage without moving tree roots. Pink petals, maple leaves and green leaves drift from nearby trees in two drawing passes. Particle work is bounded and uses deterministic world coordinates; no particles enter the combat simulation. Device reduced-motion settings disable drifting leaves and tree sway.

The follow-up pass adds illustrated signs for all seven services, a label above the nearest keeper and an Enter hint within interaction range. The produce market now has a bamboo frame and indigo awning. Forge smoke and furnace flicker, warm tea-house lanterns and spellbook motes give the shops small local animations, also disabled by reduced-motion preferences. The title screen uses the selected upgraded hero; the arrival and departure selection name the Maple Garden.

Keeper menus now draw on a 960 × 540 canvas over the 480 × 270 world, using the existing pixel font, blue panels, gold selection borders and wooden dialogue frame. Five 54px rows fit on each page. Names and prices stay in the list; the selected item gets a separate panel for its complete effect, level, requirement and purchase action. Up/down selects, left/right changes pages, and the same controls support mouse or touch. The shrine, both supply shops, wizard, hero hall, records, bestiary, departures and market dialogue share this layout. No HTML dialog overlays are used.

Level-up and vault choices use the same higher-resolution layer with three 108px cards, wrapped evolution hints and a separate reroll button. The visible canvas uses even integer world scales so the menu layer also scales by whole pixels before fitting the viewport. Gameplay and save data remain on their existing coordinates and keys.

## Preview and source

- `demo/garden-review.html`: live garden review with six locations, three temporary hero previews, breeze pause and keeper menus. Saves are disabled in the embedded review instance.
- `demo/index.html`: updated playable bundle.
- `art/12_garden_characters.lua`: actors, with original palette and pixel outlines.
- `art/99_zen_garden.lua`: garden scenery, buildings, bridge, koi and path tiles.
- `tools/regions/meadow.py`: authored placement and terrain.
- `src/game/` (props, render, hub fragments): animation, feet alignment, shop ownership and collision integration.
- `src/game/ui_menu.js`: shared canvas menu drawing, pagination, text wrapping and power cards; bundled by `tools/build_demo.py`.
- `export/garden/town.png` and `characters.png`: production-art previews.
- `aseprite/garden_*.aseprite` and `zen_*.aseprite`: editable sprites with animation tags.

Run from the repository root:

```powershell
python tools/build_garden.py
npm run check
node tests/runtime/meadow.cjs
```

Serve the repository over HTTP and open `/demo/garden-review.html` or `/demo/index.html`.

## Verification

The region authoring check passes. The runtime check verifies all sixteen objective and keeper approaches; all three garden bridge lanes and their guardrails; passage through the torii between its solid posts; actual hero movement across the bridge; all three heroes and every service menu; wizard and smith inventory separation; purchase costs, duplicate protection, region gating and existing one-run supplies. Existing meadow crossings and gates also pass.

Live browser inspection covered the garden, bridge, Fern and Violet selection, breeze control, wizard inventory and shrine dialogue. This is visual and targeted interaction verification, not a complete combat balance playtest.

The follow-up runtime check also exercises ten seconds of safe garden time, discovery of the wizard by proximity, opening the actual spell menu, keyboard movement from the home position through the south gate, sealing the gate and consuming a packed whetstone exactly once on departure. These checks pass alongside the earlier suite. The new market and all seven service symbols were inspected in a scaled Aseprite contact sheet and the assembled town; the service label was checked in the live browser.

The menu check measures pixel-font text extents for every keeper entry with fresh and progressed saves, and every weapon, evolution and passive card. It rejects text overlaps, text crossing the dialogue frame, descriptions touching purchase buttons and power hints crossing card borders. Keyboard/mouse pagination, capped shrine purchases, spell purchases, power selection and rerolls pass. Live browser review covers shrine pagination and locked feedback, wizard spells, hero details and the new power cards. The garden preview includes a menu selector for reviewing every service.
