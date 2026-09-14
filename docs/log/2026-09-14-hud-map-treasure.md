# 2026-09-14: HUD quiet-down, map default, Tam by the gate, chest roll, gold removed

Sebastian's playtest notes, all six built (branch `refactor/agentic-codebase`, shared checkout).

## Built

* **Map opens local and remembers the scale.** `worldAtlas.mode` starts as `local` and is no longer
  reset by `atlasSession` or forced to `world` by `openWorldMap`; a new region snaps both scales to
  where you stand. The four-lesson map guide still forces its own scale per lesson (`prepareMapGuide`).
  `src/game/ui_map.js`.
* **Tam is visible.** He stood at tile (85,40), inside the 9x7 (144x112 px) town-gate sprite anchored
  at (88,42), so the arch drew over him. He now stands at (93,41), beside the right tower, still inside
  the Ward. `src/game/world.js`. Tests that warped to him updated.
* **The orchard chest could not be opened** because `rows_of` had planted a solid `blossom` on the
  chest tile (126,58). `tools/regions/meadow.py` now strips that tree, adds a second chest spot on the
  farm's south lane (44,70) and an `objects.treasure.spots` list. `buildWorld` rolls per run: 40% farm,
  40% orchard, 20% none, never both. The atlas names them `Farm chest` / `Orchard chest`
  (`map_entries.js`). Region regenerated: `demo/regions/meadow.json` changed by three lines, all
  objectives reachable.
* **No more box under the minimap.** `drawMapNavigation` (bearing arrow + FOLLOW TRAIL + M: MAP) is
  removed from `map_navigation.js`; a set destination is now a single gold 3x3 mark on the corner map.
* **Quest text only on change.** `update.js` compares `worldObjective()` to `G.objectiveShown` and
  sets `G.questShow = 6` on a change; `hud.js` draws the line only while `questShow > 0`, fading out
  over the last second. The full list stays in the map (M).
* **Gold removed.** It had no sink: coins were shown, counted at game over and added 1:1 to the stake.
  `G.coins`, the coin pickup branch, the HUD row and the game-over stat are gone; the coin drop band
  (2.8% + luck) now drops an acorn, so the stake's expected value is unchanged (the only loss is the
  coin's 3 XP). The `coin` sheet is still used by the Lucky Coin passive and Ollo's bubble.
* **Acorns always show the bank.** The HUD prints `META.acorns` at all times and, when the run has
  picked some up, `+N` in gold underneath; the number no longer appears to reset on leaving town.
* `runStake` added to the debug API for the new suite.

## Verified

* `npm run check`: 20/20 runtime suites (new `tests/runtime/hud_treasure.cjs`: Tam outside the gate
  footprint and inside the Ward; 80 builds never hold two chests, only on authored walkable spots,
  and all three outcomes occur; quest line announces then fades and re-announces on a new objective;
  no `coins`, stake = acorns x greed). Seed `meadow`, report
  `scratch/tests/2026-09-14T11-41-29-629Z-MD5wAO/`.
* `npm run test:browser`: 19/19, report `scratch/tests/2026-09-14T11-41-21-319Z-0DwWbF/`.
  `map`, `map_atlas`, `world_travel`, `map_navigation`, `map_onboarding`, `story`, `meadow` were
  updated for the local default, the remembered scale and Tam's tile.
* Looked at in the running game (`npm run serve`, `?dbg=1`, Chrome pane): Tam with his `!` beside the
  right tower; HUD with kills + acorns only and `+3` after a chest; quest line gone after 7 s; map
  opening local, then world after R, then world again on reopen; farm chest on the lane and orchard
  chest in a clear tile, both opening into the level-up screen; minimap pixel at the tracked target
  read back as `#fee761`; 40 builds rolled 20 farm / 12 orchard / 8 none.

## Not done

* Nothing committed: the tree is green and the change set is the 25 files in `git status`, plus the
  new suite and this note.
* "Bottom right" was read as the orchard chest by the east beacon (the only free chest, and the one a
  tree blocked). The vault at (148,92) stays quest-gated behind the three beacons, as designed.
