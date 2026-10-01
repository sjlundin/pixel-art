# Stabilization prompts 7–10

## Task card

Player problem: essential actions lack visible controls; focus can retain input; UI copy and combat
feedback compete with the information needed to make decisions; quest clocks obscure ordinary pressure.
Primary pillar: readable survival, supported by a home that remembers.
Reference: existing 960×540 menu helpers, slate/gold atlas and journal; approved production hero sheets.
Contract: retain source pixels, density 2, logical hero footprint, authored animation timing, plain Pip cap,
progression/save lifetimes, enemy counts, damage, collision and encounter durations.
Scope: input/HUD/shared menu presentation, named hero bindings and combat feedback, pressure presentation;
focused runtime/browser coverage and feature notes. No authored art or balance changes planned.
Evidence: real keyboard/pointer/touch screen journeys at 1440×810 and 640×360, focus loss, longest copy,
ordinary combat and labelled 30/80/150 stress views, day/night/reduced motion, fresh/established pressure.
Baseline: master with extensive existing uncommitted changes, preserved. `npm test`: 29/29, seed meadow,
`scratch/tests/2026-09-16T06-42-56-582Z-sDAz6R/index.html`.
The current results renderer already removed the obsolete absolute frame 6 call reported in MF-09.

## Delivered, in requested order

1. **MF-08 VERIFIED:** shared visible field/minimap hit areas, full pointer/touch menu journeys,
   pause recall/title/actions, focus reset and explicit Resume. The compact fullscreen overlap was
   reproduced and fixed. Real tab-switch tests hold keys/touch, release elsewhere, return and verify
   no retained movement. Chrome emulated touch was used; no physical mobile hardware claim.
2. **MF-10 VERIFIED:** shared slate/gold UI helpers and declared type roles; fixed-size wrapped
   upgrades/results and full map details; quest problem/action/reward/lifetime separation; actual
   READY hand-ins and ACTIVE ritual retries; physical beacon gate versus ritual chest wording.
   Inspected longest ritual offer, full carried-discovery results and normal/compact main flow.
3. **MF-09 VERIFIED:** production hero states audited in gameplay, town/rescue, title, files,
   menus and results. Results use named hurt/idle; no artwork or timing changes. Damage samples,
   discovery text, friendly effects, charge origins/endpoint annotations and player visibility
   follow the combat hierarchy. All charge paths remain. Before/after 18-scenario snapshots are
   exactly equal, including enemy positions/HP/damage/counts and player health/build. Opened and
   inspected all before/after contact sheets, representative individual frames, and three result
   poses. Ordinary spawning and synthetic 30/80/150 fixtures are explicitly distinguished.
4. **MF-07 partial:** HUD labels quest readiness and pressure separately. A paused Clocks panel
   explains current ordinary strength, region mix/rate, local defenses, ritual scaling/retry and
   resumed pressure. Tested fresh/established saves, thresholds, transitions, paused reading,
   retries and continuation. No tuning. Full ordinary-input journey/unfamiliar-player gates OPEN.

Contracts, clock formulas, phase reports and limitations: [STABILIZATION_UX.md](../features/STABILIZATION_UX.md).
Evidence-based measurement recommendations: [pressure observations](../proposals/PRESSURE_BALANCE_OBSERVATIONS.md).

## Final verification

- `npm run build`: regenerated ignored `demo/index.html` from authored fragments; no asset edits.
- Latest `npm run check`: bundle assembly/parsing, **9 Python + 4 Node tooling tests and 32/32
  runtime suites**, seed `meadow`.
  [Report](../../scratch/tests/2026-09-16T07-13-56-186Z-NyhFSv/index.html).
- Full browser regression: **32/32**, seed `stabilization-integrated`.
  [Report](../../scratch/tests/2026-09-16T07-04-05-220Z-KpbHI8/index.html).
- After final copy/status/focus-test refinements: **10/10 integrated affected-flow browser suites**,
  seed `stabilization-final`: controls_focus, ui_hierarchy, pressure_clocks, gateway_ritual,
  quest_dialogue, quest_journal, progression_contract, story, map_atlas, storage_reliability.
  [Report](../../scratch/tests/2026-09-16T07-12-21-413Z-zwWUMh/index.html).
- Final atlas fixed-size button wrapping: **3/3**, seed `stabilization-atlas`: map_atlas,
  map_onboarding, ui_hierarchy.
  [Report](../../scratch/tests/2026-09-16T07-14-04-567Z-i5ioRY/index.html).
- `git diff --check` on edited tracked source/docs: passes; Git only reports existing CRLF/LF notices.

Reports were opened in Chrome and via the app. Inspected images include `controls-focus/*-field.png`
and `*-pause.png`; `ui-hierarchy/*`; `quest-dialogue/02-quest-offer.png`; full discovery/death/home
images in `progression-contract/`; `pressure-clocks/` waits, five-minute HUD/detail, Woods, ritual
and after-ritual views; atlas world/local; and the combat/hero evidence linked in the feature note.
All paths are under the reports above or the phase reports in the feature note.

Failures resolved during the work: pause refactoring initially lost the storage-failure reload
warning (restored and regression preserved); fullscreen chrome intercepted compact menu close;
an early long-content fixture opened Violet's lead instead of Alder (corrected setup and assertions);
headless Chrome initially forced focus through Playwright, and headed focus tests were later
intermittent when starting in an unfocused window. Final regression uses actual Chrome tabs with
focus emulation disabled on **both** targets, verifies starting focus, and waits for actual blur/
visibility-driven Pause before returning. No synthetic blur dispatch is used by the browser suite.
The failed reruns remain in `07-07-53-398Z-IOsG3X` and `07-09-57-449Z-Fhvrh1`; the corrected final
10-suite report above is green. The separate runtime suite also covers focus and menu transitions.

## Scoped changed files (this session)

New game fragments: `src/game/ui_controls.js`, `ui_pressure.js`, `render_readability.js`.
Edited game fragments: `ORDER.txt`, `input.js`, `hud.js`, `main.js`, `render.js`, `render_weapons.js`,
`ui_menu.js`, `ui_map.js`, `map_render.js`, `ui_journal.js`, `ui_outcomes.js`, `hub.js`, `hub_menus.js`,
`world.js`, `spawning.js`, `gateway_ritual.js`, `debug.js` (all under `src/game/`).

New tests: `tests/runtime/controls_focus.cjs`, `combat_readability.cjs`, `pressure_clocks.cjs`;
`tests/browser/controls_focus.cjs`, `combat_readability.cjs`, `pressure_clocks.cjs`, `ui_hierarchy.cjs`.
Edited tests: `tests/browser/hero_density.cjs`, `progression_contract.cjs`, `tests/README.md`.

Docs: `README.md`, `docs/ARCHITECTURE.md`, `docs/design/MUST_FIXES.md`, this log;
`docs/features/STABILIZATION_UX.md`, `QUEST_DIALOGUE.md`, `QUEST_JOURNAL.md`, `EXPEDITION_RETURN.md`,
`HERO_DENSITY.md`, `GATEWAY_RITUAL.md`; `docs/proposals/PRESSURE_BALANCE_OBSERVATIONS.md`.

Other sessions' existing changes remain untouched in the shared checkout. No staging, commits,
stash, resets, art regeneration or branch changes were performed.

## Remaining acceptance

Ready for MF-11 documentation consolidation and the later MF-07 ordinary-input journey playtest.
That playtest must still record milestone times, deaths, builds, navigation confusion and recovery
without warps, invulnerability, seeded milestones or direct kills, and include an unfamiliar player.
This work does not establish human completion rate, performance, physical-device touch support,
or comprehensive accessibility. Dense synthetic crowds remain difficult by design.
