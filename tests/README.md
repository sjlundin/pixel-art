# Tests

Two kinds of suite, one runner, no framework.

| Command | What runs | Needs |
|---|---|---|
| `npm test` | every `tests/runtime/*.cjs`: the real game loaded headless in Node through `harness.cjs`, a few seconds in total | Node 20+ |
| `npm run test:browser` | every `tests/browser/*.cjs`: the built `demo/index.html` in real Chrome through Playwright, screenshots under `scratch/<suite>/` | `npm install`, Chrome, `npm run build` |
| `npm run test:all` | both | |
| `node tests/run.cjs rerolls sword` | only suites whose file name contains one of the words (`--browser` / `--all` apply too) | |

A suite is a plain script: it passes when the process exits 0 and fails on any uncaught error or
non-zero exit code. Nothing is registered anywhere: drop a `.cjs` file into `runtime/` or `browser/`
and it runs. Print `PASS: <what was covered>` at the end so the summary line means something.

## Writing a runtime suite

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

`load(opts)` options: `regions` (default: every `demo/regions/*.json`), `storage` (a Map seeding
localStorage), `start` (spawn key, or `false` to stay on the title), `dismissTutorial`. The result is the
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
combat, input and responsive display. Screenshots: `scratch/pip-production/`.

`browser/pip_refinement.cjs` exercises the isolated higher-density art preview. It uses Python
to bundle a private, unchanged game snapshot (no Aseprite or Pillow needed for this test), then
checks real crowd simulation, equal-frame sprite swaps, input, logical size and storage isolation.
The sprite PNGs are built review assets under `art/prototypes/pip-refinement/`. During a concurrent
asset rebuild, `node tests/browser/pip_refinement.cjs --use-built-game` explicitly tests against
the saved demo bundle instead. That option is not silently enabled by the suite runner.
