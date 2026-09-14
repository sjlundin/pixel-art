// Run the real combat code with a silent canvas and no save-file writes.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '..');
module.exports = async function loadCombat(sourcePath = 'demo/game.js') {
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'export/manifest.json')));
  const noop = () => {};
  const ctx = new Proxy({measureText: s => ({width: s.length * 5})}, {get: (o, k) => k in o ? o[k] : noop});
  const node = () => ({width: 480, height: 270, style: {}, classList: {add: noop, remove: noop},
    getContext: () => ctx, addEventListener: noop, focus: noop,
    getBoundingClientRect: () => ({left: 0, top: 0, width: 960, height: 540})});
  const els = {};
  const sandbox = {console, URLSearchParams, performance: {now: () => 0},
    document: {getElementById: id => els[id] ||= node(), createElement: node, body: node(),
      addEventListener: noop, fonts: {load: () => Promise.resolve()}},
    localStorage: {getItem: () => null, setItem: noop}, location: {search: '?dbg=1'},
    addEventListener: noop, requestAnimationFrame: noop, setTimeout: () => 0, clearTimeout: noop,
    innerWidth: 960, innerHeight: 540, devicePixelRatio: 1,
    Image: class {constructor() {this.width = 16; this.height = 16;} set src(v) {this.onload?.();}},
    __ASSETS: {manifest, images: Object.fromEntries(manifest.map(m => [m.name, 'test']))},
    __REGIONS: Object.fromEntries(['meadow','woods'].map(k=>[k,JSON.parse(fs.readFileSync(path.join(root,'demo/regions',k+'.json')))]))
  };
  sandbox.window = sandbox;
  let source = fs.readFileSync(path.resolve(root, sourcePath), 'utf8');
  for (const [marker, file] of [['MENU_UI', 'pixel-menu.js'], ['MAP_UI', 'pixel-map.js']])
    source = source.replace(`/* ${marker} */`, fs.readFileSync(path.join(root, 'demo', file), 'utf8'));
  source = source.replace('tick, render: dbgRender,', 'updateWeapons, updateProjectiles, shoot, tick, render: dbgRender,');
  vm.runInNewContext(source, sandbox);
  await new Promise(resolve => setImmediate(resolve));
  sandbox.__MS.start('ward');
  if(sandbox.__MS.G.waypointTutorial)sandbox.__MS.press('Enter');
  return sandbox.__MS;
};
