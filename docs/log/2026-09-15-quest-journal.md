# Quest journal and persistent acceptance

Implemented J journal with current/completed tabs, region names, live objectives,
keyboard/pointer selection and links to the quest map. Opening pauses simulation;
closing returns to play, pause or map as appropriate. Added the pause-screen hint.

Saved Woods errand acceptance immediately and restored it when building a new
expedition. Collection progress and reward banking keep their existing rules.
Saved Lanternrest/lodge acceptance so failed encounters show ACTIVE retry actions
instead of new quest offers. Existing story acceptance was already persistent.

Validation (seed `meadow`):

- Baseline: 20/20 runtime suites passed.
- Final `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling
  tests and 21/21 runtime suites passed.
- Browser: `quest_journal`, `quest_dialogue`, `map_atlas`, `map_onboarding`,
  `woods_errands`, `story`: 6/6 passed with actual keyboard and pointer input.
- Opened the generated report and visually inspected all seven journal captures:
  first quest, empty history, active list, toolkit detail, map focus, completed
  history and native-size layout. Text fits and objectives remain legible.
- Browser report: `scratch/tests/2026-09-15T11-49-21-476Z-jwnhiS/index.html`.
- Final runtime report: `scratch/tests/2026-09-15T11-50-51-802Z-WILgWh/index.html`.
- `npm run build` refreshed the development game; `git diff --check` passed.

Pre-existing edits in shared quest, render, world and documentation files were
preserved with targeted patches. No commit was made because those paths contain
other sessions' changes. No outstanding feature work; combat balance was not changed.
