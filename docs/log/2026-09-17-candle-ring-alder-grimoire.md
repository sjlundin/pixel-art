# Covenant Candle, Alder's town gift and quest pins

## Task and scope

Purpose: make Violet's ritual shorter and more intense, replace its numeric timer
with visible ring progress, and make Alder's recruitment and recipe gift findable.
Reference: existing Arcana rune circle, slate/gold menus, atlas and town keepers.
Contract: retain the 112px encounter radius, existing sprites/collision and candle
damage/recovery rules. Progress remains active simulation time and pauses outside
the circle or in menus. No new art, region, playable hero or recipe tier.

Worked on the shared master checkout with targeted edits. The checkout already
contained extensive tracked/untracked work; none was reverted, staged or committed.
Baseline `npm test` passed 32/32 before these changes.

## Delivered

- Ritual duration 270 -> 135 active seconds. The perimeter fills clockwise in cyan;
  unfilled gold dots retain its boundary. Numeric ritual timers are removed from
  field HUD, dialogue/journal and the Clocks panel. Flame health remains a bar.
- Groups arrive every 4.5 rather than 5 seconds, with 5% extra base movement speed.
  Six stages span 22.5 seconds each. Ground foes occupy the first half; flying foes
  arrive afterward. Summon XP doubles to allow build growth in the shorter window.
  Hit damage, flame loss/recovery, 36-live-enemy cap and retry behavior remain.
- Claiming the ritual chest recruits Alder to Maple Garden at (94,33), east of the
  fountain. The farewell names that location. His old arch keeper disappears.
- A READY follow-up in the journal and atlas leads to his permanent grimoire gift:
  Codex access and seven existing special weapon recipes. Accepting opens the Codex;
  C and later visits reopen it. Elwin's Woods book retains its weapon/eighth formula
  and exploration-first hand-in. Previous completed-ritual saves get the town gift.
- Minimap gold pins show live quest targets, collection nodes and available/ready
  conversations. Alder remains a point of interest after the gift, including in
  local Waypoints. Nearby player and selected-place labels occupy separate rows.
- Updated runtime/browser regressions and the relevant design/feature entry points.
  Rebuilt `demo/index.html` through `npm run build`.

Code: gateway_ritual, render_gateway, combat, hub, hub_menus, world, meta, hud,
map_entries, map_render, ui_journal and ui_pressure fragments. No fragment added.

## Verification

- Final `npm run check`: bundle parses, 9 Python and 4 Node tooling tests, **32/32
  runtime suites**, seed `meadow`.
  [Report](../../scratch/tests/2026-09-17T06-43-51-959Z-lsStzu/index.html).
- Browser **12/12**, seed `candle-ring`: book, combat_readability, gateway_ritual,
  map, map_atlas, map_onboarding, preparation, pressure_clocks, quest_dialogue,
  quest_journal, story and world_travel.
  [Report](../../scratch/tests/2026-09-17T06-41-19-597Z-EjuzPM/index.html).
- After the final label placement adjustment, browser **4/4**, seed `candle-ring`:
  gateway_ritual, map, map_atlas, map_onboarding.
  [Final map/ritual report](../../scratch/tests/2026-09-17T06-43-47-089Z-ZnpOyb/index.html).
- Opened reports and inspected ritual offer, middle ring at 1440x810 and 640x360,
  outside/low-flame warning, chest farewell, town/minimap, journal/map target,
  gift dialogue, compact Codex and post-gift Waypoints. Also inspected Meadow/Woods
  Quests/Waypoints and the optional Places view. Fixed an overlap with field controls
  and nearby map labels found during inspection. Final nearby labels are readable.
- Browser inputs cover actual key presses for acceptance, selection, walking through
  the arch, journal pause, retries, gift refusal/acceptance, C access and saved reload.
  Runtime tests check exact 134/135-second completion, unchanged outside pause/drain,
  summoned XP drops, reachable town placement, legacy completed saves, idempotent
  gift, learned evolution, remaining Woods formula and save-slot isolation.
- `git diff --check` found no whitespace errors (only existing line-ending warnings).

Balance smoke: existing avoidance bot, level 3 with Fireball 2 / Super Star 1, no
shrines or invulnerability; seeds wick, ember, alder, violet, covenant, meadow.
Final shortened version: covenant completed (135s, 4 HP, full flame, level 9);
the others failed at 132, 90, 87, 96 and 105 seconds. Initial unadjusted compression
failed all six; the XP support and later flying foes address that build starvation.
This is a limited bot smoke test, not a human difficulty/completion-rate study.
No claim closes the existing unfamiliar-player acceptance gate in MUST_FIXES.
