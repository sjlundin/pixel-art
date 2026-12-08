# Tests

Two kinds of suite, one runner, no framework.

| Command | What runs | Needs |
|---|---|---|
| `npm test` | every `tests/runtime/*.cjs`: the real game loaded headless in Node through `harness.cjs`, a few seconds in total | Node 20+ |
| `npm run test:browser` | every `tests/browser/*.cjs`: a freshly built private game in real Chrome, with screenshots and a report under `scratch/tests/<run>/` | Python, `npm install`, Chrome |
| `npm run test:all` | both | |
| `node tests/run.cjs rerolls sword` | only suites whose file name contains one of the words (`--browser` / `--all` apply too) | |
| `npm run test:tools` | build/cache/publication, concurrent runner and reproducibility regressions in temporary projects | Python, Node |
| `npm run check` | validates the bundle, tooling regressions and runtime suites | Python, Node |

A suite is a plain script: it passes when the process exits 0 and fails on any uncaught error or
non-zero exit code. Nothing is registered anywhere: drop a `.cjs` file into `runtime/` or `browser/`
and it runs. Print `PASS: <what was covered>` at the end so the summary line means something.

## Verify one change

```
npm run test:browser -- quest_dialogue       fresh build, focused suite, screenshot report
npm test -- sword --seed hunt-42             repeat the same random sequence
npm run test:all -- --seed hunt-42           runtime and browser suites with that seed
```

Every runner invocation prints its seed and a unique report path: `scratch/tests/<run>/index.html`.
The report links suite logs, screenshots and `results.json` (including the tested page's SHA-256),
plus the actual game snapshot for browser runs. Open the relevant screenshots and check appearance;
a passing assertion or a saved screenshot alone does not establish visual correctness. Use actual
keyboard/pointer interactions when verifying input. A seed repeats random choices; real-time input,
animation scheduling and system fonts can still differ between browser runs.

Browser tests build current `src/` with the existing exported assets and region JSON; they do not run
Aseprite or regenerate regions. Rebuild those inputs first when changing their sources. The game page
is shared within one test run and never overwrites `demo/index.html`. Concurrent runs have separate
builds, logs and screenshot directories. Standalone suites (`node tests/browser/book.cjs`) also build
privately through the helper; use the runner for the combined report. Always use `shotDir(name)` for
new screenshot paths instead of writing directly to a fixed `scratch/<name>` directory.

## Goldens

`tests/golden/` records what the game does today, so a restructure can prove it changed nothing
(`docs/proposals/REFACTOR_PLAN.md`). Two runtime suites compare the tree against it on every `npm test`:

| Golden | Holds | Suite |
|---|---|---|
| `sim.json` | ten seeded runs (both fields, the ring, ritual, camp, lodge and crypt arenas, a boss kill, a fall in an arena, a death in the field), a snapshot every 120 ticks: hero, kills, counts, the random-call count and digests of enemies, shots, pickups, build, world and save | `runtime/golden_sim` |
| `art.json` | per sprite: frame size, a hash of each frame's pixels, a hash of its manifest entry | `runtime/golden_assets` |
| `regions/*.json` | a copy of every composed region | `runtime/golden_assets` |

A failure names the scenario, the first tick that differs and which part differs. What to do about it:

* **Restructuring, moving or deleting code, changing a build tool:** the golden is right and the change is
  wrong. Fix the change. Never record to make a refactor pass.
* **Behaviour, art or a region was meant to change** (a fix, a balance change, a new sprite, an edited
  map): record again and say why in the commit.

```
node tests/golden/record.cjs              all three
node tests/golden/record.cjs art regions  only those
node tests/golden/record.cjs sim woods    only scenarios whose name contains a word
```

The scenarios are in `tests/golden/lib.cjs`. They use only the debug API object the harness returns and a
fixed seed (`golden`, not `--seed`), so a replacement harness can replay them against the same files. The
goldens are a net under the suites, not a substitute: they catch any change along the paths they walk,
and say nothing about paths they do not (menus, the atlas, the journal, rendering).

## Writing a runtime suite

`combat_stats` (runtime/browser) verifies explicit weapon/hero/pickup attribution, actual utility,
ownership time, region totals, expedition lifetimes and seeded combat parity with collection disabled.
The browser suite uses real pause/map/recall controls at normal/compact sizes and writes labelled
fixture snapshots to `combat-stats/performance.json`. See [collector contract](../docs/features/COMBAT_PERFORMANCE.md).

`performance_panel` (runtime/browser) covers the player-facing K panel, current/last and regional
rates, source/build/detail paging, zero denominators, modal suppression and exact return states.
Browser coverage uses actual keyboard/mouse/touch and tab switching at normal/compact sizes,
with labelled mixed-build UI fixtures and a live simulation sample. Run with `--seed performance-panel`
and inspect the report's `performance-panel/` screenshots, especially compact source/detail/build
views and field/pause/results entry. These fixtures do not establish ordinary-play balance.

`quiet_interactions` (browser) checks the local speech-bubble target with actual touch,
mouse, E and walking out of range at 1440×810 and 640×360 with reduced motion. `heart_woods`
covers Ranger Journal collection, safe-return Fern unlock, loss/retry and legacy eligibility.
Run with `--seed ranger-journal`; inspect `quiet-interactions/` and `heart-woods/` screenshots.

Stabilization suites: `controls_focus` verifies Escape settings/controls pages, keyboard selection,
saved sword aim, fullscreen, removal of the persistent shortcut cluster, pointer/touch journeys and actual
tab-switch focus loss at 1440×810 and 640×360. It uses real Chrome tabs and disables Playwright focus
emulation on both tabs for the hold/switch/release/return regression. `ui_hierarchy` covers long offers, fixed-size
upgrade wrapping and full map details. `combat_readability` labels ordinary production spawning
separately from 30/80/150 initial-enemy fixtures and writes `scenarios.json` for exact simulation
comparison. `pressure_clocks` checks current/legacy countdown gates, global/regional scaling,
paused reading, retries and ordinary pressure after the ritual. The hero-density browser suite also
checks named hurt poses on results. See [contracts and inspected evidence](../docs/features/STABILIZATION_UX.md).

Map changes: `npm run test:browser -- map world_travel` exercises the map, atlas layers, and travel
with real input. `npm test -- map_navigation world_travel` covers collision routes, destination
updates, remote preview isolation, and region transitions. Inspect the report's `map-atlas/` screenshots
for both Quests and Waypoints, plus the optional Places layer in `map-review/`.

```js
const assert = require('node:assert/strict');
const load = require('../harness.cjs');
(async () => {
  const ms = await load();                 // window.__MS, standing in the Ward, tutorial dismissed
  ms.warp(88, 60);                         // step out of the Ward: combat is paused inside it
  ms.tick(60);                             // one simulated second
  assert.equal(ms.G.state, 'play');
  console.log('PASS: ...');
})().catch(e => { console.error(e); process.exitCode = 1; });
```

General runtime and browser suites default to an existing garden fixture, with map
access and no accepted story quests. Use `load({onboarding:true})` or
`openGame(page, name, {onboarding:true})` for a truly empty save. The
`map_onboarding` suites cover the initial thought, mandatory map/lead, blocked departure,
real keyboard/pointer guide actions, persistence and fresh-slot isolation.

`load(opts)` options: `regions` (default: every `demo/regions/*.json`), `storage` (a Map seeding
localStorage), `start` (spawn key, or `false` to stay on the title), `dismissTutorial`, and `seed` (defaults
to `MS_TEST_SEED` or `meadow`; available as `ms.seed`). Each instance owns its random sequence. The result is the
game's debug API (`src/game/debug.js`) plus `ms.sandbox`, `ms.storage`, `ms.els` (fake DOM nodes:
`ms.els.game.listeners.pointerdown({...})`), `ms.events` (window listeners: `ms.events.keydown({key:'a',
preventDefault(){}})`) and `ms.trace` (set `ms.trace.text = []` to record every menu text draw with its
position, size and game state, for layout checks).

Things the game does that suites must respect: the first waypoint unlock shows a tutorial that swallows
the next key press (the harness presses Enter once when it starts you in the Ward; do the same after
`ms.start('lanternrest')` or a fresh save file); combat does not run inside the Ward; menus are lists
whose order depends on progress, so select entries by `key` through `ms.menuItems(ms.HUB.menu)`, never
by index.

## Writing a browser suite

```js
const assert = require('node:assert/strict');
const { launch, openGame, shotDir } = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 810 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'my-suite');      // http://my-suite.test/demo/index.html?dbg=1&headless=1
    await page.evaluate(() => { __MS.start('ward'); __MS.render(); });
    await page.screenshot({ path: shotDir('my-suite') + '/01.png' });
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
```

`openGame` serves the repository from a fake origin so saves and reloads work. `headless=1` stops the
game's own animation loop, so the page only moves when the suite calls `__MS.tick()`; pass
`{ query: 'dbg=1' }` when the suite holds real keys down and needs the loop running (see
`browser/world_travel.cjs`). Do not patch the page source; if a suite needs an internal, expose it in
`src/game/debug.js` under `if (DBG)`.

`browser/pip_production.cjs` verifies all 15 production Pip frames pixel-for-pixel in both
facings and white-flash rendering, animation boundaries, hero menu source crops, NPC selection,
combat, input and responsive display. Screenshots are in the report's `pip-production/` folder.

`browser/pip_refinement.cjs` exercises the isolated higher-density art preview. It uses Python
to bundle a private, unchanged game snapshot (no Aseprite or Pillow needed for this test), then
checks real crowd simulation, equal-frame sprite swaps, input, logical size and storage isolation.
The sprite PNGs are built review assets under `art/prototypes/pip-refinement/`. During a concurrent
asset rebuild, `node tests/browser/pip_refinement.cjs --use-built-game` explicitly tests against
the saved demo bundle instead. That option is not silently enabled by the suite runner.
Its specialized preview input still lives at `scratch/pip-refinement/game.html`; its screenshots use
the run's `shotDir`. Avoid rebuilding that same review input in two sessions at once.

`browser/hero_density.cjs` verifies all playable heroes at 48px source / 24px logical size,
including all frames and facings, flashes, authored timing, menu crops, town/rescue sheet
selection, combat and real keyboard movement. Screenshots: `hero-density/` in the report.

`runtime/gateway_ritual.cjs` and `browser/gateway_ritual.cjs` cover Violet's southeast
gateway quest: candle damage/recovery, 135-second survival, ring progress, Alder in town and grimoire gifting, failure/retry, saved acceptance
and completion, Duplicator reward and Woods lead. The browser suite uses keyboard
input for dialogue, hero selection, walking through the arch and journal pause.
Screenshots: `gateway-ritual/` in the report. `story` continues through Lanternrest.

`runtime/upgrade_rewards.cjs` covers each earned choice from normal, oversized, simultaneous and
magnet-collected XP, remainder/multipliers, queued Growth rewards, rerolls, dropped chests, nearby
vaults and expedition reset. `runtime/potion_slots.cjs` selects real heal offers at zero/three/four
passive kinds, checks subsequent offers and repeat healing, item counts and the reserved ritual gift.
`browser/upgrade_rewards.cjs` uses a live game loop with synthetic pickup fixtures: real pointer,
number-key and arrow/Enter selections, pointer/keyboard rerolls, no simulation between rewards,
and potion next-offer counts at 1440x810 and 640x360. Screenshots: `upgrade-rewards/` in the report.
Run `npm test -- upgrade_rewards potion_slots --seed mf01-mf02` and
`npm run test:browser -- upgrade_rewards rerolls gateway_ritual --seed mf01-mf02`.

`runtime/preparation.cjs` covers MF-03/MF-04 in 21 scenarios: shrine payment/caps, actual damage,
movement, firing intervals/area hits, XP/pickup/drop effects, revive spending and payouts;
all heroes/mastery with temporary modifiers and supplies; saved ranks; Growth/Arsenal/rerolls;
and Sand Glass on walking/direct/fast-travel starts, regional countdowns, revisits, stock exhaustion
and the separate 135-second ritual including retry. `browser/preparation.cjs` uses real pointer and
keyboard purchases and held-key departure/gate travel with deterministic simulation at 1440x810
and 640x360. Inspect its `preparation/` screenshots for prices, ranks, supplies, HP and clocks.
Run `npm test -- preparation --seed mf03-mf04` and
`npm run test:browser -- preparation world_travel gateway_ritual upgrade_rewards rerolls --seed mf03-mf04`.

`runtime/luck_drops.cjs` verifies all 24 shrine/Clover combinations with 48,000 deterministic
actual kills, exact boundaries and their adjacent doubles, monotonic per-reward probabilities,
current/legacy maximum Luck, unchanged XP/boss loot and duplicate-kill protection.
`browser/luck_drops.cjs` buys/selects Luck through real keyboard input, executes controlled-roll
kills and collects the resulting clock/bomb drops with held movement. Inspect the `luck-drops/`
normal/compact pickup and freeze/explosion screenshots. These are deterministic correctness
fixtures, not measured ordinary-play reward frequencies.
Run `npm test -- luck_drops --seed mf05` and `npm run test:browser -- luck_drops preparation --seed mf05`.

`runtime/progression_contract.cjs` verifies 24 current/legacy outcome combinations, immediate
milestones, exact acorn banking, clears/mastery, all carried Woods discoveries, temporary power,
spent supplies, physical beacon resets and the old `stages` migration/hero eligibility. It uses
real reward paths with controlled combat fixtures. `browser/progression_contract.cjs` exercises
keyboard continue/title/restart, pointer home and actual reload, with normal/compact lifetime
screens. Inspect the report's `progression-contract/` images. Storage failure and recovery are
covered by the companion `storage_reliability` suites below.
Run `npm test -- progression_contract --seed mf06` and
`npm run test:browser -- progression_contract expedition_return quest_journal quest_dialogue gateway_ritual story book upgrade_rewards --seed mf06`.

`runtime/storage_reliability.cjs` covers read/write/removal failures, latest per-file pending snapshots,
recovery and reload, all-three-slot isolation, failed legacy migration/cleanup, protected hidden saves
and failed deletion. `browser/storage_reliability.cjs` uses test-only origins and real keyboard/pointer
controls at 1440x810 and 640x360: purchase, movement, journal, pause, title/file selection, retry,
home and deletion. It checks a throwing storage getter, failed writes, automatic recovery and actual
three-file reload. Inspect the report's `storage-reliability/` screenshots, including all overlays,
unavailable files, in-memory outcomes and protected existing saves. Real player saves are untouched.
Run `npm test -- storage_reliability progression_contract --seed mf06-storage` and
`npm run test:browser -- storage_reliability progression_contract expedition_return quest_journal quest_dialogue gateway_ritual story book upgrade_rewards --seed mf06-storage`.
