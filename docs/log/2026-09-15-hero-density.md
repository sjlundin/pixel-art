# Playable hero density integration

Promoted the existing Fern Wayfinder and Violet Bent-Hat Witch 48px strips through
`art/14_hero_density.lua`, with density 2, authored frame timing and non-looping hurt.
Kept refined Pip. HEROES now selects production sheets directly; rescue NPCs share
the same selections as playable and town heroes. Added a reproducible `--production`
build option, documented the standard and updated the existing runtime expectation.

Validation (seed `meadow`):

- Baseline: 20/20 runtime suites passed; checkout initially clean on master.
- Final `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling
  tests and 20/20 runtime suites passed.
- `hero_density` and `pip_production`: 2/2 browser suites passed.
- Browser report: `scratch/tests/2026-09-15T11-23-52-613Z-HSKAM5/index.html`.
- Opened the report and inspected Fern/Violet menu screenshots and all three
  hero combat screenshots. Sprites retain finer detail, correct size and complete
  menu crops. Violet's combat label can overlap her silhouette, an existing effect
  readability limitation. Also inspected the authored density comparison plate.

Fern and Violet retain their original four-frame study walks and equipment poses;
this delivery integrates the existing art and standardizes density, with no additional
animation redesign. Gameplay stats and collision are unchanged.
