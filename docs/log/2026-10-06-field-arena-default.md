# 2026-10-06 – Field and arena becomes the game

Sebastian's verdict on round 2 of the `?slice=1` experiment: **"Slice works, build on it."** This session made it
the default and rewrote the direction around it. No new content yet.

## Done

* `src/game/field.js`: `SLICE = !/[?&]classic/.test(location.search)`. The plain URL plays field and arena;
  `?classic=1` plays the old blend. The identifier stays `SLICE` to avoid churn across a dozen fragments. Headers in
  `field.js`, `boss_patterns.js` and `tools/regions/meadow.py` (a comment only, the region JSON is unchanged) now say so.
* `src/game/title.js`: the title's tagline in field and arena reads "Explore the field. Grow in the arenas. Earn
  tools that open the world." The classic line is kept under `?classic=1`.
* Tests: `tests/harness.cjs` gains `classic: true`, which appends `&classic=1`. Twelve runtime suites that assert
  classic rules are pinned to it: farm_story, crypt, heart_woods, gateway_ritual, luck_drops, meadow,
  pressure_clocks, progression_contract, run_reset, story_progression, woods, preparation. The browser suites
  farm, preparation and pressure_clocks use `query: 'dbg=1&headless=1&classic=1'`. `field_slice.cjs` now runs on the
  default, and its classic checks use `classic: true`.
* New `tests/runtime/story_field.cjs`: the story spine in the default game. It covers Morrel's beacons in the field
  (no levels), the town lead, Violet's rescue in the King's ring arena, Violet unlocked, the crypt opening, and the
  Covenant Candle as an arena. The candle starts from the kit; a fall costs only the attempt and hands the field
  build back; then a full ritual, and Alder's chest gives the Woods lead with the gift rank in the field build.
* Docs: `docs/design/GAME_DIRECTION.md` has an October 6 update note and the promise rewritten. It adds a "Field and
  arena, the two modes" table and design rules (tools open the world, arenas cannot be pre-levelled, bosses are
  patterns, the field is never a timer). Also updated: the story spine (crypt, lantern, thorn wall), the expedition
  contract (arena snapshot and hand-back, revive once per expedition), progress-lifetime rows, field and arena
  scaling, and content growing as field+arena pairs. `docs/features/FIELD_SLICE.md` is marked BUILT and the
  default, with the classic suites listed. `docs/ARCHITECTURE.md` field.js row updated.

## Verified

* `npm run check`: **38/38** runtime suites, seed `meadow`; `scratch/tests/2026-10-06T07-46-16-031Z-c9ubPd`.
* `npm run test:browser`: **34/35**. The only failure is the known `pressure_clocks` one, which fails the same
  under `?classic=1` as it did on 2026-10-02. Farm and preparation pass once pinned to classic.
* In-app browser, `http://localhost:8765/demo/?dbg=1` with no flag: the title shows the new tagline, and leaving town
  shows THE FIELD / NO CLOCK with packs standing near home.

## Notes

* Files under `src/game` and `tests/runtime/field_slice.cjs` were edited on 2026-10-04 with no session note. Those
  edits include `field.js`, `boss_patterns.js`, `weapons.js` (the riposte in `hurtPlayer`, `G.revivesUsed`),
  `update.js` and `debug.js`, and they match the round-2 log. All suites pass with them.
* Still uncommitted: the 24px heroes, both slice rounds and this session. Nothing was committed without asking.
* Open questions in FIELD_SLICE.md still stand: telegraph speed, riposte strength, whether a crypt fall keeps doors
  and keys, and what belongs behind brambles.
