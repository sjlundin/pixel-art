# Shrine preparation and Sand Glass

MF-03 and MF-04 are verified for the current two-region slice. Purchases made in town affect the
very next walking departure, without reloading or choosing another hero. Payment, progression
gates, hero designs, difficulty and save shape are unchanged.

## Shrine application contract

`run.js` creates the hero/mastery baseline, then calls `syncShrineStats`. Successful shrine
purchases in `hub_menus.js` call the same function; `beginRun` synchronizes once more before
consuming supplies. An expedition-local snapshot records the ranks already applied. Multiplicative
stats replace only their shrine factor by a ratio; additive stats apply only the rank difference.
Repeated synchronization preserves missing health, temporary modifiers and spent revive charges.
The snapshot is runtime state, not a new save field.

| Stat | Application and gameplay evidence |
|---|---|
| Might | Damage factor `1 + .08 × rank`; next lightning hit deals 22 instead of 20. Three bought ranks give 1.24, including after reload. |
| Armor | Adds two HP and max HP per rank immediately, preserving its former town behavior. Departure does not add it again; purchased HP survives seven damage. |
| Haste | Speed factor `1 + .05 × rank`; held movement advances the expected distance with collision running. |
| Luck | Adds `.005 × rank`; a controlled enemy kill at roll .1 grants the newly eligible acorn. This does not fix MF-05's overlapping probability bands. |
| Magnet | Adds eight pixels per rank; an actual gem at 34px begins pulling and is collected. |
| Greed | Adds `.15 × rank` to the payout multiplier; 100 carried acorns bank as 115 on the tested death path. |
| Cooldown | Factor `1 - .05 × rank`; real weapon firing waits for the shortened cooldown and fires when it expires. |
| Area | Factor `1 + .07 × rank`; lightning hits a second enemy 19px from its target, beyond Pip's former 18.4px radius. |
| Wisdom | Adds `.07 × rank` to XP gain; collecting a one-XP gem awards 1.07. |
| Revive | Adds one charge per rank; lethal damage consumes it, travel does not restore it, and a second lethal hit ends the expedition. |
| Growth | Already read at departure into `pendingLevels`; two purchased ranks grant exactly two levels/choices. No queue is created by browsing or buying in town. |
| Arsenal | Already read by `maxWeapons`; the bought rank enables actual fourth-weapon offers and blocks a fifth. |
| Amount | Same additive synchronization as other modifiers. Its three-region gate remains closed in the current two-region slice. Legacy rank one still combines with Fern's trait to emit two extra projectiles. |
| Reroll | Automatically granted through `rerollLimit`/`syncRerolls`, not sold. Purchase attempts cost nothing. Existing browser reroll and reward suites cover charge spending and refill. |

All three heroes are checked at mastery 0, 2 and 4 with applied temporary passives, missing HP,
guard/haste timers, and all seven shop supplies. Current rank/cost caps, insufficient funds, the
Amount gate, saved high ranks, and the automatic reroll path are retained. Rank-four mastery and
above-current-cap saved stats are compatibility fixtures, not newly reachable progression.

## Sand Glass application contract

Sand Glass retains the save key `hourglass` and costs 16 acorns. Preparation leaves it packed.
One copy extends **every built regional quest clock by 60 seconds at departure**: Meadows starts
at 480 seconds and Woods at 540. All regional clock objects already exist then, so later entry
and revisits require no additional application. Elapsed time stays elapsed. Each new boosted
expedition consumes another copy; an expedition without one uses the original 420/480 limits.

Tests cover walking, Ford Camp, Kingshill, Fallen Oak Trail, Lanternrest and town fast travel;
real countdown updates in both regions; travel both ways; the three-copy stock cap; and boost
exhaustion over subsequent expeditions. Tonic, Brew, Salve and smithy supplies still apply once.

The Covenant Candle is an encounter timer, separate from regional clocks. A boosted ritual still
remains active at 134 seconds and completes at 135 seconds, including after a failed attempt and
retry. Since September 17, its rune ring fills instead of displaying a numerical timer.

## Verification

- Initial regressions reproduced stale weapon damage (20 instead of 22), movement (1.44 instead of
  1.512 over .02 seconds), a missing revive, and missing 60-second regional bonuses.
  [Initial failing report](../../scratch/tests/2026-09-16T05-24-13-784Z-phUIO3/index.html).
- `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling tests and **26/26 runtime
  suites**, seed `meadow`. `runtime/preparation` contains 21 focused scenarios.
  [Final check report](../../scratch/tests/2026-09-16T05-29-25-614Z-rqlSNt/index.html).
- `npm run test:browser -- preparation world_travel gateway_ritual upgrade_rewards rerolls --seed mf03-mf04`:
  **5/5 passed**. [Opened browser report](../../scratch/tests/2026-09-16T05-27-58-582Z-Kzp8Qw/index.html).
- Inspected all 16 `preparation/` screenshots in that report: shrine before/after, Sand Glass offer
  and packed counts, departing HP and clock, Woods clock, Meadow revisit and ritual HUD, each at
  1440×810 and 640×360. Costs, ranks, counts and controls are readable without clipping; the regional
  HUD shows 7:58 after departure, 9:00 on Woods entry and 7:57 after revisiting Meadows; the ritual
  showed 4:30 in that September 16 capture (superseded by the ring ritual). Shrine/shop entry, purchase, exit, town departure and both gates use real browser
  keyboard/pointer events. The preparation suite advances simulation deterministically while
  holding movement keys; debug fixtures supply progress and position the hero.

No MF-03/MF-04 acceptance gap remains. This is functional and targeted visual evidence, not an
ordinary-play pacing or difficulty study. MF-05 and the remaining must-fix queue are unchanged.
