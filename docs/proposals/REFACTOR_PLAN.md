# Refactor plan: one toolchain, one game, easy to grow and ship

Written 2026-12-04, after the code critique of the same day. Status: phases 0 and 1 built 2026-12-08
(`docs/log/2026-12-08-refactor-phase-0.md`, `2026-12-08-refactor-phase-1.md`); phases 2 to 6 proposed. Phase 1
differs from the text below in three places, listed in its note: a few files on the delete list turned out to be
live and were kept, the art library split moved to phase 4, and the clock and night leftovers are a follow-up.

## 1. Goal

After this refactor:

* `npm install` then `npm run dev` works on any machine with Node. No Python, no Aseprite, no LÖVE.
* A push to `main` tests, builds and publishes the game to a public URL.
* Adding a weapon, an enemy, a boss, a keeper or a region means adding one file to one folder.
* There is one game in the tree (field and arena), not two, and no retired experiments beside it.
* The game plays exactly as it does today. This is a restructure; design and difficulty do not change.

## 2. What the tree holds today

| Area | Size | Verdict |
|---|---|---|
| `src/game` | 68 fragments, 529 KB, one shared scope, 97 untyped fields on `G` | keep the logic, restructure |
| Art sources `art/*.lua` | 45 files, 331 sprites, about 237 used by the game | keep all, split shipped from library |
| Art build | needs a custom Aseprite build that this machine does not have | replace with a Node build |
| Regions | 3 regions hand-composed in Python (`mapkit.py`, about 2,200 lines with previews and checks) | keep the method, move to TypeScript |
| Bundler and server | Python, base64-inlines everything into a 5.5 MB HTML file | replace with Vite |
| Tests | 47 runtime and 39 browser suites, plain scripts through a 150-name debug API | keep the rules they check, rewrite as unit tests, drop the rest |
| Experiments | asset-pack catalogs, 48px hero studies, review pages, the Astra archive, classic mode | delete |
| Docs | 46 session logs, 27 feature notes, a `PLAN.md` that describes September | collapse |
| `scratch/` | 1.8 GB, untracked | yours to purge; nothing depends on it |

## 3. Decisions

### Keep

* **The custom Canvas 2D engine.** At 480x270 it is fast enough, and because drawing is a thin layer the
  whole simulation runs headless in Node in seconds. I considered Phaser, Kaplay and PixiJS and reject
  them: each would mean rewriting every render and UI file and losing the headless tests, for features
  this game does not need.
* **Art as text grids in Lua.** Agents author it well and it diffs line by line. The palette, the helper
  functions and every sprite source stay as they are.
* **Regions composed by hand in code with brushes.** No map editor and nothing procedural.
* **The save format.** `parseMeta`, the storage keys and the storage safety layer move unchanged, so
  existing gardens keep loading.
* **Playwright,** for a small set of real-browser checks.
* **The good patterns already here:** the `CRYPT_MECH` and `BOSS_MOVES` registries, the navigation code,
  the comments that explain why.

### Change

| Today | After | Why |
|---|---|---|
| Fragments concatenated into one IIFE in `ORDER.txt` order | ES modules with explicit imports | load order stops being a hand-kept list; unused code is visible |
| Plain JavaScript | TypeScript | `G`, `META`, enemies and projectiles get a written shape; a typo in a field name fails the build |
| `build_demo.py` + `serve.py` | Vite | dev server with reload, production build to a static `dist/` folder |
| Plain test scripts via `window.__MS` | Vitest importing the modules directly | tests no longer need every internal exported on a debug object |
| No formatter or linter | Prettier + ESLint, line limit 120 | ends 990-character lines and the two mixed styles |
| Aseprite builds art | a Node script runs the same Lua files in an embedded Lua VM and writes PNGs | art builds anywhere, including CI |
| 331 sheets inlined as base64 | one packed atlas PNG + JSON, loaded as a file | small HTML, cacheable assets |
| Python region scripts, autotile rules duplicated in `render_region.py` | TypeScript region scripts; the preview uses the game's own terrain code | one language; the preview cannot disagree with the game |
| `Math.random()` and a variable timestep | a seeded RNG owned by the run and a fixed 1/60 step | removes the frame-rate bugs; tests become exact |
| Weapons, bosses and keepers chosen by `if (k === '...')` chains | one definition object per item in a registry | adding content stops touching five functions |
| Dialogue and quest text inside nested ternaries | text tables keyed by keeper and quest state | wording changes without touching logic |
| Manual run, nothing published | GitHub Actions: lint, typecheck, test, build, deploy | every push is playable at a URL |

### Throw away

History keeps all of it; a `pre-refactor` tag marks the last commit that has it.

* **Classic mode** (`?classic=1`, the 33 `SLICE` checks, the old boss brains, the region clocks and
  minute pools that only it reaches) and the tests that exist to cover it.
* **`archive/`**: the Astra mailbox, the macro-grid realm sketch, the village mockup.
* **Asset-pack catalogs and their builders:** `export/arcana|garden|living-landscape|lumenwild-pack|
  meadow-polished|windmill-farm|world/`, `tools/build_arcana.py`, `build_farm.py`, `build_garden.py`,
  `build_living_landscape.py`, `build_woods_review.py`, `export_meadow_polish.py`, `living_landscape.py`,
  and the catalog pages under `art/world/`.
* **The 48px hero studies:** `art/prototypes/`, `art/13_pip_refined.lua`, `art/14_hero_density.lua`,
  `tools/build_character_density.py`, `build_pip_refinement.py`, `pip_refinement_art.py`, both
  `import_*.lua`, and the old `10_hero.lua` / `11_hero_skins.lua` sheets once nothing draws them.
* **Review pages:** `demo/*-review.html`, `demo/pip-review*`, `demo/character-density.html`. One debug
  page that jumps to any tile replaces them.
* **Derived files in git:** `aseprite/`, `export/*.png|json`, `demo/regions/*.json`. They become build
  output once the Node pipelines exist (phase 4).
* **Tests of the above:** `arcana`, `pip_refinement`, `pip_production`, `hero_density`, `farm`,
  `living_landscape`, `pressure_clocks`, and the classic halves of fourteen runtime suites.
* **Docs:** `docs/log/` (46 notes), feature notes for retired work, `PLAN.md`'s September body,
  `docs/design/QUALITY_REVIEW.md` and `MUST_FIXES.md` once their open items are carried over.

### Not thrown away: unwired art

About 94 sprites are not drawn by the game (Arcana, the Lumenwild grounds and cliffs, garden characters,
spare crypt furniture). They are finished art for regions not built yet. They move to `art/library/`,
still build and preview, and are left out of the shipped atlas until something uses them.
`art/inspiration/` is your reference folder and is not touched.

## 4. Target structure

```
src/
  main.ts          boot, fixed-step loop, screen switch
  engine/          canvas, atlas and sheets, audio, input, storage, rng, text and panels
  state/           the types (Run, Meta, WorldMap, Enemy, Projectile...) and createRun()
  content/         one file per thing: weapons/, enemies/, bosses/, keepers/, quests/, regions/
  sim/             the rules: player, enemies, projectiles, pickups, spawning, nav, arena, crypt/
  render/          world, entities, crypt, hud
  ui/              menus, atlas, journal, title, outcome screens
  debug/           the debug API and the jump-anywhere page; left out of the production build
art/
  game/*.lua       sprites the game ships
  library/*.lua    finished sprites nothing uses yet
tools/             art build, atlas packer, sprite preview, region compose and preview (all TypeScript)
tests/
  unit/            Vitest, beside the rule they check
  e2e/             Playwright: boot, save and load, one screenshot per region, one arena start to finish
docs/              ARCHITECTURE.md, AGENTS.md, design/, guides/ (how to add a weapon, enemy, region, quest)
```

One rule gives the layers their meaning, and ESLint enforces it: `content` and `state` import nothing
from `sim`, `render` or `ui`; `sim` never imports `render` or `ui`; `render` and `ui` only read state.
Where the simulation needs sound, floating text or a banner it calls a small `feedback` interface that
does nothing when headless.

## 5. Phases

Each phase ends on a green build and leaves the game playable. No phase starts before the one before it
is merged. Sizes are in agent sessions and are rough.

### Phase 0: safety net (1 session)

1. Tag `pre-refactor`.
2. Record golden files from today's game with the test seed: a hash of the run state after N ticks of
   the autopilot (`G.bot`) in each region and each arena kind; the three region JSON files; the pixel
   data of every exported frame.
3. Add a GitHub Actions workflow that runs today's `npm run check`.

Done when: the goldens are committed and CI is green on `main`.

### Phase 1: delete (1 to 2 sessions)

1. Remove everything under "Throw away" except the derived files.
2. Remove classic mode: set `SLICE` true, delete every branch that becomes dead, then the constant.
   Delete the classic test cases; keep a case whenever it checks a rule field and arena still has.
3. Move unwired art to `art/library/`. Find it by recording every sheet the suites and a full autopilot
   run actually draw, since props are also named through prefixes and region JSON.

Done when: tests pass, the field-and-arena goldens are unchanged, and the tree is about half its size.

### Phase 2: modules, TypeScript, Vite (3 to 4 sessions, the one phase that needs a freeze)

1. Add Vite, TypeScript, Vitest, ESLint and Prettier. TypeScript starts lenient (`allowJs`, no
   `noImplicitAny`), so the move is mechanical.
2. Convert with a one-off script, not by hand: parse each fragment, export its top-level names, and
   generate the imports each file needs. Check it against the bundle: same goldens before and after.
3. Twenty top-level `let` variables are assigned from other fragments (`G`, `screen`, `FILE`, `touch`,
   `aimCamera`...). Imports are read-only, so these move into two objects, `app` and `input`.
4. Move files into the section 4 folders. Run Prettier over everything in one commit.
5. Replace the harness: a `createGame({ seed, regions, storage })` function for tests instead of a
   VM sandbox with a fake DOM. Port the runtime suites to Vitest, importing what they test.
6. Delete `build_demo.py`, `serve.py`, `ORDER.txt`, `harness.cjs`; point `.claude/launch.json` at Vite.

Done when: `npm run dev`, `npm test` and `npm run build` work with Node alone (art and regions are still
the committed files), goldens are unchanged, and `window.__MS` is absent from the production build.

### Phase 3: deploy (under 1 session)

1. `vite build` writes `dist/`: `index.html`, hashed JS, the sheets, the region JSON.
2. The workflow from phase 0 grows a deploy job: on push to `main`, lint, typecheck, test, build,
   publish `dist/` to GitHub Pages.
3. The title screen shows the build's commit, so a bug report names a version.

Done when: a push to `main` changes what the public URL serves within a few minutes.

### Phase 4: art and regions without Python or Aseprite (2 to 3 sessions)

1. `tools/art`: run `art/**/*.lua` in an embedded Lua VM (`wasmoon` or `fengari`; the files already run
   on LuaJIT in the LÖVE stand-in, so they are plain Lua), with a small shim for the dozen Aseprite calls
   `build.lua` makes. Output: frames, then one packed atlas PNG + JSON. Proof: every frame matches the
   phase 0 pixel goldens.
2. `tools/preview`: the scaled sprite plate, written as PNG, replacing `preview.lua`.
3. Port `mapkit.py` and the three region scripts to TypeScript. Proof: the JSON is byte-identical to the
   phase 0 goldens. `crypt_check.py` becomes a unit test.
4. Region preview renders through the game's own `terrain` and `props` modules to a PNG. Delete
   `render_region.py` and the duplicate `PROPS` table.
5. Stop committing `aseprite/`, `export/` and `demo/regions/`; `npm run dev` and CI build them.

Done when: no `.py` file and no Aseprite call remains, and a fresh clone builds everything.

### Phase 5: shape for growth (4 to 6 sessions, can run alongside feature work)

Each item is its own change with its own tests. Order by what the next feature needs.

1. **Typed state.** Write `Run`, `Meta`, `Enemy`, `Projectile`, `Pickup`; `createRun()` initialises every
   field, so the `G.x || 0` lazy fields go. Turn on `strict` folder by folder.
2. **Fixed step and seeded RNG.** The loop accumulates time and steps at 1/60; the run owns its RNG.
   This is where the three bugs from the critique are fixed (lightning double hit, separation scaled by
   frame rate, the arena cleared in the middle of the enemy loop), each with a test.
3. **Split `update()`** into named steps run in a list: `player`, `gates`, `spawns`, `weapons`,
   `projectiles`, `enemies`, `pickups`, `chests`, `feedback`. A step can end the frame's simulation, but
   the feedback step always runs, which removes the copied tail.
4. **Registries.** A weapon file exports stats plus `fire(run, level)` and, where needed, `hit` and
   `draw`. The same for enemy behaviours (`hop`, `charger`, `hover` become named behaviours), bosses,
   pickups and keepers. `updateWeapons`, `bossBrain` and the pickup chain shrink to lookups.
5. **Text tables.** Keeper lines, errand names and descriptions, banners and signs move to
   `content/text`, keyed by keeper and state. `menuItems` and `menuConfirm` read one keeper definition
   instead of branching on `role` twice.
6. **Field packs and arena data** move out of `field.js` into each region's content folder.

Done when: `docs/guides/` can honestly say "to add a weapon, add one file", and a new weapon proves it.

### Phase 6: docs (1 session)

Rewrite `ARCHITECTURE.md` and `AGENTS.md` for the new tree (they still say `master`; the branch is
`main`), write the four how-to guides, replace `PLAN.md` with a short current roadmap, update
`CLAUDE.md` and `README.md`.

## 6. Rules while this runs

* **Phase 2 needs the tree to itself.** It moves and reformats every source file. Other sessions stop
  editing `src/` until it merges, or their work is lost in conflicts.
* **Phases 1, 2 and 4 change no behaviour.** The goldens decide. A bug found on the way is written
  down and fixed in phase 5, not folded into a move.
* **A test is deleted only with the code or rule it covered,** or after its assertion is ported.
* Each phase is a short-lived branch merged when green. This is a change to the "work on the main
  branch only" rule, limited to this refactor, because a half-converted tree cannot sit on `main`.

## 7. Risks

| Risk | Mitigation |
|---|---|
| The module conversion subtly changes load order or behaviour | scripted conversion, state-hash goldens in every region and arena |
| The Node art build differs from Aseprite's output by a pixel | per-frame pixel goldens taken before anything is deleted |
| Deleting classic mode removes code field and arena still reaches | delete only branches that are dead once `SLICE` is constant; goldens and suites must stay green |
| TypeScript strictness stalls on 500 KB of dense code | start lenient, tighten per folder in phase 5 |
| Saves are tied to the page's address, so gardens made on `localhost` do not appear on the public URL | add save export and import to the file screen in phase 3 if you want to carry one over |

## 8. Questions for Sebastian

1. **Where should it be published?** The plan assumes GitHub Pages from the existing repository, which
   needs the repository to be public or on a paid plan. itch.io or Cloudflare Pages work from the same
   `dist/` folder.
2. **Do you still open sprites in Aseprite?** The plan stops producing `.aseprite` files. If you use
   them, an optional export step stays for machines that have Aseprite.
3. **Classic mode goes.** The plan deletes it in phase 1; say so if you want it kept playable.
