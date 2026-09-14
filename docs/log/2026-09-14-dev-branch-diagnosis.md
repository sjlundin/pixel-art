# Dev preview and branch diagnosis

Investigated why `npm run dev` appeared to lack the approved character and map updates.

- Shared checkout is `refactor/agentic-codebase` at `8c0a058`, which already merges `codex/map-atlas` (`0f5ff31`). The map redesign is the World/Local atlas opened with M or Tab; it does not replace playable terrain with the illustration.
- `codex/adopt-pip` at `5f3d057` is not merged. Its clean worktree is `C:/dev/pixel-art-adopt-pip`. That commit adopts refined Pip in gameplay, menus and town with a 960x540 backing canvas and unchanged logical dimensions. Fern and Violet remain unchanged.
- HTTP checks against ports 8765 and 8766 both returned game pages containing the atlas artwork and lacking the production `pip_refined` hero assignment. The separate static server on 8766 serves this checkout too. This does not establish which tab the user was viewing.
- The shared checkout contains ongoing uncommitted work, with additional edits arriving during inspection. Pip overlaps README, architecture, manifest, hero metadata and tests, among others. No merge, stash, staging or source edits were performed. Reconcile the owners' overlapping changes before merging Pip; do not sweep them into an unrelated commit.

Validation: baseline `npm test` passed 19/19 runtime suites. `npm run check` passed bundle assembly/parsing, 9 Python tooling checks, 4 Node tooling checks and 19/19 runtime suites. Sandbox Python access failed initially; validation succeeded with the user's installed tools outside the sandbox.

`npm run test:browser -- map world_travel` passed map, map_atlas, map_onboarding and world_travel (4/4), seed `meadow`. Report: `scratch/tests/2026-09-14T10-52-25-953Z-ZtylI9/index.html`. Opened the report in Codex and inspected `map-atlas/01-world.png` and `02-local-quest.png`: the illustrated overview and actual-terrain local atlas are present and readable.

Outstanding: Pip adoption remains on its branch. No new character integration or playable-world redesign was done in this diagnostic task.
