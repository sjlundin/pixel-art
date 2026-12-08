# 2026-12-08: refactor phase 1, delete experiments and classic mode

Phase 1 of [`docs/proposals/REFACTOR_PLAN.md`](../proposals/REFACTOR_PLAN.md). The game plays as before:
the simulation goldens recorded in phase 0 are unchanged.

## Deleted (all of it is in the `pre-refactor` tag)

* `archive/`, the pack catalogs under `export/` and `art/world/` with their builders, `art/prototypes/`,
  `art/previews/`, the review pages under `demo/`, the 48px sprites `pip_refined`, `fern_density`,
  `violet_density` with `art/13_pip_refined.lua` and `art/14_hero_density.lua`, their build and import
  tools, two catalog-only browser suites (`arcana`, `pip_refinement`), `docs/log/` before the refactor,
  and the feature notes `ARCANA_ASSETS.md` and `PIP_REFINEMENT.md`. Tracked files: 2,000 to 1,276.
* Classic mode: the `SLICE` constant and its 33 checks, the old boss moves of the four patterned bosses,
  the wave spawner and the nightfall clock in `updateSpawns`, the Heart Container pickup, the HUD's
  `PRESSURE` line, the harness's `classic` option.

Without Aseprite on this machine the three sprites were removed by deleting their manifest lines and
their `export/` and `aseprite/` files by hand, which is what a rebuild without those sources produces.
The art golden was recorded again; its only change is those three entries.

## Kept, against the plan's first list

Checking references before deleting found live users:

* `tools/living_landscape.py`: the meadow region script imports it.
* Browser suites `living_landscape`, `pip_production`, `hero_density`: they test the game, not a catalog.
* `art/world/pixel_brush.lua`: thirteen production art files load it.
* `export/showcase.png` and the other loose PNGs: the design docs link them.
* The `garden_*` sprites are drawn through a name prefix, so a text search listed them as unused.
  That is why the next item moved.

## Moved to phase 4: the art library split

Moving unwired sprites to `art/library/` changes which files the art build finds. Without Aseprite that
build cannot be run here, so the move could not be verified. Phase 4 writes the Node builder and can
check the move against the pixel goldens. The list of unwired sprites must come from tracing what the
game draws, not from a text search.

## Tests

Twenty suites failed once classic mode was gone. Eight only asserted the removed `ms.SLICE` flag. Twelve
runtime and three browser suites had been written for classic mode; five subagents ported them, one group
of files each, under the rule "keep every assertion about a live rule and change the setup; drop only what
the deleted mode had". No suite was deleted.

* Dropped everywhere: the region clock and nightfall, wave pools by minute, XP in the field, the Heart
  Container, full-strength shrine steps, and the dead `G.spawnT` setup lines.
* Rules that changed are now asserted as they are: a fall in the ritual, the lodge or a ring costs the
  attempt; bosses are reached through their ring; arenas start from the kit; the trail needs the lantern;
  shrine steps are halved.
* `browser/pressure_clocks` was already failing before today: it clicked beside the pause button.

`npm run check`: 49/49. Browser suites (`npm run test:browser`): 37/37.

## Found on the way, not fixed (they change behaviour, so they are not phase 1)

Player-visible:

1. **Sand Glass buys nothing.** 16 acorns for "+60s on every quest clock"; nothing counts that clock down.
2. **The `?` panel describes the deleted game**: a quest countdown that never moves, night, wave size,
   and enemy strength from expedition time (the field never scales; arenas use their own time).
3. **Packs near the rune arch can get stuck.** Starting the ritual removes pack beasts without resetting
   their pack (`gateway_ritual.js:61`; `startRingArena` does reset them), so the pack never returns.
4. **Growth gives field levels.** Its levels are granted in the field after the kit is taken, so they
   never reach an arena, and the shrine text still says "Start a run 1 level up".
5. **Bestiary lands and boss lines are stale**: `beastLands` reads the deleted wave pools; the King's and
   Warden's lines describe their old moves.
6. **`fieldObjective` hides other objectives**, and after a reload between killing the King and banking
   it points at the western gate while the thorns stand.
7. Field kills can drop `magnet`, `clock` and `bomb_crate`; the docs say hearts and acorns only.
8. `recallReady` ignores `G.arena`: H recalls out of a sealed ring. Possibly intended.

Dead code left for the phase 5 clean-up (unreachable now, each needs its readers removed together):
`R.T`, `R.night`, `G.night`, `G.questT`, `G.bossesUp`, `G.spawnT`, `G.risk`, `enraged`, `REGION_DEFS[*].limit`
and `.pool`, the tail of `wakeBosses`, the night tint in `render.js`, the clock branch in `hud.js`,
`SFX.night`, the `'chest'` pickup kind, the unreachable set-out menu, and "the slice" wording in comments.

## Not done

* Not pushed.
* `docs/features/` notes for the ritual, the Woods, the farm and preparation still describe the night
  clock in places; phase 6 rewrites the docs.
