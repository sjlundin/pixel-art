# 2026-10-02 – Field-and-arena slice

Sebastian's verdict after playing: the Zelda and survivors halves conflict. Travel feels mindless, finding things is
frustrating, quest outcomes swing on what dropped on the way, and the reset makes it all feel like starting over.
We agreed to test the fix of alternating the two halves instead of blending them: a calm field with permanent
progress, and contained arenas with their own build. He chose the **Ember Lantern** as the crypt's tool and
**levels in arenas only**. Built behind `?slice=1`; nothing is committed; for him to play.

## Built

* `src/game/field.js` (new fragment, after `crypt.js`): field packs, no waves/clock/XP in Willow Meadows, the arena
  build snapshot/hand-back, arena falls, the King's ring arena, the lantern, brambles, caches, HUD and objective.
  The rules table is in `docs/features/FIELD_SLICE.md`.
* Hooks, each one line and inert without the flag: `spawning.js` (`enemyMinutes`, `updateField`, wave/clock
  guards, `startHillArena` from `wakeBosses`), `update.js` (`packSteer`, no relocation for pack beasts, field
  chest), `combat.js` (no gems in the field), `run.js` (`arenaDefeat` from `gameOver`, crypt hand-back in
  `enterRegion`), `crypt.js` (arena begins in `enterCrypt`, lantern in the armory chest, `arenaGrow`),
  `gateway_ritual.js`, `input.js` (Q), `render.js`, `hud.js`, `hub.js`, `world.js`, `debug.js`.
* Art: `art/99_ember_lantern.lua` (`ember_lantern`, `bramble` a/b/ash). The bramble went through three drafts: a
  flat blob, then a rock-like procedural tangle, then hand-drawn thick vines with K gaps. Built with `only=`; the
  partial-build float bug rewrote the 24px hero timings again, so the manifest was restored and only the two new
  lines were inserted.
* Region: `tools/regions/meadow.py` section 13 carves two glades with bramble necks (Thornhollow above the spring,
  the Hayloft glade beside the drying shed; its neck was moved two tiles west after the first capture hid it
  behind the shed). `demo/regions/meadow.json` regenerated.
* Tests: `tests/runtime/field_slice.cjs` (new). `tests/runtime/upgrade_rewards.cjs`: the magnet sweep now counts
  gems only. The region change shifted the world RNG, so a rolled blade cut long grass and left an acorn.

## Verified

* `npm run check`: **37/37** runtime suites, seed `meadow`; `scratch/tests/2026-10-02T09-16-13-646Z-TDNCg7`.
* `npm run test:browser`: **34/35**; the failure is the known `pressure_clocks` one (fails the same on a clean HEAD).
* In-app browser on port 8766 with `?slice=1`, driven through `__MS`: field HUD, a pack fight, the ring barrier and
  summoning, the lantern item-get, brambles burning and burnt, the glade and its cache (+25 banked), and the crypt
  hall arena at level 1.
* Bot probe (no rolls, synthetic): the arenas kill mindless input in 11–23s, against 27–33s for the classic opening.
  The arena openings were eased once (King's ring and crypt hall) because they now start at level 1; the numbers
  remain first guesses.

## Not done / for Sebastian

* No human playthrough. Difficulty, pack count and the leash are dials waiting on his hands.
* Woods stays classic under the flag (waves, XP). The slice is Willow Meadows plus its crypt.
* Caches hold placeholder acorns. The open questions are listed at the end of the feature note.
* The 24px hero work from the earlier session is still uncommitted alongside this; neither was committed.

## Round 2 (same day, after Sebastian's first slice playtest)

His findings: arenas could be pre-levelled; doing the crypt and the King early made the hero far too strong; heart
rewards are too blunt and favour the high-HP hero; the Warden charged only once. Decisions (his picks): the
Warden's prize becomes a **roll upgrade** (the Warden's Oath riposte), bosses become **pattern bosses** built
around the roll, and all the earlier fixes go in.

* Clean kit: `G.kit` is snapshotted at the end of `beginRun`. Every arena starts from it; the field build is
  handed back after.
* The Woods are field (9 packs, no waves/clock/XP). Boss rings are region-generic (`startRingArena`), so the Hollow
  Oak gets one too.
* Gates: the crypt stair is sealed until the King falls. A thorn wall across the Fallen Oak trail (meadow.py adds
  it with a check that it really seals the west gate) burns once and stays open.
* `boss_patterns.js` (new fragment after field.js): hazards (circle/lane/arc/wave), three phases, Warden/King/Oak
  move sets, damage 2 per hit, HP multipliers probed to about 60–120s on a clean kit. The King's leap has a visible
  arc (`e.lift` in render.js).
* `art/99_ember_lantern.lua` gains `warden_oath` (manifest restored again around the partial-build float bug).
* Shrine continuous stats halved in the slice; Heart Container ignored in the slice.
* Verified: 37/37 runtime, 34/35 browser (known `pressure_clocks`), captures of the King's landing circle and the
  Warden's charge lane. Still no human playthrough; nothing committed.
