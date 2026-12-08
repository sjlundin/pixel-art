# 2026-12-08: refactor phase 0, the safety net

Sebastian approved starting phase 0 of [`docs/proposals/REFACTOR_PLAN.md`](../proposals/REFACTOR_PLAN.md).
No game code, art or region changed.

## What was added

* `tests/golden/`: `lib.cjs` (scenarios, snapshots, a small PNG reader, comparisons), `record.cjs`, and
  the recorded goldens `sim.json`, `art.json`, `regions/*.json`.
* `tests/runtime/golden_sim.cjs` and `golden_assets.cjs`: part of `npm test` from now on (49 suites).
* `tests/harness.cjs`: counts calls to the seeded `Math.random` and exposes `ms.rngCalls`. Nothing else.
* `.github/workflows/ci.yml`: `npm ci` and `npm run check` on pushes to `main` and on pull requests.
* `tests/README.md`: a "Goldens" section with the rule for when recording again is allowed.

## What the goldens cover

* **Simulation:** ten scenarios with the fixed seed `golden`: both fields with the kit build, the King's
  ring through to the boss kill, the Woods ring, the Covenant Candle, the Lanternrest camp, the Ranger
  Lodge, the crypt hall trial, a fall in an arena and a death in the field. Every two seconds the script
  switches between the autopilot and standing to fight, rolls, and throws an ember where the lantern is
  carried. The arena scenarios are armed by hand so that between them every weapon fires, three evolved.
* **Art:** 331 sprites, 1,920 frames, read by the game's own rule (frame i is the i-th `w` x `h` cell).
  The Aseprite `<name>.json` files are not used: `crypt2_tiles.json` lists 20 frames where the manifest
  and the sheet have 22, so those files are stale for sheets built without Aseprite.
* **Regions:** crypt, meadow, woods.

## How it was checked

* Recorded twice in separate processes: identical files.
* The PNG reader was compared with Pillow on all 1,920 frames: no difference.
* Changes made through the debug API were all detected: pack aggro 96 to 120, ring summoning 40 s to
  39.9 s, roll speed +1%, ember speed +20%, a different seed. Two smaller ones were not: aggro 96 to 97
  and ember speed +1% do not alter any recorded run. The goldens catch changes along the paths they
  walk; the existing suites still carry menus, the atlas, the journal and rendering.
* `npm run check`: 49/49.

## Not done or not verified

* The CI workflow has not run: nothing was pushed. It is untested on Linux.
* Browser suites were not run (no source file they load changed) and are not in CI.

## Next

Phase 1 (delete experiments and classic mode) waits on Sebastian's answers to the plan's three questions:
where to publish, whether `.aseprite` files are still wanted, and that classic mode goes.
