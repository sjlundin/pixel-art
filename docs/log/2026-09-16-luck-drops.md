# MF-05 — Luck drop correctness

Player problem: overlapping drop thresholds remove clocks at Luck .004 and bomb crates at .01.
Primary pillar: builds that change play; buying Luck or choosing Clover must never erase a reward.
Existing implementation: ordinary-enemy bonus drop roll in `combat.js` `killEnemy`.
Scope: drop selection only, debug exposure for boundary tests, focused runtime/browser tests and docs.
Lifetime: the existing shrine/Clover Luck sources and saving remain unchanged; XP gems and boss loot remain unchanged.
Rule: preserve the 9.5% baseline and total `.095 + 4*Luck`; heart gets `+Luck`, combined acorns `+3*Luck`, magnet/clock/bomb remain .005/.004/.006. Build ordered intervals from nonnegative individual widths.
Acceptance: all 24 combinations of shrine 0–5 and Clover 0–3, including the current .045 maximum and retained-save .055 maximum; exact boundaries and deterministic actual kills; one bonus at most, no chance reduced by positive Luck, unchanged XP/boss rewards and duplicate-kill protection.
Evidence planned: reproduce the original 2,000-roll sweep, focused regression, full `npm run check`, browser pickup/input checks and inspected report screenshots.
Known boundary: shrine ranks 4–5 are compatibility coverage; the current two-region cap is 3. No economy/combat balance or progression change is authorized.

Baseline: `npm test` passed 26/26, seed `meadow`, `scratch/tests/2026-09-16T05-36-02-819Z-Sim1Xe/index.html`. Existing checkout changes are preserved.

Implemented: `ENEMY_DROP_BANDS` and `enemyDropKind` in `combat.js`; the ordinary death path uses
their cumulative nonnegative widths with its existing single bonus roll. `debug.js` exposes the
selector/table for focused checks. XP gems, boss loot, Luck sources, prices, caps and pickup effects
are unchanged. Added runtime/browser `luck_drops.cjs`, feature contract `LUCK_DROPS.md`, design/test
documentation and README links. No new fragment, save field or asset was needed.

Verification:
- Reproduced 8 clocks / 12 bombs at zero Luck versus 0 / 0 with one Clover over 2,000 actual kills;
  all 23 positive-Luck combinations failed the intended allocation before the fix.
  `scratch/tests/2026-09-16T05-37-36-449Z-WXiT7B/index.html`, seed `mf05`.
- 48,000 sweep kills across all 24 combinations now retain 8 clocks / 12 bombs each; exact
  boundary/adjacent-double executions and pairwise per-reward monotonicity also pass.
- `npm run check`: bundle, 9 Python tooling tests, 4 Node tooling tests, **27/27 runtime suites**,
  seed `meadow`, `scratch/tests/2026-09-16T05-40-09-094Z-u1Bzft/index.html`.
- Browser `luck_drops preparation`: **2/2**, seed `mf05`,
  `scratch/tests/2026-09-16T05-41-05-752Z-m7AKgC/index.html`.
- Opened the final report in Chrome and inspected all ten `luck-drops/` screenshots. Normal and
  compact views show the rank-three shrine state, clock/bomb pickups, freeze feedback and explosion
  with 30 damage. Real keyboard purchases/Clover selections and movement collect the generated drops.
  The final capture waits for the death effect to finish so it cannot hide the pickup sprite.

MF-05 is VERIFIED with no remaining acceptance gap. These are deterministic functional and
targeted visual checks, not ordinary-play balance evidence. No unrelated economy/combat work
was done. MF-06 may proceed as the next numbered task; it was not started here.
