# 2026-12-04 - Fixes for playthrough findings 1 to 14

The flow, wording and overlap findings from `2026-11-24-fresh-save-playthrough.md`. Balance findings (15 to 20) and the
small ones (21 to 23) are untouched. Nothing is committed.

## Changed

| # | Finding | Fix | Where |
| --- | --- | --- | --- |
| 1 | The King's ring ambushes later expeditions | A guardian already beaten (`regionClears > 0`) no longer wakes when the hero walks up to its stone. The message row offers `THE RING IS QUIET. E: CALL ... OUT AGAIN` with a `Challenge [E]` button; E starts the arena. A guardian never beaten wakes as before. Applies to the Hollow Oak too. | `spawning.js`, `input.js`, `hud.js`, `ui_controls.js` |
| 2 | The objective sends you to a shut gate | `BURN THE THORNS` is the objective only once the Woods lead is held; before that the Violet and Alder objectives show. Standing at the shut Fallen Oak gate now says why it is shut. | `field.js`, `hud.js` |
| 3 | The result screen does not say what you won | A `WON FOR GOOD` list: story milestones gained since the expedition set out (`G.storyStart`). The Elwin's-book line shows only while a book is in play. | `ui_outcomes.js`, `run.js` |
| 4 | The Go Home choice arrives late | 2.2 s after a guardian falls became 1 s. | `combat.js` |
| 5 | Shrine text promises double | The shrine shows the halved steps in the default game (`shrineDesc`); `?classic=1` keeps the old text. | `field.js`, `hub_menus.js` |
| 6 | Field text talks about levels and builds | Result screens drop `LEVEL n` and the levels lines and say what resets; Keep Exploring reads `The expedition goes on`; Violet's quest no longer says to gather upgrades on the way. Classic keeps its wording. | `ui_outcomes.js`, `gateway_ritual.js` |
| 7 | Jargon | Third beacon: `ALL THREE BEACONS BURN. FAR TO THE SOUTHEAST, AN OLD ARCH STIRS.` The Duplicator is described by what it does (+1 projectile), without "pool" and "rank" as bare terms. | `spawning.js`, `gateway_ritual.js` |
| 8 | The Warden has two names | `bone_knight`'s title is `THE WARDEN` (health bar, intro card, bestiary). | `data_enemies.js` |
| 9 | "Behind the arch" | `IN FRONT OF THE ARCH`, in the banner, the objective and the quest text. | `gateway_ritual.js`, `hub.js` |
| 10 | The vault lever is under the corner map | The crypt's corner map fades to 22% while the hero stands beneath it. | `render_crypt.js` |
| 11 | A boss bar covers the hero at a north door | The boss bar fades to 30% while the hero stands under it. | `hud.js` |
| 12 | A keeper's cue covers the hero's head | The cue moves 22 px aside when the hero stands right above the keeper. | `ui_controls.js` |
| 13 | Labels wrap or run off screen | Map buttons shrink a step or two (10 to 8 px) before wrapping; the title's controls are two lines. | `ui_map.js`, `title.js` |
| 14 | Floating arena text | An arena's closing line goes to the message row. | `field.js` |

Found while testing: the new ring prompt stayed set when the hero went from the stone into the crypt and crashed the HUD
there (no guardian to name). `updateSpawns` now clears it every frame before deciding.

## Verified

* `npm run check`: tooling plus **46/46 runtime suites** (new `runtime/journey_polish`: shrine text and the real 4% step,
  the Warden's name, objective order, the winnings list, the quiet ring and E).
* `npm run test:browser`: **38/39**, seed `meadow`, `scratch/tests/2026-12-04T09-15-29-902Z-ihdN8J/`. The failure is
  `pressure_clocks`, listed as a known failure in `docs/features/FIELD_SLICE.md`; I did not re-run it on the commit
  before these changes to confirm it is unchanged.
* Looked at (new `browser/journey_polish`): the title, both map views, the keeper cue, both result screens, the quiet
  ring with its button, the lever showing through the corner map, the Gravekeeper's bar faded behind the hero.
* Not looked at on screen, covered by the runtime suite or by reading only: the shut-gate message, the new banner and
  quest wording, the shorter choice delay, the arena line on the message row.

## Not done

* Findings 15 to 23. The largest left is 15: a boss's health grows with minutes spent in the crypt.
* The journey was not replayed end to end after these changes.
