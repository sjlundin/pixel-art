# The Zelda layer: roll, long grass and the Sunken Crypt

Delivered 2026-10-01 (uncommitted until Sebastian has played it). Brief: "a survivor arena game meets
A Link to the Past". Three pieces, each built on an existing pattern:

| Piece | Primary pillar | Player behaviour it improves |
|---|---|---|
| Roll (Shift / Space / double tap) | Readable survival | An active answer to a tell: roll through a charge, a bolt or a gap in the crowd instead of only walking away |
| Long grass and soft plants | Places worth knowing | Moving and fighting changes the field; cutting is a small, honest reward for routing through grass |
| The Sunken Crypt | Places worth knowing + readable survival | A dungeon with an approach, landmark rooms, locks, a consequence and a way home; each room is an arena with a stated start, stop and retry rule |

## Roll (`src/game/roll.js`)

* Shift always rolls. Space rolls only when nothing is in reach to talk to or use (keepers, gates, home
  still come first). Touch: a double tap.
* 0.32 s tumble at 230 px/s along the held direction (or the facing when idle), about 60 px. Recharges in
  0.95 s; a small white sparkle at the feet says it is ready again. No HUD meter (the HUD stays quiet).
* The first 0.26 s cannot be hurt (`rollDodges`, checked in `hurtPlayer`); the first slipped hit shows DODGE.
* Head first into a wall: BONK (0.38 s daze, a shake, stars). The roll respects the Ward's departure rule.
* It cuts grass and breaks pots along its path, so Violet and Fern can cut too.
* Difficulty note: the roll is a new defensive verb. Enemy numbers were not changed; whether it makes the
  slice easier than intended needs real play (see the session note).

## Long grass (`src/game/cuttables.js`, `art/99_long_grass.lua`)

* Terrain `'` now draws the `long_grass` sheet (three tuft variants by tile hash). Ten authored fields in
  `tools/regions/meadow.py` section 11 put 225 tiles where fights already happen (never inside the Kingshill
  circle or the Ward). `render_region.py` draws the same tiles.
* The sword's real sweep (same arc as its hits), the whip and the roll cut long grass to `stubble` and remove
  soft plants (`CUT_PROPS`: bushes, ferns, grass tufts, Woods ferns and brambles). Solid props are never cut.
* Drops per cut: 3.5% heart (only when hurt), 2.5% acorn, 12% small gem. Nothing is cut in the Ward.
* Lifetime: **this expedition**. Every new world grows back.

## The Sunken Crypt (`src/game/crypt.js`, `render_crypt.js`, `tools/regions/crypt.py`, `art/99_crypt.lua`)

**Approach.** A stair in the long grass on the river bank east of Kingshill (meadow object `crypt`, tile
118,80). It is an ordinary passage gate: entering keeps the expedition and build, like region travel.
`REGION_DEFS.crypt` is an `interior`: no clock, no roaming spawns, no waypoint, not listed on the world map.

**Rooms.** A 3x3 grid of one-screen rooms (30x17 tiles), five used in a cross. The camera locks to the room
and slides 0.5 s through a doorway; the world holds still during the slide. Walls `B`, floor `D`, rune
inlays `u` (drawn as a ritual circle, teal at rest, red while the room is sealed). Dark rooms with banded
pools of torchlight and the hero's own light, drawn at half resolution with hard steps.

| Room | What happens | Reward |
|---|---|---|
| Stair Hall (entry) | Quiet; statues, torches, pots, the stair out | - |
| Hall of Shutters | Trial: survive 0:30 (skeletons, bats, shroomps), then finish the rest | Small key |
| Ossuary (small-key lock) | Trial: survive 0:40 (ghosts, bats, skeletons, imps) | Big chest -> BIG KEY item-get |
| Armory (optional) | Trial: survive 0:35 (beetles, spinies, skeletons, imps) | Treasure chest (vault-grade choice + 6 acorns) |
| Warden's Hall (big-key lock) | The Bone Knight, room sealed | Heart Container item-get, then a light that returns you to the meadow |

**Trial contract** (tell -> danger -> recovery -> response). Start: stepping into the room drops every
door's shutters (slam, shake, banner with the time to survive). Tell: each beast's sigil burns 0.8 s on a
free tile at least 72 px from the hero before it stands. Waves: bursts tighten by a third over the clock.
Stop: the clock ends the summoning (banner); the room is solved when the last beast falls; shutters rise,
the reward appears. Retry: dying ends the expedition as usual; the next expedition gets a fresh crypt.
Beasts (fliers too) are confined to the room. Enemy strength uses the ordinary expedition clock and
`hpMul` 1.5 (between the meadow and the Woods).

**Progress lifetime.**

| Progress | Lifetime |
|---|---|
| Solved rooms, small key, big key, opened chests, broken pots | This expedition (kept if you leave and re-enter during it) |
| Heart Container | **Unlocked permanently** at pickup (`META.story.cryptHeart`, saved then): +1 heart (2 HP) on every later expedition |
| Acorns, XP, kills earned inside | The ordinary expedition rules |

The Warden's death does **not** count as a region clear: no mastery, no shrine cap, no bank bonus, no
Go Home offer (`cryptBossFell` replaces that path in `killEnemy`). A repeat Warden (heart already taken)
gives 10 acorns and a vault-grade chest instead.

**Item-get.** `G.state = 'itemget'`: the hero faces you with the prize overhead and turning rays, a slate
panel names it and its lifetime, the world waits, and Enter (after one second, so a held key cannot skip
it) continues. Original fanfare; no Nintendo melody was copied.

## Tests and evidence

* `tests/runtime/roll_cut.cjs`: distance, cooldown, invulnerable opening, wall bonk, Space priority,
  Ward exclusion, roll/blade cutting, stubble, plant removal, regrowth.
* `tests/runtime/crypt.cjs`: stair, quiet entry, room camera and slide, sealing and solid shutters, sigil
  before spawn, confinement, waves -> mop -> solved, key, both locks, pots, big chest item-get timing,
  Warden without a region clear, saved Heart Container, the light out, +2 HP and a fresh crypt next time.
* Browser review captures are in `scratch/zelda/` (not tracked). The session note lists suites and seeds.

## Not done / open

* No unfamiliar-player run; trial lengths, wave sizes and the roll's effect on difficulty are first guesses.
* The crypt has no local atlas markers; the corner map shows seen rooms only (by design, like a dungeon map).
* The Armory chest and the repeat Warden use the existing vault-grade chest; there is no new item.
* `floor_rune` art exists but the game draws the circle procedurally (the tile read as threat reticles).
