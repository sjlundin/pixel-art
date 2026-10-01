# Mirror Spring north-bank lantern

## Task card

- Player problem: the southern quest lantern is hidden by the forest canopy.
- Primary pillar and behavior: places worth knowing; follow the bank around Mirror
  Spring to reach a clearly visible lantern across the water.
- Reference: existing Mirror Spring lantern art and authored shoreline.
- Scope: move lantern node 2 and its matching prop from (117,27) to (118,11) in
  `tools/regions/woods.py`; regenerate Woods data and update the feature note.
- Contract: retain the 32x32 lantern, base anchor, unlit/lit animations and existing
  collision; use the current open north bank without changing the pond.
- Progress: preserve node order, acceptance, lighting, reward and banking rules.
- Acceptance: reach and light the moved lantern by walking around water; existing
  completion, repeat, death/retry and saved-completion cases remain valid.
- Evidence: baseline forest canopy obstruction; region crop; browser day/night,
  compact view, real-keyboard shoreline walk and existing errand/reload suite.
- Baseline: `npm test` passed 34/34 suites, seed `meadow`. Checkout is on `main`
  with extensive pre-existing changes; edits stay confined to this placement.
- Limitation: synthetic isolated route inspection is not a combat balance study.

## Verification

- Moved the third lantern to (118,11), with prop and quest coordinates sharing one
  authored list. Regenerated `demo/regions/woods.json`; all 7,255 floor tiles and
  18 objective approaches remain connected. Rebuilt the playable demo.
- `npm run check` passed bundle validation, 9 Python tooling tests, 4 Node tooling
  tests and 34/34 runtime suites (seed `meadow`):
  `scratch/tests/2026-09-18T07-31-52-251Z-kcMQac/index.html`.
- Browser `woods_errands` and `environment` passed 2/2 (seed `pond-lantern`):
  `scratch/tests/2026-09-18T07-31-47-504Z-V2vtCy/index.html`. Opened the report;
  inspected Mirror Spring's unlit/restored environment and completed-quest views.
- A scratch browser review walked from each side using actual held arrow keys,
  confirmed the offering-place-to-lantern direct line crosses blocked water, and
  lit node 2 with actual Enter input. Report and route coordinates:
  `scratch/tests/2026-09-18T07-31-34-358Z-Of7rsR/index.html` and
  `pond-lantern/routes.json` beneath it. Opened the report and inspected the normal
  unlit approach, compact lit view and compact night view with reduced motion.
- Inspected the regenerated region crop, `scratch/woods_crop.png`: the lantern
  sits on open ground beside the spring monument, clear of overlapping trees.
- Existing runtime/browser errand cases cover completion, repeat rewards, banking,
  death/retry and saved illumination. No changes to progression or rewards.
- Route review used suppressed spawns and invulnerability; no ordinary combat
  balance or unfamiliar-player study is claimed. No new permanent tests added
  for this placement-only change.
