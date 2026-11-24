# The Sunken Crypt, deepened: two floors, fourteen rooms, secrets

Status: **phases 1-3 BUILT (B1 2026-10-08, B2 2026-11-23: both floors fully playable); phase 4 (whole-dungeon playthrough) next** (Claude Opus plans and reviews;
Sonnet agents build in phases through a workflow). Progress and gaps: `docs/log/2026-10-08-crypt-depths.md`, `docs/log/2026-11-23-crypt-b2-polish.md`.
Supersedes the five-room plan in `SUNKEN_CRYPT.md` once built; that note stays as the history of v1.

Brief from Sebastian: improve the first crypt. Fully playable, unique rooms, at least two floors, secrets, every
room different from every other. Quality over speed (see `realm-map` and `ART_QUALITY_GUIDE.md`).

## Design rules (every room obeys them)

1. **One idea per room.** Each room owns one mechanic and one look nobody else uses. A room is legible in its
   first second on screen: you see the puzzle, the danger and (usually) the reward before you touch anything.
2. **A Link to the Past grammar.** Small keys open small locks, the big key opens the boss, the map shows rooms,
   the compass shows chests and the boss, the dungeon item (Ember Lantern) is found halfway and the second half
   is built around it. Shutters, cracked walls, blocks, pegs, blade traps, braziers, water, pits.
3. **Survivors fights stay the combat.** Fights are sigil summonings, hand-placed packs or a boss; nothing roams.
   The crypt is still an arena (`arenaBegin('crypt')`, the clean kit). Difficulty is not softened.
4. **Every tell before every danger** (the trial contract in `SUNKEN_CRYPT.md`): sigils before beasts, a shake
   before a floor gives way, a blade trap's eye glints before it slides.
5. **Hand-authored**: `tools/regions/crypt.py` places every tile and object; the game owns behaviour.

## The plan

Room cell = one screen, 30x17 tiles (480x272 px). Two floors in one region map (the floors are separate areas
of the same tile grid; stairs teleport between them). Rooms carry `floor: 1|2`. A room may span more than one
cell (the Warden's Hall is 1x2 cells); the camera follows the hero inside a big room, clamped to its walls.

### B1 - THE UPPER CRYPT (slate stone, warm torches: the existing `crypt_tiles`)

```
        [ reliquary* ] [ chapel ] [ bells ]
        [ ossuary  L1] [  hall  ] [ armory ]
                       [ entry  ]
```

| id | Cell | Name | The one idea | Reward / exit |
|---|---|---|---|---|
| entry | 1,2 | THE STAIR HALL | Quiet. The stair up to the meadow, owl statues, pots, a carved **tablet** (read with E) telling the crypt's legend and hinting "fire wakes the chapel". | - |
| hall | 1,1 | HALL OF SHUTTERS | The sigil **survival trial** (v1 rules, 0:30). | Small key 1 |
| armory | 2,1 | THE ARMORY | **Blade-trap gauntlet.** 6-8 spiked blades sit in alcoves between weapon racks; when the hero lines up with one (same row/column, clear line), its eye glints 0.25 s, then it slides fast to the far wall and creeps back. The racks force a zig-zag route to the dais. | Ember Lantern chest (repeat expeditions: 6 acorns + vault-grade chest) |
| ossuary | 0,1 | THE OSSUARY | Small-key lock (L1). **Push puzzle**: three stone sarcophagi, two floor plates. Walk into a sarcophagus for 0.35 s to push it one tile. Both plates pressed -> the chest rises. Leaving the room unsolved resets the blocks. | Crypt **Map** chest |
| reliquary* | 0,0 | THE RELIQUARY (secret) | Reached through a **cracked wall** in the Ossuary's top wall: a hairline crack only, broken by a roll into it or the lantern's ember. Reliquary shelves, candles, a chest. | 15 acorns |
| chapel | 1,0 | CHAPEL OF EMBERS | **Brazier puzzle.** Four cold braziers round an altar. The ember (Q) lights one; a lit brazier burns 10 s. All four lit at once -> the altar grinds aside and shows the **stair down**. Without the lantern: a line on the message row. | Stair down to B2 |
| bells | 2,0 | THE BELL HALL | **Crystal-switch pegs.** An orb switch (any hit toggles it) raises red pegs and lowers blue ones, or the reverse. The route to the chest needs two or three toggles; a hand-placed skeleton pack (3) wakes when you enter. | Small key 2 |

### B2 - THE DROWNED VAULTS (wet green-teal stone, moss, water: a new `crypt2_tiles`)

```
                       [ landing ] [ spring* ]
        [ vault   L2 ] [ cistern ] [ gallery ]
        [ warden  BK ] [   pit   ]
        [ (warden)   ]
```

| id | Cell | Name | The one idea | Reward / exit |
|---|---|---|---|---|
| landing | 1,0 | THE DROWNED STAIR | Quiet. The stair up to the chapel. The B2 **checkpoint** (see Falls). Dripping water, a broken statue. | - |
| cistern | 1,1 | THE CISTERN | **Water.** Deep water (solid) fills the south half; the south door stands beyond it. A drain grate in the floor. When drained, the water tiles animate down to wet floor and the route south opens. | Path to the pit |
| vault | 0,1 | THE LIGHTLESS VAULT | Small-key lock (L2). **Darkness.** No torches; the hero's light is half size. Four braziers, lit by the ember, stay lit and open pools of light. Ghosts (5, hand-placed) drift in the dark and wake when a light reaches them. The drain **lever** stands in the far corner. | Lever: drains the cistern |
| gallery | 2,1 | THE SINKING GALLERY | **Crumbling floor.** A causeway of cracked tiles over a pit. A tile shakes on first step and drops 0.6 s later; falling costs one heart and returns you to the last solid tile. The causeway forks; one branch dead-ends at a wall with a crack. | **Compass** chest |
| spring* | 2,0 | THE FORGOTTEN SPRING (secret) | Behind the gallery's cracked wall. A glowing pool: stepping in heals fully, once an expedition. A chest. | Full heal, 20 acorns |
| pit | 1,2 | THE GRAVEKEEPER'S PIT | **Mini-boss**, room sealed. The Gravekeeper (new enemy, 32x32 cap): shovel slam (red circle fills first), tosses skulls in a shown arc, calls three skeletons at half health. | Big chest -> **BIG KEY** |
| warden | 0,2 + 0,3 | THE WARDEN'S HALL | Big-key lock (from the pit, west door). **Two screens tall**; the camera scrolls inside it. Banners, a statue colonnade, the great rune. The Bone Knight (`boss_patterns.js`, unchanged). | Warden's Oath (default game) / Heart Container (`?classic=1`), then the light home |

Progression: entry -> hall (key 1) -> armory (lantern) -> ossuary (key 1: map, secret reliquary) -> chapel
(lantern: stair down) and bells (key 2) in either order -> B2 landing -> gallery (compass, secret spring) and
vault (key 2: lever) -> cistern drains -> pit (big key) -> warden. Every lock has its key on an earlier path;
the two lantern puzzles both come after the lantern.

## Shared systems (built in phase 1)

* **Floors.** `stairs_down` / `stairs_up` furniture with `to: <room id>` and an arrival tile. Stepping on one:
  0.35 s fade to black, teleport, camera set to the room, 0.35 s fade in, banner `B2 - THE DROWNED VAULTS`.
* **Big rooms.** Rooms may be any whole number of cells; the camera follows the hero, clamped to the room.
* **Room mechanic registry.** `crypt.js` owns rooms, doors, keys, chests, floors and camera. Each mechanic lives
  in its own fragment and registers itself: `CRYPT_MECH.push({ id, setup(M), update(dt), drawFloor(camx, camy),
  sortables(), light(pool), hit(x, y, r, by) })` (all optional). `by` is `'sword' | 'whip' | 'roll' | 'fire' |
  'weapon'`. The sword/whip/roll path (`cuttables.js`) and the ember (`field.js`) call `cryptHit(x, y, r, by)`,
  which forwards to every mechanic. Fragments: `crypt_blocks.js` (sarcophagi, plates), `crypt_fire.js`
  (braziers, darkness), `crypt_pegs.js` (orb switch, pegs), `crypt_traps.js` (blade traps), `crypt_pits.js` (crumbling floor, pit falls),
  `crypt_water.js` (cistern, lever), `crypt_secrets.js` (cracked walls, map, compass, spring, tablet),
  `crypt_gravekeeper.js` (the mini-boss).
* **Tiles.** `B` wall, `D` floor, `u` rune (as v1). New: `~` deep water (solid until drained), `O` pit (open
  drop), `x` crumbling floor, `C` cracked wall (solid, drawn as wall with a crack, breakable). A room's
  `floor` picks the tileset (`crypt_tiles` on B1, `crypt2_tiles` on B2).
* **Corner map.** Shows the current floor only, labelled `B1` / `B2`. Seen rooms as now. The Map reveals every
  non-secret room on both floors (dim until visited). The Compass marks unopened chests and the boss. Secret
  rooms appear only once found. Found secrets: banner `A SECRET!` and a chime; the crypt's clear banner says
  `SECRETS 1/2`.
* **Falls (arena defeat).** In a crypt this large a full reset would make B2 a slog of re-walking, so a fall
  wakes you at the current floor's arrival (entry on B1, landing on B2) with full HP and the field build back.
  Keys, solved puzzles, opened chests, the drained cistern and found secrets are kept this expedition; the room
  you fell in resets its fight (trial to idle, mini-boss or boss to full health). *Flagged for Sebastian: this
  is a deliberate change from v1's whole-crypt reset; the fights themselves are not easier.*
* **Lifetime.** As v1: rooms, keys, map, compass, secrets are this expedition; the lantern and the Oath (or the
  classic Heart Container) are permanent.

## Art (in `art/99_crypt_depths.lua`, fixed palette, 1px K outline on props and the Gravekeeper, none on tiles)

`crypt2_tiles` (floor_a, floor_b, floor_crack, floor_shadow, wall_top, wall_face, wall_face_b, water x2 frames,
water_edge, pit, pit_edge, crumble x3 frames, cracked_wall, wet_floor), B1 `cracked_wall` added beside the
existing tiles, `crypt_stairs_down` (32x32), `crypt_brazier` (cold, burn x3), `crypt_plate` (up, down),
`crypt_sarcophagus`, `crypt_lever` (up, down), `crypt_orb` (red, blue), `crypt_peg` (red_up, red_down, blue_up,
blue_down), `crypt_blade` (idle, spin x2), `crypt_altar` (32x32, closed, open), `crypt_tablet`, `crypt_map`,
`crypt_compass`, `crypt_spring` (32x32, animated), room decor (`crypt_rack`, `crypt_bones`, `crypt_pew`,
`crypt_banner`, `crypt_shelf`, `crypt_bell`), `gravekeeper` (one 2-frame `walk`, 32x32 cap, faces right).
Large static set pieces (a wall mural for the Warden's Hall, at most 64x48) may start from SDXL
(`C:/dev/sdxl-pixelart`) but must be redrawn or quantised to the fixed palette and judged at scale.

## B2 as built (2026-11-23; where it differs from the table above, this is what plays)

* **Look.** B2 has its own light: cold cyan `lamp`s where B1 has torches (the Warden's Hall keeps its fire and banners), a green-black
  gloom and a faint green grade (`cryptGloom`), hanging moss on wall faces, fallen masonry, slow drips on every puddle.
* **Lightless Vault.** Near black (gloom 0.94), the hero's light half as wide. Braziers lit by the ember stay lit. A ghost wakes when the
  hero or a lit brazier comes near it, with a `!` and a chime; anything moving in the dark carries a pale glow so it is seen coming.
* **Cistern.** The lever opens the sluice (`M.drained`), but the water falls only while the hero stands in the cistern: from the walls
  toward the grate over about 3.3 s, each tile shallow (still solid) before it is wet floor, a whirlpool over the grate.
* **Sinking Gallery.** A slab shakes 0.6 s, then drops. A fall costs one heart and wakes the hero on the last solid ground. **A dropped
  slab grows back after 5 s** (it flickers in for the last half second) so nobody is stranded on an island; a roll crosses a one-tile
  gap; leaving the room restores every slab.
* **Forgotten Spring.** Heals fully once an expedition, only when the hero is hurt (a whole hero gets a line and it waits). Its pool and
  six crystals light the cave; after the blessing the pool goes still and the cave dims.
* **Gravekeeper.** `crypt_gravekeeper.js`: shovel slam (a filling circle, r 34, 0.8/0.68/0.56 s by phase; a ring from the crater in
  phase 3), skull toss from range (3/4/5 skulls in a row across the hero, each with its landing circle, the middle one first), three
  skeletons once below half health. Every hit is a full heart. 520 HP x 0.45 in the slice. The skulls fly over the mausoleum (no
  line-of-sight rule); the mausoleum is cover from him, not from them.

## Phases (each: build -> test -> Opus review -> fix, then Claude's own review before the next)

1. Foundation: two-floor layout in `crypt.py`, floors/stairs/big-room camera/registry/new tiles/minimap/falls in
   the engine, art batch 1 (tiles, stairs, architecture).
2. B1 mechanics: blocks, braziers, pegs, blade traps, cracked wall + reliquary, map, tablet; art batch 2.
3. B2 mechanics: water + lever, darkness, crumbling floor, spring, compass, the Gravekeeper; art batch 3.
4. Whole-dungeon playthrough (scripted, real input), every room screenshotted and reviewed; fixes.
5+. Polish rounds until Sebastian stops them: feel, readability, decor, sound, set pieces, balance.

## Build status and debug paths (phase 1)

* Phase 1 is built: both floors, stairs and fade, the Warden's Hall camera, the mechanic registry (`CRYPT_MECH`, `cryptHit`).
  The corner map is the crypt's only map: M and Tab do not open the world atlas underground (it would paint both floors and
  the secrets), they show a line on the message row.
* Gates and their state after phase 1 (what plays in normal `?dbg`-less play, what needs the debug API):
  * Bell Hall pegs (key 2): PLAYABLE. `crypt_pegs.js` flips the red/blue pegs on any orb hit (sword, whip, roll, ember);
    a peg refuses to rise under the hero. Two flips reach the chest from either door. Debug: `__MS.cryptSolve('bells')` lowers
    every peg of the group for good.
  * Chapel altar (needs phase 2's braziers) and the ossuary map chest (phase 2's blocks and plates): NOT yet playable. Debug
    only (`?dbg=1`): `__MS.cryptSolve('chapel')` opens the stair down, `__MS.cryptSolve('ossuary')` raises the map chest.
    Until phase 2 the default game cannot get down to B2 without the debug call, so the Warden's Oath is out of reach in
    normal play; do not ship that state.
  * Cistern: PLAYABLE once on B2 and holding key 2 (bell hall chest, then the vault door): the vault lever drains it with
    a sword, whip or roll. If a test needs to skip the bell hall, `__MS.G.map.keys++` is the only other bypass.
* Silhouettes: hall = diamond, landing = lopsided collapsed hall (a straight dressed west wall, a rubble diagonal eating the east), spring = unmirrored natural cave (a kidney-shaped band: north-east lobe, east notch, south-east belly, off-centre pool),
  pit = square ring round a mausoleum, warden = scalloped nave with staggered alcoves. Statue variants live in `crypt_statue_b` (warden, broken, grave); the
  owl stays in `crypt_statue`.

