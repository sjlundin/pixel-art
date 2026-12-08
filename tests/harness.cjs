// tests/harness.cjs - run the real game headless in Node: no DOM, no canvas, no save-file writes.
//
//   const load = require('../harness.cjs');
//   const ms = await load();                        // window.__MS, already standing in the Ward
//   const ms = await load({ regions: ['meadow'], start: false, storage: new Map([[key, json]]) });
//
// Options
//   regions   region keys to load from demo/regions/ (default: every region json)
//   storage   Map seeding localStorage (default: existing garden, before map onboarding)
//   onboarding true starts with empty storage to test the first-map journey
//   search    location.search seen by the game (default '?dbg=1'; the debug API needs dbg)
//   classic   true plays the pre-2026-10-06 blended game (?classic=1: waves, XP gems, the clock) instead of field and arena
//   start     spawn key to start at, 'ward' by default; false leaves the game on the title screen
//   dismissTutorial  press Enter once if the first-waypoint tutorial is showing (default true)
//   seed      repeatable random sequence (default MS_TEST_SEED or 'meadow')
//
// The returned object is the game's own window.__MS (see src/game/debug.js) plus a few harness handles:
//   ms.sandbox   the vm context (globals the game sees)
//   ms.storage   the localStorage Map
//   ms.els       fake DOM nodes by id; ms.els.game.listeners.pointerdown({...}) fires a canvas event
//   ms.events    window listeners by name; ms.events.keydown({key:'ArrowDown', preventDefault(){}})
//   ms.trace     the game's TRACE object; set ms.trace.text = [] to record every menu text draw
//
// bundleSource() concatenates src/game/ in ORDER.txt order, the same way tools/build_demo.py does.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { createRandom, defaultSeed } = require('./random.cjs');
const root = path.resolve(__dirname, '..');
const SRC = path.join(root, 'src', 'game');

function order() {
  return fs.readFileSync(path.join(SRC, 'ORDER.txt'), 'utf8').split('\n')
    .map(l => l.split('#')[0].trim()).filter(Boolean);
}

function bundleSource() {
  let js = '';
  for (const name of order()) {
    let text = fs.readFileSync(path.join(SRC, name), 'utf8');
    if (!text.endsWith('\n')) text += '\n';
    js += `// >>> src/game/${name}\n` + text;
  }
  return "(() => {\n'use strict';\n" + js + '})();\n';
}

function regionKeys() {
  return fs.readdirSync(path.join(root, 'demo', 'regions')).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5));
}

async function loadGame(opts = {}) {
  if(!opts.storage&&!opts.onboarding)opts={...opts,storage:new Map([['meadow_file_1',JSON.stringify({book:{version:1}})]])};
  const seed = opts.seed === undefined ? defaultSeed : opts.seed;
  const random = createRandom(seed); let rngCalls = 0;   // counted for tests/golden: a changed count means changed behaviour
  const math = Object.assign(Object.create(Math), { random: () => { rngCalls++; return random(); } });
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'export', 'manifest.json'), 'utf8'));
  const noop = () => {};
  const ctx = new Proxy({ measureText: s => ({ width: s.length * 5 }) },
    { get: (o, k) => (k in o ? o[k] : noop), set: (o, k, v) => ((o[k] = v), true) });
  const node = () => {
    const listeners = {};
    return { listeners, width: 480, height: 270, style: {}, hidden: false, textContent: '',
      classList: { add: noop, remove: noop }, getContext: () => ctx,
      addEventListener: (name, fn) => { listeners[name] = fn; }, focus: noop,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }) };
  };
  // window listeners by event name; several fragments listen to the same event (input.js and ui_map.js both
  // take keydown), so ms.events.keydown(e) dispatches to all of them in registration order, like a browser.
  const els = {}, events = {}, listeners = {};
  const listen = (name, fn) => {
    (listeners[name] || (listeners[name] = [])).push(fn);
    events[name] = events[name] || (e => { for (const f of listeners[name]) f(e); });
  };
  const storage = opts.storage || new Map();
  const regions = Object.fromEntries((opts.regions || regionKeys()).map(k =>
    [k, JSON.parse(fs.readFileSync(path.join(root, 'demo', 'regions', k + '.json'), 'utf8'))]));
  const sandbox = {
    console, Math: math, JSON, Uint8Array, Uint16Array, Int16Array, Set, Map, Promise, Date, URLSearchParams,
    performance: { now: () => 0 },
    document: { getElementById: id => els[id] || (els[id] = node()), createElement: node, body: node(),
      documentElement: node(), addEventListener: noop, fonts: { load: () => Promise.resolve() } },
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => { storage.set(k, String(v)); },
      removeItem: k => { storage.delete(k); },
    },
    location: { search: (opts.search === undefined ? '?dbg=1' : opts.search) + (opts.classic ? '&classic=1' : ''), reload: noop },
    addEventListener: listen,
    requestAnimationFrame: noop, setTimeout: () => 0, clearTimeout: noop,
    innerWidth: 960, innerHeight: 540, devicePixelRatio: 1,
    Image: class { constructor() { this.width = 16; this.height = 16; } set src(v) { if (this.onload) this.onload(); } },
    __ASSETS: { manifest, images: Object.fromEntries(manifest.map(m => [m.name, 'test'])) },
    __REGIONS: regions,
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(bundleSource(), sandbox, { filename: 'bundle.js' });
  await new Promise(resolve => setImmediate(resolve));
  const ms = sandbox.__MS;
  if (!ms) throw new Error('window.__MS missing: the game only exposes it with ?dbg=1 in location.search');
  for (const [k, v] of Object.entries({ sandbox, storage, els, events, seed }))
    Object.defineProperty(ms, k, { value: v, enumerable: false });
  Object.defineProperty(ms, 'rngCalls', { get: () => rngCalls, enumerable: false });
  if (opts.start !== false) {
    ms.start(opts.start || 'ward');
    if (opts.dismissTutorial !== false && ms.G && ms.G.waypointTutorial) ms.press('Enter');
  }
  return ms;
}

module.exports = loadGame;
module.exports.loadGame = loadGame;
module.exports.bundleSource = bundleSource;
module.exports.order = order;
module.exports.root = root;
