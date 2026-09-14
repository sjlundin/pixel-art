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

## Writing a runtime suite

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
