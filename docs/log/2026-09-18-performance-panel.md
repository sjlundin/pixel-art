# Performance panel

Player problem: damage/utility collection exists but requires the debug console to inspect.
Primary pillar: builds that change play; make useful contributions and build context inspectable.
Reference: WEAPON_CHARACTER_SWEEP section 7, combat_stats.js and the shared slate/gold menu layer.
Scope: new ui_combat_stats.js and render_combat_stats.js; narrow input, presentation, field/pause/
outcome, fragment-order and debug integrations. Preserve existing shared-checkout edits.
Contract: detached read-only current/last snapshots; regional denominators; weapon slot order;
pause measurements; restore field/pause/choice/results and clear held input. No save or balance change.
Acceptance: empty town, live mixed build, late acquisitions, evolution/hero/pickup utility, multiple
regions, home/death, modal suppression, keyboard/mouse/touch and focus cleanup; normal/compact views.
Evidence: focused runtime/browser suites, full check, shared controls/outcomes regressions, report
and screenshot inspection. No ordinary-play weapon balance or unfamiliar-player acceptance claim.
Baseline npm test: 33 runtime suites; report scratch/tests/2026-09-18T06-29-26-117Z-ZoqRR2/index.html.

## Delivered

Added ui_combat_stats.js and render_combat_stats.js and registered both in ORDER.txt. The panel
captures a detached, recursively frozen current/last snapshot, keeps weapon-slot ordering and uses
the selected region's damage/ownership denominators. Source details show damage channels and real
utility; build pages show weapon/evolution, passive, shrine and preparation context. Zero rates and
pickup ownership time are dashes; acquisition time is explicitly expedition-relative.

K and visible field/pause/choice/death/home controls open the panel. Keyboard, mouse and touch
navigation share the same state. Back restores the exact prior screen, including pause focus state,
and clears held movement/drag input. Introductions, tutorials and other modal panels retain priority.
The field Menu and existing pause action positions stay compatible with existing input tests.

Added runtime/performance_panel and browser/performance_panel. Updated progression_contract's
reward-column assertion to distinguish the newly left-aligned choice footer from reward text;
it also checks the footer clears Performance. An initial broader run exposed that stale assumption
(8/9 passed); screenshot inspection confirmed reward text still fits. The corrected run passes.

## Verification

- npm run check: bundle parses, 9 Python tooling tests, 4 runner tests and 34/34 runtime suites.
  Seed meadow; report `scratch/tests/2026-09-18T06-47-14-796Z-pUNwPV/index.html`.
- Browser: performance_panel, controls_focus, expedition_return, combat_stats, ui_hierarchy,
  quest_journal, map_atlas, gateway_ritual and progression_contract: 9/9 passed.
  Seed performance-panel; report `scratch/tests/2026-09-18T06-47-09-717Z-nmGwjv/index.html`.
- Opened the report and inspected normal source tables plus compact empty state, damage details,
  pickup details, regional totals, full shrine build, last expedition, pause/home/death entries,
  live-combat totals and the progression choice with all discoveries. Earlier reports also supplied
  field, Sword/Ice utility and other build-category inspection. No clipped text or control overlap
  in the inspected Performance views. A pickup note was shortened after visual review.
- Actual input includes keyboard, mouse, touch, held movement/drag cleanup and a real browser-tab
  focus switch. The live combat sample uses production damage from a controlled enemy setup;
  mixed-build screenshots use explicitly labelled synthetic totals for UI coverage.
- npm run build refreshed demo/index.html. Scoped git diff --check passes.

Ordinary-play Sword/Fireball/Boomerang comparisons and weapon tuning remain next. Synthetic UI
fixtures and controlled combat samples do not establish balance or close MF-07's unfamiliar-player
gate. No balance values, progression, save schema or art were changed by this panel task.

Shared checkout: pre-existing edits span the integration files and several feature documents.
Changes remain uncommitted so this task does not include another session's overlapping work.
