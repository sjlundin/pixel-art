# Adopt the approved 48px Pip

The user approved committing to refined Pip. The reference boards, layered art studies and
isolated combat preview were committed first as `5210326` in the shared checkout. Production
integration was developed in `C:/dev/pixel-art-adopt-pip`, branch `codex/adopt-pip`, to avoid
overlapping ongoing test-tooling and documentation changes in the shared checkout.

Pip uses `pip_refined` in gameplay, town and hero menus. The 48px source retains a 24px logical
footprint, original collision and reach. The 960x540 framebuffer preserves source detail while
all simulation remains in 480x270 coordinates. Sprite source crops and menu crops use physical
dimensions; animation timing preserves all authored frame durations. The old `garden_pip`
sheet remains available to the comparison fixture. Fern and Violet are unchanged.

`art/13_pip_refined.lua` imports the approved strip and timing into the normal Aseprite build.
`python tools/build_pip_refinement.py --production` regenerates the layered study, builds the
production Aseprite sheet, exports PNG/JSON, and bundles the game and isolated preview. The
Aseprite executable used was `C:/dev/aseprite/build/bin/aseprite.exe` in batch/script mode.

Validation in the isolated worktree:

- `npm run check`: bundle assembles/parses, 17/17 runtime suites pass.
- `npm run test:browser`: 16/16 browser suites pass, including `pip_production` and `pip_refinement`.
- Production PNG matches the approved strip exactly; exported durations match all 15 frames.
- Art builder validates palette, margins, eight distinct walking poses and the layered Aseprite roundtrip.
- Production browser test compares every pixel for all 15 frames, both facings and white flashes;
  checks animation boundaries, logical dimensions, real menu crops, town NPC selection, combat,
  keyboard movement and mobile fit.
- Inspected `scratch/pip-production/combat.png`, `hero-menu.png` and `town.png`, plus mobile.
  Test checks are in `scratch/pip-production/checks.json`; comparison fixtures are in
  `scratch/pip-refinement/`. This worktree uses the committed pre-seed test runner, so no seed
  or combined HTML report was available for these runs.

The integration is committed on `codex/adopt-pip`; it is not merged into the shared checkout,
which has another task's uncommitted changes in overlapping documentation and browser tests.
Effects/text can still obscure Pip in dense combat. Further heroes and effects redesign are
separate work.
