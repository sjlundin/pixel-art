# Pip refinement at 48 × 48

The user approved refining one hero toward the concept art and checking a crowded fight before extending the higher-density direction. Built a second Pip/Star Scout study with a fuller folded cap, turned face, offset stance and eight distinct walk poses, plus breathing/blink, hurt and talk. Fifteen frames use the production palette, hard alpha and eight editable layers. The initial 24px and first 48px versions remain comparison baselines.

Source: `tools/pip_refinement_art.py`, `tools/build_pip_refinement.py`, `tools/import_pip_refinement.lua`. Art: `art/prototypes/pip-refinement/`, including PNG strips, Aseprite, comparison image, GIF, manifest and source notes.

`demo/pip-review.html` with its CSS/JS is an interactive sprite and combat review. The combat adapter runs an unchanged game bundle in a private iframe using the existing `__MS` API. Its backing canvas alone is raised to 960 × 540 with 480 × 270 logical coordinates, and Pip retains the original 24px logical footprint. An early memory-storage shim isolates all save writes/migrations/last-file selection. Artwork switches preserve simulation state and paused camera shake. Crowds contain 30, 80 or 150 real enemies, using normal damage/AI/collision and a specified three-weapon test loadout. No production renderer, gameplay code, save system or hero sheet was edited.

Validation:

- Baseline: 17/17 runtime suites passed.
- Final `npm run check`: bundle parses/assembles and 17/17 runtime suites passed.
- Final `npm run test:browser`: 15/15 passed, including the new `pip_refinement` suite.
- Art builder: fixed palette, hard alpha, transparent margins, eight distinct walk frames, animation tags and pixel-exact Aseprite export across all 15 frames passed.
- Inspected enlarged three-way comparison, all walk poses, desktop/mobile review screenshots, and matched original/refined live combat frames.
- The new browser suite checked actual movement/attacks, 30/80/150 initial populations through three seconds, exact-frame art/camera swaps, logical dimensions, mirroring, all pose controls, keyboard movement, no actual localStorage writes and no page errors/mobile overflow.
- Captures at 0.25 seconds retained 29, 78 and 147 enemies respectively. Images and counts: `scratch/pip-refinement/`.

A concurrent asset rebuild temporarily left production export metadata empty during validation. Those files were not edited or restored by this task. Added an explicit `--use-built-game` option for the private review builder and tested the saved snapshot while the export was incomplete. The final complete suite ran after metadata recovered and rebuilt from current source/exported assets; `preview-source.json` reports `savedBuild: false`.

Assessment: the revised silhouette and motion bring Pip closer to the Star Scout concept. In the densest stress scene, attack warnings, effects and damage text still obscure him. That is a separate readability problem, not solved by pixel density. Production adoption, full renderer integration, further heroes and effect changes remain outside this delivered experiment.
