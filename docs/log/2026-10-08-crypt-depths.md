# 2026-10-08 - The Sunken Crypt, deepened (phases 1-2 of CRYPT_DEPTHS.md)

Run as chained workflows. Claude Opus planned the work (`docs/features/CRYPT_DEPTHS.md`), and Opus reviewers plus the
lead reviewed each phase. Sonnet agents built and fixed, and Haiku ran the test suites. Nothing is committed: the tree
also holds other sessions' uncommitted work.

## Built

* **Phase 1, foundation:**
  * Two floors with 14 rooms, all in `tools/regions/crypt.py` (the object schema is in its docstring).
  * Stairs between floors with a fade and a floor banner.
  * The Warden's Hall, two screens tall, with a clamped following camera.
  * The `CRYPT_MECH` registry and `cryptHit` dispatch: sword, whip, roll, ember and weapons.
  * New tiles `~ O x C W`.
  * A per-floor tileset, a corner map per floor (B1/B2), and the Map and Compass.
  * The floor checkpoint on a fall.
  * Art batch 1: `crypt2_tiles`, `crypt_cracked`, `crypt_stairs_down`, `crypt_altar`, `crypt_statue_b`.
* **Phase 2, B1 mechanics** (each mechanic is its own fragment):
  * The ossuary sarcophagus push puzzle, guarded against a softlock.
  * Chapel braziers lit by the ember, burning 10 s with a 3 s gutter tell, which open the altar to the stair down.
  * Bell Hall orb and pegs, plus a skeleton pack.
  * Eight armory blade traps: a glint tell, then a slide, costing 2 HP.
  * The cracked wall to the secret Reliquary.
  * The stone tablet.
  * Art batch 2: the props and a decor family for each B1 room.

## Verified

* `npm run check`: 44/44 runtime suites, including the new `crypt_floors`, `crypt_b1`, `crypt_b1_ossuary_chapel`,
  `crypt_b1_bells_armory` and `crypt_b1_secrets`. `crypt_b1` walks all of B1 with real keys.
* Browser suites `crypt_seal` and `crypt_rooms` pass. `crypt_rooms` captures every room plus before/after frames of each
  mechanic, in `scratch/tests/2026-10-08T11-31-09-641Z-Vf7dbz/crypt-rooms/`.
* The lead looked at the region render (`scratch/crypt_half.png`) and B1 contact sheets (`scratch/crypt_depths/`).

## Not done (phase 3 onward)

* **B2 is rough but walkable to the Warden:**
  * The vault is not dark yet.
  * The lever drains the cistern instantly, with no animation.
  * The gallery's crumbling floor is a stub.
  * The spring is a cyan placeholder square.
  * The Bone Knight stands in for the Gravekeeper.
  * B2 has no decor family, and in-game it does not yet read teal and wet (the darkness overlay flattens it).
* The phase-2 round-1 re-review was stopped early so Sebastian could playtest. Tests were green at the stop.
* Open design call for Sebastian: a fall wakes you at the floor's arrival and keeps the crypt's progress. v1 reset the
  whole crypt.
