# Weapon polish and opening boomerang balance

## Ice Bloom — September 12, 2026

Replaces Ice Shard with a utility throw. One snowflake travels up to 150 pixels
in 0.55 seconds, grows until 0.8 seconds, then bursts once at its locked aim point.
It deals no contact damage. All enemies in the burst take frost damage and move
at 50% speed for the slow duration. The flake and HUD icon use a branching pixel
snowflake; the burst shows its area with an expanding icy ring and six flakes.

| Level | Burst damage | Radius | Slow duration | Cooldown |
|---|---|---|---|---|
| 1 | 2 | 32 px | 2 s | 2.2 s |
| 2 | 3 | 36 px | 2.3 s | 2.1 s |
| 3 | 4 | 40 px | 2.6 s | 2 s |
| 4 | 9 | 46 px | 2.8 s | 1.85 s |
| 5 | 15 | 54 px | 3 s | 1.65 s |

Values are before hero, passive and elemental modifiers. Levels 1–3 buy control;
levels 4–5 provide the damage payoff. Base count stays at one; amount bonuses
add throws. Blizzard adds a second bloom, 1.5× damage, 1.2× radius and a 3.5-second
slow. The internal `ice_shard` key remains compatible with existing unlocks.
Validated with `node tests/runtime/ice_bloom.cjs` and the weapon runtime/browser
checks. These are initial tuning values; subjective balance still needs playtime.

September 11, 2026. Changes are in `src/game/` (see `docs/ARCHITECTURE.md`), with physical weapon art in
`art/40_weapons.lua` and `art/41_weapons_wave2.lua`. Rebuild the playable bundle
with `python tools/build_demo.py`.

## Why adjust cooldown instead of damage?

A level 1 boomerang deals 3 damage per contact, pierces every enemy in its path,
and can damage that enemy again after 0.35 seconds. A typical outward and return
pass therefore deals 6 damage per target per projectile. Fern starts with an
extra projectile, so two rangs can deliver 12 damage per volley when both cover
the same target. They can instead clear two separate lanes.

At level 1, a bat has 3 HP, a slime 5 HP, and a shroomp 6 HP. Reducing damage
from 3 to 2 would remove the one-hit bat kill and the two-pass slime/shroomp
kill. That would be a much larger opening nerf than requested. Keep those
breakpoints and give crowds a little more time between volleys.

## Calculation

For two landed contacts per projectile, sustained nominal damage per second is
`2 × damage × projectile count × 1000 / cooldown in milliseconds`.
This is a contact-budget comparison, not a prediction of actual kills per second:
spread, enemy motion, knockback, overkill, elemental matchups, and kiting all matter.
Extra contacts near the turn or during a long return are still possible.

| Level | Cooldown before → after | One-copy loadout DPS before → after | Fern DPS before → after | Reduction |
|---|---|---|---|---|
| 1 | 1.90 → 2.15 s | 3.158 → 2.791 | 6.316 → 5.581 | 11.63% |
| 2 | 1.70 → 1.85 s | 4.706 → 4.324 | 9.412 → 8.649 | 8.11% |
| 3 | 1.50 → 1.50 s | 13.333 → 13.333 | 20 → 20 | 0% |
| 4 | 1.30 → 1.30 s | 18.462 → 18.462 | 27.692 → 27.692 | 0% |
| 5 | 1.00 → 1.00 s | 48 → 48 | 64 → 64 | 0% |

For context, Pip's level 1 sword deals `4 / 0.75 = 5.333` nominal DPS to a
target within its short sweep. Violet's level 1 fireball rounds `4 × 1.2` to
5 damage: `5 / 1.3 = 3.846` DPS against a neutral target, or `8 / 1.3 = 6.154`
against fire-weak shroomps. Fern's 5.581 assumes both rangs land both passes
on the same target; her piercing and ability to steer returning rangs remain
her crowd-clearing advantages. These comparisons exclude crits, secondary
effects, shrine investment, mastery, and passives.

Damage, projectile count, range, acceleration, return speed, hit cooldown,
lifetime, first-throw readiness, and Gale Rangs evolution are unchanged.
Cooldown bonuses still multiply the base cooldown. Catching never refunds it.

## Visual changes

- Boomerang: brass tips, wrapped wood and a cyan windstone; gold outbound trail,
  cyan return trail, spinning glints and a small catch spark.
- Axe and hammer: brighter bevelled steel, brass fittings and distinct grips;
  short silver trails convey their motion.
- Fireballs, ice shards and magic orbs: distinct warm, cyan and lilac pixel trails.
- Stars and books: short orbit trails, using simulation time so pauses freeze them.
- Bombs: a dotted blast-radius indicator, disappearing fuse segments, fuse sparks
  and a brief final blink. Thunder gains small branches and an impact ring.
- The existing sword sweep and whip animations remain intact.

Trails store at most six positions per projectile, sampled at 30 Hz. Rendering
does not mutate combat state. No new sprite dimensions, frame counts, palette
colors, asset dependencies or save-format changes are introduced.

## Verification

`node tests/runtime/weapons.cjs` exercises the real combat code: kill
breakpoints, piercing, returning to a moving player, 30/60/144 Hz updates,
Fern's projectile bonus, evolutions, cooldown modifiers, bounded trails and
repeat rendering. An optional pre-change source path compares flight, damage
and catch timing directly. The before/after comparison passed for targets at
40, 80, 110, 125 and 140 pixels, with both stationary and moving players.

`node tests/runtime/sword.cjs` checks existing sword collision and stagger.
With Playwright on `NODE_PATH`, `node tests/browser/weapons.cjs` renders
the bundled game in Chrome, checks for browser exceptions and writes inspection
screenshots under `scratch/weapon-review/`. Sprite animation frames were inspected
at 6× using Aseprite's preview script. No external art-director review is claimed.

This is a deliberately modest first tuning pass. Long player runs remain useful
for evaluating XP snowballing and the existing level 3 projectile-count spike.
