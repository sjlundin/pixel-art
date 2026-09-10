import re

# ---------------------------------------------------------------- WORLD.md
p = 'docs/WORLD.md'
s = open(p, encoding='utf-8').read()
s = s.replace("""## 7. Still to build, in order

1. **Wire region 1 into `demo/game.js`**: load the JSON, autotile with the same rules as
   `render_region.py`, draw props y-sorted with shadows, fold the hub in as a safe ward, put the
   boss at Kingshill, hook the beacons, vault, camp and the two gates. Keep every existing system
   (extraction choice, slots, rerolls, evolutions, bestiary).
2. **Region 1 polish once it is playable**: arena width at Kingshill, corridor widths against real
   crowd sizes, more canopy variants, water with foam edges, a proper stair balustrade.""",
                """## 7. Region 1 in the game

Wired and playable. `demo/game.js` loads `demo/regions/meadow.json` (embedded into `index.html` by
`tools/build_demo.py` as `window.__REGIONS`) and autotiles it with the same rules
`tools/render_region.py` previews with, so the preview and the game agree.

**The loop, as it plays.**

```
Title -> the Outer Ward (safe, menus open, no clock)
     -> walk south through the town gate: THE RUN BEGINS, the portcullis drops behind you
     -> Willow Meadows: farm, light beacons, open the vault, find the camp
     -> walk into the Kingshill stones: King Shroomp wakes
     -> kill him: dawn breaks and the choice opens
          GO HOME  -> bank everything: acorns, the clear, mastery, hero unlocks
          PRESS ON -> the two gates open and the whole run is at stake
     -> stand in the cleared waystone and press Enter to go home at any time
```

**What each piece does now.**

* **The Ward is a place, not a screen.** Keepers stand at their doors; walk up and press Enter for
  the same menus the old hub had, drawn over a paused game. Nothing spawns inside, the quest clock
  does not run, and one-run boosts are only spent when you actually leave.
* **The gate shuts behind you** (`sealWard()`), so the Ward cannot be used as a bolt-hole. The only
  ways home are a cleared waystone or giving up from the pause screen.
* **Spawn points** are chosen at the town gate: the Ward always, the Ford Camp once you have lit it
  (kept even if that run is lost, in `META.camps`), and the Kingshill waystone once the region has
  been cleared and carried home.
* **Beacons, vault, chest, camp** are props with state, triggered by walking into them. Three
  beacons open the rune gate; the vault's roll is weighted towards new weapons.
* **The gates west and east** name what lies beyond them and say it is not built yet.
* **The camera lifts 46px while you are in the Ward** so Castle Lumen looms over the town instead
  of sitting off-screen.

**Debug harness** (`?dbg=1`, `window.__MS`): `ward()`, `start(spawnKey)`, `warp(tx, ty)`,
`toStone()`, `tick(frames)`, `render()`, `menu(kind)`, `press(key)`, `choose('home'|'on')`,
`obj(name)`, `screen`, `HUB`, `META`, `PROPS`. `tick` stops at the choice screen and at any open
menu. Note that the autopilot (`B`) is poor on this map: it was written for open fields and gets
stuck in the corridors, so drive tests with `warp` instead.

## 8. Still to build, in order

1. **Region 1 polish now that it is playable**: arena width at Kingshill against real crowd sizes,
   corridor widths, more canopy variants, water with foam edges, a stair balustrade that reads.""")
s = s.replace("""3. **Atmosphere pass** (the cheap modern-feel bundle): quantised light layer, emissive bloom from
   palette letters, per-region grading, particles, hitstop. This is where the castle at dusk earns
   its keep.
4. **Whispering Woods** and **Reedmarsh** to the same standard, then their bosses.
5. The remaining six regions, tier order, one at a time.""",
                """2. **Atmosphere pass** (the cheap modern-feel bundle): quantised light layer, emissive bloom from
   palette letters, per-region grading, particles, hitstop. This is where the castle at dusk earns
   its keep.
3. **Whispering Woods** and **Reedmarsh** to the same standard, then their bosses. A second region
   needs the world to hold two at once: `buildWorld` currently loads one region's JSON, so this is
   where region-to-region travel through a gate gets built.
4. The remaining six regions, tier order, one at a time.""")
open(p, 'w', encoding='utf-8').write(s)
print('WORLD.md updated')

# ---------------------------------------------------------------- GAME_DESIGN.md
p = 'docs/GAME_DESIGN.md'
s = open(p, encoding='utf-8').read()
s = s.replace("""**2026-09-09, third pass:** the hub moved to the foot of Castle Lumen and region 1 (Castle Lumen, the Outer Ward,
Willow Meadows) is now designed and drawn for real: `docs/WORLD.md` has the topology, the authoring pipeline and the
region spec; `tools/regions/meadow.py` is the composition; `art/97`-`99` are its tiles, castle and flora. It is not
yet wired into `demo/game.js`, which still runs the slice described below.""",
                """**2026-09-10:** region 1 is WIRED AND PLAYABLE. The hub is the Outer Ward at the foot of Castle Lumen, inside the
world rather than on its own screen; walking out of the town gate begins a run and drops the portcullis behind you.
`docs/WORLD.md` section 7 describes exactly what the game does now, and is the document to read first. The four-land
grid described in the rest of this file is GONE from the code; what remains here is the systems design (extraction
choice, slots, rerolls, evolutions, resonance, economy) which is unchanged and still accurate.""")
s = s.replace("""Title -> Village hub -> Portal (pick a start point) -> The realm -> boss dead -> CHOICE""",
              """Title -> the Outer Ward (hub, inside the world) -> out the town gate -> Willow Meadows -> boss dead -> CHOICE""")
s = s.replace("""   Death before the first clear -> Game Over, acorns carried home (deaths are expected)""",
              """   Death before the first clear -> Game Over, acorns carried home (deaths are expected)
   Walking back in is impossible: the gate shuts behind you. Give up from the pause screen instead.""")
s = s.replace("""1. Wire region 1 into the game (`docs/WORLD.md` section 7, step 1): load `demo/regions/meadow.json`, autotile with
   the rules in `tools/render_region.py`, draw props y-sorted with shadows, fold the hub in as the safe Outer Ward,
   put King Shroomp at Kingshill, hook the beacons, vault, camp and the two gates.
2. Portal: realm picture with unlocked spawn points (village gate, charted waystones, lit campfires).
3. Human playtest: Meadow -> Woods continued run with Pip; tune the 0.4/min term and region multipliers.""",
                """1. Human playtest of region 1: crowd sizes against the corridor and arena widths, whether the 7:00 clock suits a
   region this size, and whether the walk to Kingshill is the right length. The autopilot cannot do this.
2. Region 1 polish and the atmosphere pass (`docs/WORLD.md` section 8).
3. Whispering Woods, which is where two regions have to coexist in one world.""")
open(p, 'w', encoding='utf-8').write(s)
print('GAME_DESIGN.md updated')

# ---------------------------------------------------------------- README
p = 'README.md'
s = open(p, encoding='utf-8').read()
old = s[s.index('| `demo/` |'):s.index('| `.claude/launch.json`')]
new = """| `demo/` | Playable game (2.0 "The Realm"). `game.js` + `page.html` + `regions/*.json` are bundled into `index.html` by `tools/build_demo.py`. Title -> the Outer Ward at the foot of Castle Lumen (the hub, inside the world) -> out the town gate and the portcullis drops -> Willow Meadows: farm, light three beacons to open the vault, find the Ford Camp -> the Kingshill stones wake King Shroomp -> kill him and choose: go home and bank everything, or press on with the run at stake. Spawn points, weapon slots, rerolls, evolutions and element resonance as in `docs/GAME_DESIGN.md`; the region and what is wired in `docs/WORLD.md`. `?dbg=1` enables `window.__MS`. The page is fullscreen: the 480x270 game fills the viewport; `F` or the `[ ]` button toggles browser fullscreen. |
| `demo/regions/*.json` | Composed region data (terrain rows, props, gameplay objects). Written by `tools/regions/<key>.py`, never edited by hand. |
"""
s = s.replace(old, new)
open(p, 'w', encoding='utf-8').write(s)
print('README updated')

# ---------------------------------------------------------------- ADDING_ART.md
p = 'docs/ADDING_ART.md'
s = open(p, encoding='utf-8').read()
s = s.replace("""* **Tile / prop / region.**""", """* **A region's art.** Terrain characters map to tilesets in `groundTile()` and props map to sprites in
  the `PROPS` table, both in the `the realm` section of `demo/game.js`. A `PROPS` entry is
  `{ s: sprite, a: anim, anchor: 'base'|'tile', shadow: multiplier, solid: [w, h] }`, plus `npc` and
  `menu` if it is a keeper's building. `anchor: 'base'` stands the sprite on the bottom of its tile,
  which is what makes a tall landmark overlap upward. Keep the same mapping in
  `tools/render_region.py` so the preview and the game agree.
* **Tile / prop / region (older four-land notes, superseded by docs/WORLD.md).**""")
open(p, 'w', encoding='utf-8').write(s)
print('ADDING_ART.md updated')
