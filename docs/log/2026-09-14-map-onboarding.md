# Map before adventure

Built the new-file opening thought, Tam's map and farm-lead acceptance, map/minimap
ownership, and departure guards for walking, fast travel, trails and alternate
starts. No supplies or expedition time are spent while blocked. Acceptance opens
the atlas guide for Quests, Waypoints and Local controls, ending on Morrel's quest.
Thought acknowledgement, ownership and guide progress persist per file. Existing
saves retain their travel access without adding accepted quest flags.

Added `onboarding.js` and runtime/browser `map_onboarding` suites. General test
fixtures now explicitly represent an existing garden; `onboarding:true` requests
empty storage. Updated the fresh-slot expectations and the isolated Pip combat
adapter, whose new opening thought otherwise obscured and paused its art study.
Preserved all pre-existing changes in the shared checkout; no commit made.

Verification, seed **meadow**:

- Initial baseline: 18/18 runtime suites passed.
- Final `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling
  tests and 19/19 runtime suites passed. Report:
  `scratch/tests/2026-09-14T10-52-02-285Z-02bsVR/index.html`.
- Focused Chrome run: map, map_atlas, map_onboarding, quest_dialogue and world_travel
  passed (5/5). Report: `scratch/tests/2026-09-14T10-49-57-416Z-lzlPCV/index.html`.
- Broad Chrome run: 17/18 passed; pip_refinement exposed the preview adapter issue.
  Report: `scratch/tests/2026-09-14T10-50-44-139Z-snMrZ6/index.html`.
- After shortening the Tam action button and correcting the pre-map town hint,
  map_onboarding passed again. Report:
  `scratch/tests/2026-09-14T10-52-04-768Z-KF7Yx0/index.html`.
- After fixing the preview setup, pip_refinement passed. Report:
  `scratch/tests/2026-09-14T10-52-42-753Z-FBPr5m/index.html`.
- Opened reports and inspected opening thought, gate reminder, Tam offer, world
  guide, local guide at 960x540, farm destination route and corrected Pip combat
  screenshots. Browser suites use real keyboard/pointer input for dialogue,
  departure and map controls, including reload midway through the guide.
- Rebuilt `demo/index.html` with `npm run build`.

All 18 browser suites now have passing results across the broad run and focused
reruns. No gameplay changes beyond this introduction and its preview compatibility
were intended; old save files deliberately do not replay the new introduction.
