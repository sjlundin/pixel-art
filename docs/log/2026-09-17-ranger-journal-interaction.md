# Ranger Journal and quiet interaction cues

Player problem: rescuing a playable adventurer undermines the premise; repeated talk prompts crowd the world.
Primary pillar: places worth knowing, with readable interaction range.
Reference: existing lodge encounter, journal art, slate/gold UI and quest markers.
Scope: lodge actor/copy, journal/map/outcome wording, proximity rendering and its shared pointer target.
Contract: reuse existing asset dimensions, anchors and collision; no new art or encounter balance.
Lifetime: explicit acceptance, five existing attackers, journal collection, safe return unlocks Fern. Death loses the journal; old saves retain their unlocks.
Evidence planned: ordinary NPC, quest giver, lodge offer/combat/collection, normal/compact and reduced-motion views; actual keyboard/pointer input; runtime compatibility and browser suites.
Limitation: combat is verified with controlled fixtures, not a new pacing or balance study.

## Delivered

The lodge holds a collectible Ranger Journal instead of a Fern actor. Examine it, accept
the existing defense, defeat all five attackers, collect it and return safely to unlock
Fern as a guide. Dialogue, hero eligibility text, HUD, journal, map and outcome panels
agree. Collection hides the journal and removes its interaction. Existing `rescued`,
`lodgeAccepted` and `story.fern` keys retain compatibility and the previous loss rules.

A single outlined gold speech bubble marks the nearest usable keeper. It contains dots
for ordinary interaction or the current quest symbol, replacing the distant filled
quest marker while in range. The cue is a shared 24×24 logical-pixel touch/mouse target.
E/Enter/Space remain available. Repeated talk banners, the bottom Talk button and roof
label key prefixes are removed; names of services and Home/Trail controls remain.

Scoped source patches: `world.js`, `hub.js`, `hub_menus.js`, `meta.js`, `run.js`,
`ui_outcomes.js`, `ui_journal.js`, `map_entries.js`, `hud.js`, `render_props.js`,
`render.js`, `ui_controls.js` and the debug export for shared hit-target tests.
Related feature/design docs and README contents were updated. Existing uncommitted
work was preserved; no broad formatting, branch, staging or commit was performed.

## Evidence

- Baseline `npm test`: 32/32 passed before edits.
- Final `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling
  tests and 32/32 runtime suites passed, seed `meadow`.
  [Runtime report](../../scratch/tests/2026-09-17T12-26-31-100Z-jsd6WS/index.html).
- Final browser suites: `quiet_interactions`, `heart_woods`, `quest_dialogue`,
  `map_atlas`, `hero_density`, `progression_contract`, `controls_focus`: **7/7 passed**,
  seed `ranger-journal`.
  [Browser report](../../scratch/tests/2026-09-17T12-26-37-004Z-ymOh38/index.html).
- Read the report and requested it open in Codex; directly inspected lodge approach,
  offer, captain encounter, collection, empty collected location, map and return views.
  Compact lodge offer/collection and normal/compact service and quest bubbles were
  inspected. Bubble views were first inspected in
  `scratch/tests/2026-09-17T12-25-20-365Z-NBgaFp/quiet-interactions/`; identical source
  was rechecked in the final run. Text wraps without clipping and cues do not cover actors.
- Real touchscreen emulation, mouse, E, Enter and held walking input verify opening,
  leaving and moving out of range; focus/pause and controls regression remains green.
  Journal examination/cancel does not start the encounter; duplicate kills, death/retry,
  home-only unlock, reload, save-slot isolation and legacy eligibility remain covered.
- Initial browser failures were stale bottom-Talk coordinates and a test setup that
  left the waypoint tutorial/objective announcement visible. Updated fixtures and
  shared bubble coordinates pass; no gameplay failures were hidden or assertions removed.
- `npm run build` rebuilt the playable `demo/index.html` from authored sources.

Combat fixtures use invulnerability/direct kills for state verification. No new ordinary-play
balance claim or physical touchscreen-device validation is made.
