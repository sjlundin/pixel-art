# Field and arena

Status: **BUILT, the default game since 2026-10-06.** Built 2026-10-02 as the `?slice=1` experiment and reworked
the same day after Sebastian's first playtest. After round 2 his verdict was "slice works, build on it": the flag
was flipped, and `?classic=1` now plays the old blend (waves, XP gems, the nightfall clock) for comparison and for
the classic regression suites. The code still calls the mode `SLICE`.

## Why

Sebastian's verdict on the classic game was that the Zelda half and the survivors half fight each other. Travel
feels mindless, finding things is frustrating under pressure, and quests swing on upgrade luck. The slice
alternates the two halves instead: a calm **field** where progress is permanent, and contained **arenas** with
their own build.

His first slice playtest found three problems, all addressed in round 2:

* Arenas could be pre-levelled. They copied whatever build you carried, which included Woods levels, vault choices
  and Growth levels.
* After the crypt and the King, the hero was far too strong. Permanent hearts, mastery and full shrine stats all
  stacked.
* Hearts are too blunt a reward, and worth the most to the heroes designed with few of them.

## How to play it

`npm run dev`. The old blend is `?classic=1` (for example `http://localhost:8765/demo/?classic=1`).

## Rules

| | Field (Willow Meadows, Whispering Woods) | Arenas (Sunken Crypt, each boss ring, the Covenant Candle) |
| --- | --- | --- |
| Enemies | hand-placed packs (`FIELD_PACKS`, 12 meadow + 9 Woods): idle at home, chase within 96px or when hit, walk back past a 300px leash; a cleared pack stays down this expedition, dropping 2 acorns (+1 heart if hurt) | summoned through sigils |
| Waves / clock | none; the HUD reads THE FIELD / NO CLOCK | each arena's own timer |
| XP / levels | no gems; field chests give acorns, not level-ups | full gems and level-ups |
| Enemy scaling | none (`enemyMinutes()` is 0) | arena time only, from minute 0 |
| Build | whatever you carry | **always the clean kit** (`G.kit`): taken when the expedition begins, holding the hero, mastery, shrine stats and departure boosts, with no levels. The field build is handed back afterwards |
| A fall | ordinary death | costs the attempt only (`arenaDefeat`): full HP, field build back, expedition goes on |

**The order is gated, Zelda-style:**

1. The King's ring (needs Morrel and the Violet lead, as before).
2. The Sunken Crypt. Its stair is sealed by spores until the King has fallen (this expedition or banked): the
   entrance shows a plank door crusted with purple spores (`crypt_entrance` anim `sealed`), standing at it puts
   the reason on the message row (no Enter button), and a weathered sign beside it (meadow tile 120,81, read with
   E like a note, `signText` in `field.js`) says who holds the seal; once the King is down it hints at the lantern.
3. The crypt's armory chest holds the **Ember Lantern**.
4. The lantern's fire clears the thorn wall across the Fallen Oak trail (meadow column 13, rows 80–87). That opens
   the Woods for good (`META.story.ember_trail`). Existing saves that have reached the Woods count as open.

**Bosses** (`boss_patterns.js`):

* Every hit costs a full heart (damage 2).
* Each boss has three phases, turning at 66% and 33% health. A phase turn is a roar plus a shockwave ring.
* Every big attack is telegraphed:
  * circles and arcs that fill red before they land
  * lanes, yellow as a warning and red as damage
  * waves: rings that roll outward
* All of them go through `hurtPlayer`, so a roll's opening frames slip any of them.

| Boss | Moves |
| --- | --- |
| **Warden** (bone_knight) | Chain charges along a shown lane (2/2/3); into a wall he staggers for 1.5s. A wide sweep when crowded. Bone rain from phase 2. Shockwaves after charges in phase 3. |
| **King Shroomp** | Leaps (visible arc) to a shown landing circle, chaining 1/2/3 leaps. Spore rings on landing from phase 2. A spore burst (two rings and a brood) every third move. |
| **Hollow Oak** | Root lanes fanned at you (3, then 5). Root rings from phase 2. Thorn bursts under your feet in phase 3. Briarlings throughout. |

HP multipliers in `BOSS_PAT.hp`, tuned by probe: an invulnerable hero standing still kills the King in about
78–100s, the Hollow Oak in about 77s, and the Warden in about 66–75s at levels 6–8 (252s at level 4).

**Rewards** are shared by every hero, because they open the world and redoing a dungeon per hero is the
repetition we are trying to remove:

* **Ember Lantern** (Q, 0.7s cooldown): burns enemies and brambles.
* **Warden's Oath** (`META.story.wardenOath`), the crypt's boss prize *instead of* the Heart Container. A hit
  slipped in a roll's opening frames triggers a riposte: a burst of `8 × might` (double on bosses) within 48px,
  knockback and an interrupt, and a 1.5s slow within 96px. Once per roll.
* **Ember caches** in Thornhollow and the Hayloft glade: 25 acorns each, banked once.
* The classic Heart Container does not apply in the slice, not even from an existing save.

**Shrine blessings** count half for the continuous stats (`SLICE_SHRINE`: armor gives one half-heart a rank;
might, cooldown, area, haste, magnet and XP are halved). Amount, revive, luck and greed stay whole. Growth levels
never reach an arena.

## Under `?classic=1`

Everything above is inert. Visible in both modes: the glades and their necks are carved in `meadow.py`, so in the
classic game they are open, empty clearings; the trail wall exists only as runtime brambles in field and arena.

Twelve runtime suites and three browser suites (`farm`, `preparation`, `pressure_clocks`) test classic rules such as
waves, XP gems, the clock waking the boss and full shrine stats. They load with `classic: true` (runtime harness) or
`classic=1` (browser query) and stay as regression cover for the old blend. `field_slice` and `story_field` cover the
default game. Because the
region change shifted the world's random rolls, `upgrade_rewards`' magnet test now counts gems only.

## Evidence

* `tests/runtime/story_field.cjs` (2026-10-06): the story spine in the default game. It covers Morrel's beacons in the
  field, the town lead, Violet's rescue in the King's ring, the crypt opening, and the Covenant Candle as an arena: a
  fall costs only the attempt, then a full run, then Alder's chest opens the Woods lead.
* `tests/runtime/field_slice.cjs`: packs and calm field, clean-kit arenas after a pre-levelled field build, the
  sealed crypt, the King's ring (barrier, sigils, fall, pattern fight, phase turn, clear), the crypt arena, the
  lantern, the Warden's patterns and Oath (no heart), the riposte (once per roll), a crypt fall, the trail burning
  for good, glade regrowth, the Woods as field, halved Might, and the unflagged game.
* `npm run check` 37/37; `npm run test:browser` 34/35 (the known `pressure_clocks` failure).
* Browser captures: King's landing circle, Warden's charge lane (plus round-1 captures of the field, ring,
  lantern, brambles, glade).
* No-skill bot (no rolls) still falls in 11–23s in the rings. Rolling is the intended answer; no human playthrough yet.

## Open questions for Sebastian

1. Do the telegraphs read fast enough at speed? Are the wind-ups (0.45–0.95s) fair?
2. Is the riposte strong enough to feel like a reward, or too strong against bosses?
3. Should a crypt fall keep opened doors and keys (Zelda) instead of resetting?
4. What else belongs behind brambles besides acorns?
