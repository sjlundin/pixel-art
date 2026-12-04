# 2026-12-04 – spawn points and the walk to the hero

Sebastian: a few places mobs spawn that they cannot move from, and maybe a slight pathfinding issue.

## What was wrong

Measured headless: every field pack woken, the hero stood at eight points round it, twenty-four seconds each.
47 walker/position cases never reached the hero.

1. **Feet in a wall.** A walker collides on the point 3 px under its centre, but `freeSpot` tests the centre.
   `spawnEnemy` saw a solid foot, asked `freeSpot`, got the same spot back. Such a beast can never move
   (`meadow:green_e`, one shroomp, every time).
2. **Homes on landmarks.** Four pack homes are set on solid ground: `green_e` (102,53), `mill` (47,73),
   `ford` (156,77) in the meadow and `centre` (96,58) in the Woods, which is in the middle of a clump of trees.
   Members were scattered to whatever open tile the ring search met first, and idle ones pushed at the landmark.
3. **No pathfinding.** Walkers went straight at the hero and sidestepped when blocked. Anything concave (the mill,
   the ford rocks, the orchard, the east hill) held them for good; field packs are never relocated.
4. **Spinies.** After a roll with the hero more than 220 px away a spiny kept coasting on its last heading in
   bursts (one crossed 490 px to the map edge), and one that stopped out of range never moved again.

## What changed

* `world.js`: `reachSpot(x, y, comp)` (nearest place a walker's foot is on open ground of that walkable region),
  `homeComp` (the open ground a hand-placed home means), `walkClear` (a straight walk as the walker really moves,
  no squeezing between two diagonal solids), `navField` (flood from the hero's tile, 40 tiles out, redone on tile
  change, solidity change and twice a second) and `navDir` (heading for one walker: straight when clear, else the
  farthest tile down the route it can walk to; it keeps the way round it chose last frame).
* `spawning.js`: `spawnEnemy` uses `reachSpot`. `field.js`: a pack stands on the nearest open ground beside its
  home, all members on the same walkable region, and mills round that point.
* `update.js`: walkers steer by `navDir`; the old sidestep only runs when there is no route. A walker found with
  its feet in a wall steps out. A spiny out of rolling range drops its roll velocity and walks; rolls aim down
  the route. A staggered spiny in range still stands still.
* `tests/runtime/spawn_reach.cjs` (new), `debug.js` exposes the helpers, `ARCHITECTURE.md` world.js row.

## Result

47 stuck cases to 0 real ones (the east hill pack needs 26 s for a 56-tile way round; it arrives). 47/47 runtime
suites. Classic mode: 55 beasts, 0.35 ms a tick with rendering stubbed. Checked in the built page: the `green_e`
pack reaches a hero east of it. Browser suites not run.

## Left for Sebastian

* The four homes above are still where they were placed; the code now reads them as "the ground beside this".
  Say if any should move instead (the Woods `centre` one is the odd one: its ground is five tiles north).
* Difficulty: packs now always arrive, and a spiny left behind walks back into range. That is harder than before
  in the places where rocks used to hold them.
* A pack member walking home (not chasing) still goes straight and can rest against an obstacle until woken again.
