# Escape menu and quiet gameplay HUD

Purpose: keep the field clear of the always-visible keyboard-help cluster while making settings
and controls available on demand. Reference: existing slate/gold pause panels and 960x540 menu
layer; unchanged game art, simulation and progression.

Scoped changes: `src/game/ui_controls.js`, `input.js` and `hud.js`; browser `controls_focus`
and `pressure_clocks`; README, tests README and the Stabilization UX feature contract.
Existing shared-checkout changes were preserved. No new fragments or dependencies.

Escape/P and one pointer/touch Menu button open pause. Settings contains existing sword aim
and fullscreen controls. Controls explains the gameplay bindings, automatic attacks and touch
movement. Arrow/Tab and Enter/Space navigate; Escape backs out then resumes. Nearby interaction
prompts and the clickable minimap remain. The old shortcut cluster, minimap M label and Codex
key reminder no longer draw. Focus-loss cleanup and save-health/reload warnings remain intact.

Verification:

- Baseline: 32/32 runtime suites, seed `meadow`, `scratch/tests/2026-09-17T07-09-00-845Z-XZxAv4/`.
- `npm run check`: bundle validation, 9 Python tooling checks, 4 Node tooling checks and 32/32
  runtime suites, seed `meadow`, `scratch/tests/2026-09-17T07-12-47-191Z-UanPT3/index.html`.
- Browser `controls_focus`, `pressure_clocks`, `quest_journal`, `ui_hierarchy`,
  `storage_reliability`, seed `escape-menu`: report
  `scratch/tests/2026-09-17T07-13-00-361Z-BTeMZm/index.html`.
  Real keyboard, pointer and emulated touch test menu journeys, aim preference storage,
  fullscreen transitions, paused clocks, recall/title and actual tab-switch input cleanup.
- Inspected field, pause, Settings and Controls screenshots at 1440x810 and 640x360.
  Text and actions fit the panels; gameplay no longer has the shortcut cluster.

Boundaries: no key rebinding, new audio options or physical-mobile testing. Settings exposes
the existing aim/fullscreen options; reduced motion still uses the OS preference.
