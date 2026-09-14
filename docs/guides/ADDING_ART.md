# Adding art – step by step

Art is authored as text grids in Lua, built into `.aseprite` files by Aseprite's scripting API,
exported to PNG strips plus JSON, and bundled into the game. Read `docs/design/ART_DIRECTION.md` first;
`docs/ARCHITECTURE.md` maps the pipeline and the game's source fragments.

## 0. Tooling

* Aseprite binary: `C:/dev/aseprite/build/bin/aseprite.exe` (source build, 1.3.x). Always run with `-b` (batch).
* Python 3 (with Pillow) runs the bundler, the region scripts and the pack catalogs; Node 20+ runs the
  tests (`npm test`); `npm install` once for the Chrome suites. Every tool derives the repository root
  from its own location, so a git worktree builds itself. `$ASEPRITE` overrides the binary path.

```
ASE=C:/dev/aseprite/build/bin/aseprite.exe
$ASE -b --script tools/build.lua        # art/*.lua -> aseprite/*.aseprite + export/manifest.json
$ASE -b --script-param only=99_windmill_farm.lua --script tools/build.lua   # one art file; the manifest keeps the rest
sh tools/export.sh                      # aseprite/* -> export/<name>.png + <name>.json
$ASE -b --script-param scale=6 --script-param only=hero,slime --script-param out=C:/dev/pixel-art/scratch/p.png --script tools/preview.lua
python tools/build_demo.py              # -> demo/index.html (sheets embedded as base64); also `npm run build`
npm run check                           # bundle parses + every runtime suite
python tools/art_status.py              # after a rebuild: which aseprite/export files really changed
```

The preview script writes a contact sheet (all frames of the listed sprites, scaled). Open the PNG
and look at it. Omit `only=` for everything; `export/showcase.png` is the full sheet at 4x.

## 1. Where things live

```
art/10_hero.lua  20_enemies.lua  30_boss.lua  40_weapons.lua  50_pickups.lua  60_fx.lua  70_tiles.lua  80_ui.lua
    9*_village*.lua  94_quest.lua  95_realm.lua  97_terrain_cliff.lua  98_castle.lua  99_<pack>.lua
```

Shared drawing helpers for procedural art live in `art/world/pixel_brush.lua`; art files reach them with
`dofile(ROOT.."/art/world/pixel_brush.lua")` (`ROOT` is set by the builder).

Files load in sorted order; each returns a list of sprite definitions. Add to the matching file or
create `NN_topic.lua`. Sprite names are snake_case and become the sheet, manifest and `sheets[name]` key.

## 2. Definition format

```lua
local walk1 = [[
.....KKKKKK.....
....KPPPPPPK....
... 16 rows of exactly 16 chars ...
]]
local walk2 = replace_rows(shift(walk1, 0, 1), 1, [[   -- bob down 1px, redraw the cap top
....KKKKKKKK....
]])

return {
  { name = "crab", kind = "enemy", w = 16, h = 16,
    colors = { X = "ff9955" },                            -- optional per-sprite letter override
    anims = {
      { name = "walk", frames = { walk1, walk2 }, dur = 0.2 },              -- dur in seconds
      { name = "idle", frames = { a, b }, durs = { 0.9, 0.15 } },          -- per-frame durations
      { name = "hit",  frames = { f1, f2, f3 }, dur = 0.06, loop = false }, -- one-shot
    } },
}
```

Rules enforced by the builder (it errors naming the sprite, anim, frame and the bad row):

* every frame has exactly `h` non-blank rows, each exactly `w` characters;
* every character is `.` or a palette letter (global palette in `tools/build.lua`, or the `colors` override);
* leading and trailing whitespace on a row is stripped, blank lines are ignored.

`kind` is informational (`player, enemy, boss, projectile, pickup, fx, tileset, ui, building, npc`) and lands in
the manifest. Aseprite frame tags are created per anim; the manifest has `from` / `to` (0-based),
`dur` in ms and `loop`.

## 3. Grid helpers (globals available in art files)

| Helper | Use |
|---|---|
| `shift(g, dx, dy)` | Move pixels; fills with transparent. Bobs: `shift(g, 0, -1)`. |
| `flipx(g)` | Mirror. Coin frame 4 = `flipx(frame2)`. |
| `rot90(g)` | Rotate a square grid 90 degrees clockwise. Spinning weapons, autotile edges and corners. |
| `recolor(g, {G="B", g="b"})` | Letter swap. Gem colours, biome variants, flash frames. |
| `replace_rows(g, fromRow1Based, rowsString)` | Patch a few rows (feet, cap top). |
| `blank(w, h)` | Empty grid. |
| `paint(g, fn(x, y, ch) -> ch or nil)` | Per-pixel function, 0-based coords. |
| `disc(g, cx, cy, r, ch)` / `ring(g, cx, cy, r0, r1, ch)` | Filled circle / annulus. Use `.5` centres on even sizes. |
| `outline(g, ch)` | Adds `ch` (default `K`) on transparent pixels touching opaque ones. |
| `overlay(base, top)` | Top's non-`.` pixels over base (tile masks). |

Procedural FX recipe: paint with `disc` and `ring`, then call `outline(g)` last.

## 4. Workflow checklist

1. Draft the grid. Count columns; keep the silhouette roughly symmetric and the feet on the bottom row.
2. Build. Fix any width or row errors the builder reports.
3. Preview at 6x with `only=<name>`; compare frames side by side. Iterate on shading, eyes, bob.
4. Export (`sh tools/export.sh`) and rebuild the demo (`python tools/build_demo.py`).
5. If the sprite is used by the game, wire it (section 5), run `npm run check`, then `npm run dev`: it
   rebuilds changed art, regions and the bundle, then opens the game (add `?dbg=1` for the debug API).
   No console errors, and the sprite where you expect it.
6. Refresh `export/showcase.png`: run `preview.lua` with `scale=4` and
   `out=C:/dev/pixel-art/export/showcase.png`.
7. Update the contents list in `README.md`, and `docs/design/ART_DIRECTION.md` if you set a new convention.

## 5. Wiring into the game (`src/game/`)

The game is plain script fragments bundled in `src/game/ORDER.txt` order into one scope (see
`docs/ARCHITECTURE.md` section 3 for the whole table). Sheets are available as `sheets[<sprite name>]` with
`draw(anim, timeMs, x, y, { flip, rot, scale, alpha, white })`.

* **Enemy.** Sprite name = enemy type. Add to `ETYPES` (`data_enemies.js`):
  `crab: { hp: 8, speed: 40, dmg: 1, xp: 2, r: 6 }` with optional flags `fly`, `wobble`, `hop`,
  `charger`, `zigzag`, `still`, `hover`, `tank`, `alpha`, `boss`. Add it to the `pool(m)` of the regions where it
  should appear (`REGION_DEFS` in `regions.js`; pools in `spawning.js`). The title-screen parade list is in `renderTitle` (`title.js`).
* **Weapon.** Add to `WEAPONS` (`data_weapons.js`) with `name, desc, icon (sprite name), cd[5], dmg[5]` and optional
  `count[5]`, `locked: true` (library unlock) or `hero: 'pip'` (that hero's exclusive, mastery rank 1); a firing branch in `updateWeapons`; if it needs custom motion or hit rules, a branch
  in `updateProjectiles` (both `weapons.js`; see boomerang, lightning, bomb). Add a draw branch in `render()` (`render.js`, helpers in `render_weapons.js`) if the
  anim name isn't the sprite's first anim. If the HUD icon should not be frame 0, extend `iconFrame()`.
* **Pickup.** Push `{ kind: '<sprite name>', x, y, t: 0 }` in `killEnemy` (`combat.js`); handle the effect in the
  pickup loop inside `update()` (`update.js`). Non-gem pickups auto-attract within 22px.
* **Passive.** Add to `PASSIVES` (`data_weapons.js`; icon = a pickup sprite) and its effect in `applyChoice` (`levelup.js`).
* **A region's art.** Terrain characters map to tilesets in `groundTile()` (`terrain.js`) and props map to sprites in
  the `PROPS` table (`props.js`). A `PROPS` entry is
  `{ s: sprite, a: anim, anchor: 'base'|'tile', shadow: multiplier, solid: [w, h] }`, plus `npc` and
  `menu` if it is a keeper's building. `anchor: 'base'` stands the sprite on the bottom of its tile,
  which is what makes a tall landmark overlap upward. Keep the same mapping in
  `tools/render_region.py` so the preview and the game agree.
* **Tile / prop / region (older four-land notes, superseded by `docs/design/WORLD.md`; kept because the names survive).** Ground tiles are one-frame anims on a biome sheet (`tiles`, `tiles_desert`, `tiles_snow`
  share the 16 anim names). Props go into `PROP_DEFS` (`{ s: sheet, a: anim, solid, big }`); a region lists which
  props and decals it uses in `REGIONS[key]` (`props`, `decals`, `decoSheet`, `tree`), plus `at: [screenX, screenY]`
  (its 5x4 block in the 10x8 world grid), `tier`, `hpMul`, `limit`, `bonus`, `pool(minutesInRegion)`. Map generation
  is `buildWorld()`: every region's `layout` (screen roles `S M C F P R D .`) decides where forests, ponds, chests,
  beacons and the arena go; the first `C` screen becomes the rune-gated vault; `GATES` lists which regions touch and
  which clear opens the passage (`sealed: true` = future region placeholder). Water autotiles from `tiles_pond`,
  dirt from `path_*`. A new region needs a tileset, a tree/rock border prop, a boss and a gate entry; unsealing a
  placeholder region means giving it a `layout` and removing `future`. The title screen still uses the old infinite
  meadow (`titleTile`).
* **Boss.** Like an enemy with `boss: true, r: 13, title`; signature moves live in `bossBrain()` (`update.js`), entrances in
  `BOSS_ENTRANCES` (`spawning.js`); which bosses a region spawns is in `REGION_DEFS`.
* **Evolution.** One `EVOS[weapon]` entry (`data_weapons.js`) (`name, desc, with: passiveKey` and multipliers `dmg count cd area radius
  spin kb life slow` or flags `boom cluster pull both`); the weapon code reads them through `wEvo(k)`. A new
  **passive** is a `PASSIVES` entry (icon = pickup sprite, or `stat` = a `ui_stat` glyph) plus its effect in `applyChoice`.
* **FX.** `addFx('<sprite>', '<anim>', x, y)` (`combat.js`); one-shot anims are removed when `done()`.
* **The Ward's keepers and menus** (`hub.js`, `hub_menus.js`, drawn by `ui_menu.js`). Keepers are props with a `menu`
  field placed by the region script; menus read `STATS`, `SHOPS`, `UNLOCKS` and `HEROES` (`meta.js`); a new stat is one `STATS` entry (key = `ui_stat` anim) plus its effect
  in `newGame()` / `G.mods` (a stat may name a `sheet` other than `ui_stat` for its glyph, e.g. `ui_stat2`); a new
  one-run boost is one `SHOPS` entry plus a `boost('<key>')` in `newGame()`; a new unlock is one `UNLOCKS` entry with
  `weapon:` (weapons need `locked: true` in `WEAPONS`); heroes unlock through feats (`HEROES[k].unlock.test`) and
  earn mastery stars per region cleared and carried home (`META.heroClears`). Everything
  persists through `META` / `saveMeta()` into the save file being played (`fileKey(n)`, three files); if the shape
  changes incompatibly, migrate it in `parseMeta()` rather than renaming keys. Preview over http
  (`.claude/launch.json` -> `demo`), not `file://`.

After code changes:

```
npm run check            # bundle parses, all runtime suites pass
npm run test:browser     # when you touched rendering, menus, input or travel
```

With `?dbg=1` in the URL, `window.__MS.tick(frames)` advances a run headless (auto-picking level-ups, stopping at
the go-home / press-on choice, which `__MS.choose('home'|'on')` answers), `__MS.warp(region)` / `__MS.toStone(region)`
move the hero, and `__MS.menu(kind)` renders a hub menu, which is how to check things when the browser pane is hidden and
`requestAnimationFrame` is paused. `?headless=1` keeps the game from starting its own loop. See `docs/design/GAME_DESIGN.md`
section 8 and `docs/ARCHITECTURE.md` section 4.

The published artifact is updated by republishing `demo/index.html` from the Claude session that
owns it (same file path), or by passing the artifact URL from another session.

## 6. Gotchas

* Aseprite needs `-b`; without it the GUI opens. Script params go via `--script-param key=value`
  **before** `--script`.
* `rot90` needs a square grid. `shift` does not wrap; use `paint` to refill (see `water2`).
* Rotated non-90-degree draws (fireball, slash) use canvas rotation; leave a 1px transparent margin.
* Every letter in a frame must exist in the palette; a typo like `0` instead of `O` fails the build.
* Never edit `export/manifest.json` by hand; it is regenerated on every build.
* Shell command length is limited on Windows. Write big Lua or JS files with the Write tool, or in
  several heredocs, rather than one giant command.
* The in-app browser pane freezes `requestAnimationFrame` while hidden; a still first frame plus a
  clean console is the expected check there. Drive the game through `window.__MS` instead.
* After an art rebuild `git status` may list `.aseprite` files and sheets that did not visibly change;
  `python tools/art_status.py --revert` keeps only the real changes.
