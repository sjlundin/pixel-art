# Queued upgrade rewards and consumed healing

MF-01 and MF-02 repair reward integrity in the existing expedition build loop.

## Behavior

- `gainXp` consumes every crossed threshold and preserves the remainder, including
  XP multipliers. A 600-XP collection at level 1 earns nine choices, reaches level 10,
  and leaves 56 XP toward the next 148-XP threshold.
- `G.choices` holds the active offer. `G.pendingChoices` queues one vault-eligibility
  boolean per waiting reward. Selection opens the next offer immediately, keeping
  the simulation paused. Cards are rolled at opening so previous picks, slot caps
  and evolution eligibility are reflected in the next offer.
- Reroll replaces only the active offer and spends one existing reroll charge.
  It neither creates nor consumes a queued reward and retains vault eligibility.
- Dropped chests in the pickup batch add their own rewards. Nearby authored chests
  and vaults wait until the pickup rewards are resolved, then open once.
- `G.pendingLevels` remains Growth's starting-level allowance with the existing
  departure delay. Those levels grant choices without consuming XP. A fresh
  expedition clears both reward state and the temporary build.
- Red Potion heals to maximum HP without entering `G.passives`. Empty ordinary
  slots remain available in subsequent offers, four ordinary kinds still cap the
  pool, and another heal can be offered after further damage. The existing heal
  fallback for an exhausted offer pool remains unchanged.
- The guaranteed ritual Duplicator gift still fits beyond four passive kinds and
  can itself upgrade. It does not create more ordinary slots. The existing HUD
  and upgrade count now naturally omit consumed potions.

No saved META shape or migration changed: active expedition builds are not resumable
saves. Approved heroes, combat numbers, progression gates and gift rules are unchanged.

## Acceptance evidence

| Gate | Evidence |
| --- | --- |
| Normal XP, oversized gem and 60 simultaneous red gems | `runtime/upgrade_rewards`: exact accepted reward count, applied rank increments, level, remainder and no extra reward after resuming |
| Magnet sweep | Two remote piles at different distances; actual magnet pickup pulls them through repeated paused screens; nine choices and 56 XP remain |
| Starting levels | Two Growth rewards alone and with early 600 XP; two/eleven choices respectively, no XP spent by Growth |
| Reroll and chest integrity | Rerolls while draining, two dropped chests before/after XP, deferred nearby vault and its legacy guaranteed reroll, fresh-expedition reset |
| Healing and future builds | `runtime/potion_slots`: two real potion selections each at zero/three/four kinds; 300 subsequent offers per sample; max HP, healthy exclusion with normal offers, new kinds only when room remains |
| Reserved gift | Heal before and after claiming the actual ritual chest with four kinds; Duplicator granted once, remains upgradeable, no additional ordinary kind offered |
| Interaction and appearance | `browser/upgrade_rewards`: live loop, ten real selections per viewport (nine levels plus chest), pointer/keyboard rerolls, number keys, arrow/Enter and card clicks; 0/4, 3/4 and 4/4 counts after healing |

Reproduced before the production patch: eight reward cases and all four potion
cases failed. [Failure report](../../scratch/tests/2026-09-15T13-31-30-339Z-37UFfb/index.html),
seed `mf01-mf02`.

`npm run check` passed bundle validation, 9 Python tooling tests, 4 Node tooling
tests and 25/25 runtime suites, seed `meadow`.
[Check report](../../scratch/tests/2026-09-15T13-34-28-102Z-ZTqyYK/index.html).

Browser suites `upgrade_rewards`, `rerolls` and `gateway_ritual` passed 3/3,
seed `mf01-mf02`. [Opened report](../../scratch/tests/2026-09-15T13-34-16-767Z-Wgwfjw/index.html).
Inspected all 20 `upgrade-rewards/` images: first/next/chest/resumed screens and
zero/three/four-kind potion before/after pairs at 1440x810 and 640x360. Headers,
cards and selection/reroll controls fit; subsequent counts exclude Potion.
Also inspected `rerolls/01-available.png`, `rerolls/02-spent.png`, and the ritual
reward's `12-duplicator-and-woods.png` / `13-reward-in-world.png` in that report.

These are functional and visual checks with synthetic pickup setups, not a fresh-file
ordinary-play or difficulty assessment. There are no remaining MF-01/MF-02 acceptance
gaps; the other must-fix gates remain separate work.
