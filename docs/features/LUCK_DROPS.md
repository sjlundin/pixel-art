# Luck and ordinary-enemy bonus drops

MF-05 is verified. An ordinary kill still creates its normal XP gem, then makes one uniform roll
in `[0, 1)` for at most one bonus pickup. Boss loot remains six red gems and eight acorns.
Shrine prices, rank gates, Clover offers, XP values and pickup effects are unchanged.

## Probability rule

Let `L = .005 × shrine Luck rank + .01 × Clover rank`. Clover caps at three. With two built
regions the shrine cap is three, so the current maximum is `.045`. Saved shrine ranks through
the stat's declared maximum of five are preserved, giving a supported maximum of `.055`.

| Bonus outcome | Probability | Zero Luck | Current max `.045` | Saved-rank max `.055` |
|---|---|---|---|---|
| Heart | `.012 + L` | 1.2% | 5.7% | 6.7% |
| Acorn (both bands) | `.068 + 3L` | 6.8% | 20.3% | 23.3% |
| Magnet | `.005` | 0.5% | 0.5% | 0.5% |
| Clock | `.004` | 0.4% | 0.4% | 0.4% |
| Bomb crate | `.006` | 0.6% | 0.6% | 0.6% |
| No bonus | `.905 - 4L` | 90.5% | 72.5% | 68.5% |

The total bonus chance remains `.095 + 4L`, exactly the old final threshold. Each shrine rank
adds two percentage points to the total; each Clover rank adds four. Luck increases hearts and
acorns while retaining the utility drops' baseline chances. Every reward's chance is positive
and nondecreasing over the entire supported range. No normalization steals probability from a
different reward, and the total is at most 31.5%, leaving a valid no-bonus remainder.

`combat.js` declares individual, nonnegative widths in `ENEMY_DROP_BANDS`: heart, first acorn,
magnet, clock, bomb crate, final acorn. The acorn widths are `.028 + L` and `.040 + 2L`.
`enemyDropKind` accumulates these widths, using integer baseline units per thousand to preserve
the old zero-Luck boundary values and roll-to-reward ordering. Intervals include their lower
bound and exclude their upper bound; equality advances to the next band. The selector consumes
no randomness itself; `killEnemy` supplies the existing single bonus roll.

The defect had clock's upper bound `.049 + L` following magnet's `.045 + 2L`. Its width became
zero at `L=.004`; bomb crates vanished at `.01`. The unused utility probability was inadvertently
awarded as acorns. Restoring those widths reallocates that probability back to clocks/bombs
without raising the total bonus rate. No other economy or combat tuning is included.

## Evidence

- Before the fix, executing 2,000 evenly spaced midpoint rolls through actual enemy deaths produced
  8 clocks / 12 bomb crates at zero Luck and 0 / 0 at one Clover. All 23 positive-Luck combinations
  violated the intended widths. [Failing reproduction](../../scratch/tests/2026-09-16T05-37-36-449Z-WXiT7B/index.html).
- `tests/runtime/luck_drops.cjs` covers all 24 combinations of shrine ranks 0–5 and Clover 0–3.
  Current shrine ranks are bought through the real menu; Clover ranks use actual rolled offers;
  ranks 4–5 are loaded as saved compatibility fixtures. The suite executes 48,000 sweep kills,
  then checks the exact lower/upper boundaries and adjacent representable doubles through both
  the selector and actual death path. It checks positive widths, total probability, no-bonus
  remainder, per-reward monotonicity, unchanged XP/boss loot and duplicate-kill protection.
- Every tested combination now produces exactly 8 clocks / 12 bomb crates per 2,000-roll grid.
  Zero Luck counts remain heart 24, acorn 136, magnet 10, clock 8, bomb 12, none 1810.
  At `.055` they are 134, 466, 10, 8, 12, 1370. This is a deterministic partition check,
  not an observed natural-frequency claim.
- `npm run check`: bundle validation, 9 Python tooling tests, 4 Node tooling tests and **27/27
  runtime suites**, seed `meadow`. [Check report](../../scratch/tests/2026-09-16T05-40-09-094Z-u1Bzft/index.html).
- `npm run test:browser -- luck_drops preparation --seed mf05`: **2/2 passed**.
  [Opened browser report](../../scratch/tests/2026-09-16T05-41-05-752Z-m7AKgC/index.html).
  Real key input buys three shrine ranks, selects three Clover offers, then approaches and collects
  clock/bomb drops produced by real kills with controlled rolls. Freeze activates and a nearby
  enemy takes the unchanged 30 bomb damage. All ten `luck-drops/` screenshots were inspected at
  1440×810 and 640×360: readable shrine rank/cap, visible pickup sprites after the death effect,
  freeze feedback and explosion/damage feedback. Debug positioning/progress fixtures are used;
  this is not an ordinary-play balance study.

All MF-05 acceptance conditions have evidence. No remaining MF-05 gap; MF-06 can proceed separately.
