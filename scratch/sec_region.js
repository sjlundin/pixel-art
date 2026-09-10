// ------------------------------------------------------------ the realm (hand-authored regions)
// A region is composed in tools/regions/<key>.py, validated there, and written to
// demo/regions/<key>.json (terrain rows, a prop list, named gameplay objects). This section loads
// one, autotiles it with the same rules tools/render_region.py previews with, and hands the run a
// walkable world. Nothing here is generated: every road, room and landmark was placed by hand.
//
// Region 1 is Castle Lumen, the Outer Ward and Willow Meadows. The Ward is inside the world, not a
// separate screen: you walk out of the town gate into the run and back through a cleared waystone.
const SCR_W = 30, SCR_H = 17;
const REGION_DEFS = {
  meadow: {
    name: 'WILLOW MEADOWS', quest: 'Wake the King at the Kingshill stones', tier: 1, hpMul: 1,
    limit: 7 * 60, bonus: [60, 25], bosses: ['king_shroomp'],
    pool: m => { const l = ['shroomp', 'shroomp', 'slime']; if (m > 0.7) l.push('bat', 'bat'); if (m > 1.8) l.push('spiny'); if (m > 2.8) l.push('beetle', 'spiny'); if (m > 4) l.push('skeleton', 'bat'); return l; },
  },
  // Regions beyond the two gates, designed in docs/WORLD.md but not built yet. Their gates name
  // them so the shape of what is coming is visible from the first run.
  woods: { name: 'WHISPERING WOODS', tier: 2, future: true, hint: 'THE HOLLOW OAK WAITS UNDER THE MUSHROOM GROVE' },
  marsh: { name: 'REEDMARSH', tier: 2, future: true, hint: 'THE MARSH HAG SINGS AT THE SUNKEN CHAPEL' },
};
const REGION_ORDER = ['meadow'];

// ---------------------------------------------------------------- terrain
const SOLID_CH = new Set('XMhFw#');
const GRASSY = new Set("G,'o"), PATHY = new Set('p'), COBBLE = new Set('cq'), WATERY = new Set('w~=');
const CANOPY = new Set('F'), HEDGE = new Set('h'), CLIFFY = new Set('XM#'), MOUNTAIN = new Set('#'), CROP = new Set('fd');
const FACE_H = 2;            // a raised mass shows two courses of face on its south side
const TSHEETS = ['tiles', 'tiles_village', 'tiles_pond', 'tiles_cliff', 'tiles_canopy', 'tiles_farm', 'tiles_stair', 'tiles_desert', 'water'];
const TS_WATER = 8;          // the animated one: its frame is looked up every draw
function tframe(name, anim) { const s = sheets[name]; return s.anim(anim).from; }

function inSet(ch, set) { return set.has(ch); }
function faceDepth(get, x, y, mine) {
  for (let d = 1; d <= FACE_H; d++) if (!mine.has(get(x, y + d))) return d;
  return 0;
}
// 20-tile autotile: a mass three deep shows a stacked face, else a cardinal mask, else an inner corner
function maskTile(sheet, get, x, y, mine, variants) {
  const d = faceDepth(get, x, y, mine);
  if (d) return tframe(sheet, d === FACE_H ? 'ft' : (d === 1 ? 'fb' : 'fm'));
  const n = !mine.has(get(x, y - 1)), e = !mine.has(get(x + 1, y)), s = !mine.has(get(x, y + 1)), w = !mine.has(get(x - 1, y));
  const m = (n ? 1 : 0) | (e ? 2 : 0) | (s ? 4 : 0) | (w ? 8 : 0);
  if (m) return tframe(sheet, 't' + m);
  const dg = [['ne', 1, -1], ['se', 1, 1], ['sw', -1, 1], ['nw', -1, -1]];
  for (const [nm, dx, dy] of dg) if (!mine.has(get(x + dx, y + dy))) return tframe(sheet, 'in_' + nm);
  if (variants) return tframe(sheet, variants[Math.floor(hash(x, y, 13) * variants.length)]);
  return tframe(sheet, 't0');
}
// the project's older 16-name convention (path_*, street_*, pond_*)
function edgeName2(prefix, get, x, y, mine) {
  const D = (xx, yy) => !mine.has(get(xx, yy));
  const n = D(x, y - 1), e = D(x + 1, y), s = D(x, y + 1), w = D(x - 1, y);
  const ne = D(x + 1, y - 1), se = D(x + 1, y + 1), sw = D(x - 1, y + 1), nw = D(x - 1, y - 1);
  if (n && w) return prefix + '_nw';
  if (n && e) return prefix + '_ne';
  if (s && w) return prefix + '_sw';
  if (s && e) return prefix + '_se';
  if (n) return prefix + '_n';
  if (e) return prefix + '_e';
  if (s) return prefix + '_s';
  if (w) return prefix + '_w';
  if (nw) return prefix + '_in_nw';
  if (ne) return prefix + '_in_ne';
  if (sw) return prefix + '_in_sw';
  if (se) return prefix + '_in_se';
  return null;
}
const U = (a, b) => { const s = new Set(a); for (const c of b) s.add(c); return s; };
const PATH_MINE = U(U(PATHY, WATERY), U(CLIFFY, U(COBBLE, new Set('Sfd'))));
const COBBLE_MINE = U(COBBLE, U(CLIFFY, new Set('S')));
const ROCK_MINE = new Set('Rp=');
// returns [sheetIndex, frame] for one tile
function groundTile(ch, get, x, y) {
  if (CLIFFY.has(ch)) return [3, maskTile('tiles_cliff', get, x, y, CLIFFY)];
  if (CANOPY.has(ch)) return [4, maskTile('tiles_canopy', get, x, y, CANOPY, ['t0', 't0b', 't0c'])];
  if (HEDGE.has(ch)) return [5, tframe('tiles_farm', 'hedge')];
  if (WATERY.has(ch)) {
    if (ch === '=') return [2, tframe('tiles_pond', WATERY.has(get(x - 1, y)) || WATERY.has(get(x + 1, y)) ? 'bridge_h' : 'bridge_v')];
    const nm = edgeName2('pond', get, x, y, WATERY);
    if (nm) return [2, tframe('tiles_pond', nm)];
    return [TS_WATER, 0];
  }
  if (PATHY.has(ch)) return [0, tframe('tiles', edgeName2('path', get, x, y, PATH_MINE) || 'dirt')];
  if (COBBLE.has(ch)) {
    if (ch === 'q') return [1, tframe('tiles_village', 'plaza')];
    const nm = edgeName2('street', get, x, y, COBBLE_MINE);
    if (nm) return [1, tframe('tiles_village', nm)];
    return [1, tframe('tiles_village', hash(x, y, 3) < 0.35 ? 'cobble2' : 'cobble1')];
  }
  if (CROP.has(ch)) {
    if (ch === 'd') return [5, tframe('tiles_farm', 'ploughed')];
    const r = hash(x / 7 | 0, y / 9 | 0, 11);
    return [5, tframe('tiles_farm', r < 0.3 ? 'young' : r < 0.65 ? 'wheat' : 'wheat2')];
  }
  if (ch === 's') return [7, tframe('tiles_desert', 'grass1')];
  if (ch === 'S') return [6, tframe('tiles_stair', (get(x - 1, y) !== 'S' || get(x + 1, y) !== 'S') ? 'rail' : 'tread')];
  if (ch === 'R') return [0, tframe('tiles', edgeName2('path', get, x, y, ROCK_MINE) || 'dirt')];
  const r = hash(x, y, 5);
  if (ch === ',') return [0, tframe('tiles', r < 0.28 ? 'grass3' : r < 0.6 ? 'grass2' : 'grass1')];
  if (ch === 'o') return [0, tframe('tiles', r < 0.16 ? 'grass3' : r < 0.55 ? 'grass2' : 'grass1')];
  return [0, tframe('tiles', r < 0.05 ? 'grass3' : r < 0.4 ? 'grass2' : 'grass1')];
}

// ---------------------------------------------------------------- props
// s / a = sprite and anim. anchor: 'base' stands the sprite on the bottom of its tile, 'tile'
// centres it. shadow = multiplier on the shared shadow sprite, 0 for anything with its own plinth.
// solid = [w, h] in tiles blocked, measured from the anchor tile.
const PROPS = {
  oak: { s: 'tree', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  oak2: { s: 'tree_oak2', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  willow: { s: 'tree_willow', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  blossom: { s: 'tree_blossom', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  pine: { s: 'tree_pine', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  bush: { s: 'tiles', a: 'bush', anchor: 'tile', shadow: 1 },
  rock: { s: 'tiles', a: 'rock', anchor: 'tile', shadow: 1, solid: [1, 1] },
  sign: { s: 'tiles', a: 'sign', anchor: 'tile', shadow: 0.8 },
  menhir: { s: 'menhir', a: 'idle', anchor: 'base', shadow: 1.2, solid: [1, 1] },
  lamp: { s: 'lamp_post', a: 'glow', anchor: 'base', shadow: 1 },
  well: { s: 'well', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1] },
  haystack: { s: 'tiles_village', a: 'hay_bale', anchor: 'tile', shadow: 1.2 },
  cart: { s: 'cart', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1] },
  fountain: { s: 'tiles_village', a: 'fountain', anchor: 'tile', shadow: 0, solid: [1, 1] },
  statue: { s: 'tiles_village', a: 'dummy', anchor: 'tile', shadow: 1, solid: [1, 1] },
  barrel: { s: 'tiles_village', a: 'barrel', anchor: 'tile', shadow: 0.8 },
  crate: { s: 'tiles_village', a: 'crate', anchor: 'tile', shadow: 0.8 },
  sack: { s: 'tiles_village', a: 'sack', anchor: 'tile', shadow: 0.8 },
  anvil: { s: 'tiles_village', a: 'anvil', anchor: 'tile', shadow: 0.8 },
  bench: { s: 'tiles_village', a: 'bench', anchor: 'tile', shadow: 0.8 },
  duck: { s: 'chicken', a: 'idle', anchor: 'tile', shadow: 0.6 },
  board: { s: 'tiles_village', a: 'notice_board', anchor: 'tile', shadow: 1, menu: 'bestiary', who: 'NOTICE BOARD', title: 'BESTIARY', line: 'Every beast the realm has met is pinned here. Hit them with everything you have and learn what they fear.' },
  waystone: { s: 'waystone', a: 'glow', anchor: 'tile', shadow: 1.2 },
  beacon: { s: 'beacon', a: 'unlit', anchor: 'tile', shadow: 1.2 },
  campfire: { s: 'beacon', a: 'lit', anchor: 'tile', shadow: 1.2 },
  vault: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  chest: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  runegate: { s: 'rune_gate', a: 'closed', anchor: 'tile', shadow: 0, solid: [1, 1] },
  gate: { s: 'gate', a: 'closed', anchor: 'tile', shadow: 0, solid: [1, 1] },
  house: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2] },
  barn: { s: 'smithy', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2] },
  windmill: { s: 'windmill', a: 'spin', anchor: 'base', shadow: 0, solid: [2, 2] },
  hero_hall: { s: 'hero_hall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_greta', who: 'GRETA', menu: 'hall', title: 'HALL OF HEROES', line: 'Pick your champion. Each hero grows on their own: clear a region with one and they learn a new trick.' },
  smithy: { s: 'smithy', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_brann', who: 'BRANN', menu: 'shop', shop: 'smithy', title: 'THE SMITHY', line: 'Tempered steel for your next run. It will not last past one, mind.' },
  tavern: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_marta', who: 'MARTA', menu: 'records', title: 'THE TAVERN', line: 'Sit down, hero. Every death is a story here, and the realm loves a story.' },
  apothecary: { s: 'apothecary', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_morrel', who: 'MORREL', menu: 'shop', shop: 'apothecary', title: 'THE APOTHECARY', line: 'Brews and tonics! One dose lasts one run. Do not drink two.' },
  library: { s: 'library', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_elwin', who: 'ELWIN', menu: 'unlocks', title: 'THE LIBRARY', line: 'Knowledge costs acorns. Everything worth knowing does.' },
  shrine: { s: 'shrine', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_sera', who: 'SERA', menu: 'shrine', title: 'SHRINE OF THE MEADOW', line: 'Offer acorns and grow stronger. The meadow deepens each blessing only for those who have charted its regions.' },
  market_stall: { s: 'market_stall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1], npc: 'npc_ollo', who: 'OLLO', menu: 'talk', title: 'THE MARKET STALL', line: 'Acorns fall from beasts, from coins, from every minute you last and from every quest you finish. Bring me stories.' },
  castle_wall: { s: 'castle_wall', a: 'plain', anchor: 'base', shadow: 0 },
  castle_tower: { s: 'castle_tower', a: 'idle', anchor: 'base', shadow: 0 },
  castle_gate: { s: 'castle_gate', a: 'sealed', anchor: 'base', shadow: 0 },
  castle_keep: { s: 'castle_keep', a: 'idle', anchor: 'base', shadow: 0 },
  castle_spire: { s: 'castle_spire', a: 'idle', anchor: 'base', shadow: 0 },
  castle_bastion: { s: 'castle_bastion', a: 'idle', anchor: 'base', shadow: 0 },
  town_gate: { s: 'town_gate', a: 'open', anchor: 'base', shadow: 0 },
  waterfall: { s: 'waterfall', a: 'flow', anchor: 'base', shadow: 0 },
};
const MINI_COL = {
  G: '#63c74d', ',': '#7bd15b', "'": '#3e8948', o: '#8ccd78', p: '#e4a672', c: '#8b9bb4',
  q: '#c0cbdc', S: '#c0cbdc', w: '#124e89', '~': '#0099db', '=': '#b86f50', X: '#5a6988',
  '#': '#3a4466', M: '#c0cbdc', h: '#265c42', f: '#fee761', d: '#743f39', R: '#8b9bb4',
  s: '#f5cba0', F: '#1a3e2e',
};

function buildWorld(key) {
  const src = (window.__REGIONS || {})[key];
  if (!src) throw new Error('region data missing: ' + key);
  const T = src.terrain, tw = src.w, th = src.h, N = tw * th;
  const get = (x, y) => (x >= 0 && y >= 0 && x < tw && y < th) ? T[y][x] : 'F';
  const gs = new Uint8Array(N), gf = new Uint16Array(N), solid = new Uint8Array(N), deco = new Int16Array(N).fill(-1);
  const M = { key, def: REGION_DEFS[key], tw, th, pw: tw * TS, ph: th * TS, gs, gf, solid, deco, get,
    props: [], objects: src.objects || {}, keepers: [], beacons: [], gates: [], name: src.name };
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = y * tw + x, ch = get(x, y);
    const [s, f] = groundTile(ch, get, x, y);
    gs[i] = s; gf[i] = f;
    if (SOLID_CH.has(ch)) solid[i] = 1;
    if (ch === "'") deco[i] = tframe('tiles', 'tallgrass');
  }
  // props: resolve art, block what should block, and pull the gameplay ones out into their own lists
  for (const [px, py, name0] of src.props) {
    let name = name0;
    if (name === 'oak' && hash(px, py, 17) < 0.45) name = 'oak2';
    const d = PROPS[name];
    if (!d) continue;
    const p = { x: px * TS + 8, y: py * TS + 8, tx: px, ty: py, name, d, t: rnd(0, 1000) };
    p.sy = d.anchor === 'base' ? py * TS + 16 : py * TS + 10;
    M.props.push(p);
    if (d.solid) for (let dy = 0; dy < d.solid[1]; dy++) for (let dx = 0; dx < d.solid[0]; dx++) {
      const xx = px - ((d.solid[0] - 1) >> 1) + dx, yy = py - (d.solid[1] - 1) + dy;
      if (xx >= 0 && yy >= 0 && xx < tw && yy < th) solid[yy * tw + xx] = 1;
    }
    if (name === 'beacon') { p.lit = false; M.beacons.push(p); }
    if (name === 'gate') { p.open = false; M.gates.push(p); }
    if (name === 'runegate') { p.open = false; M.runegate = p; }
    if (name === 'vault' || name === 'chest') p.taken = false;
    if (name === 'campfire') M.camp = p;
    if (name === 'waystone') M.stone = p;
    // a keeper stands in front of the door, two tiles below the building's anchor
    if (d.npc) {
      const k = Object.assign({}, d, { x: p.x, y: p.y + TS * 1.5, at: rnd(0, 1000), building: p });
      M.keepers.push(k);
    } else if (d.menu) {
      M.keepers.push(Object.assign({}, d, { x: p.x, y: p.y + 6, at: 0, prop: p }));
    }
  }
  M.props.sort((a, b) => a.sy - b.sy);
  // the way out of the ward: the two named gates carry what lies beyond them
  for (const gkey of ['gate_west', 'gate_east']) {
    const o = M.objects[gkey];
    if (!o) continue;
    const g = M.gates.find(g => Math.abs(g.tx - o.x) <= 1 && Math.abs(g.ty - o.y) <= 1);
    if (g) { g.to = o.to; g.label = o.name; }
  }
  // the minimap, one pixel per tile
  const mc = document.createElement('canvas'); mc.width = tw; mc.height = th;
  const g2 = mc.getContext('2d');
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    g2.fillStyle = MINI_COL[get(x, y)] || '#63c74d';
    g2.fillRect(x, y, 1, 1);
  }
  for (const p of M.props) if (p.name === 'oak' || p.name === 'oak2' || p.name === 'pine' || p.name === 'willow') {
    g2.fillStyle = '#1a3e2e'; g2.fillRect(p.tx, p.ty - 1, 1, 2);
  }
  for (const p of M.props) if (p.name === 'blossom') { g2.fillStyle = '#f6757a'; g2.fillRect(p.tx, p.ty - 1, 1, 2); }
  M.mini = mc;
  const w = M.objects.ward;
  M.ward = w ? { x0: w.x0 * TS, y0: w.y0 * TS, x1: (w.x1 + 1) * TS, y1: (w.y1 + 1) * TS } : null;
  return M;
}
const inWard = (x, y) => { const w = G.map.ward; return !!w && x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1; };
function openGate(g) {
  const M = G.map; g.open = true; g.d = Object.assign({}, g.d, { a: 'open' });
  M.solid[g.ty * M.tw + g.tx] = 0;
  const gc = M.mini.getContext('2d'); gc.fillStyle = '#b86f50'; gc.fillRect(g.tx, g.ty, 1, 1);
}
function solidAt(px, py) {
  const M = G.map, tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= M.tw || ty >= M.th) return true;
  return M.solid[ty * M.tw + tx] === 1;
}
function footBlocked(x, y) { return solidAt(x - 3, y + 2) || solidAt(x + 3, y + 2) || solidAt(x - 3, y + 7) || solidAt(x + 3, y + 7); }
function freeSpot(x, y) {
  const M = G.map; x = clamp(x, 40, M.pw - 40); y = clamp(y, 40, M.ph - 40);
  if (!solidAt(x, y)) return { x, y };
  const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (let r = 1; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
    const xx = (tx + dx) * TS + 8, yy = (ty + dy) * TS + 8;
    if (!solidAt(xx, yy)) return { x: xx, y: yy };
  }
  return { x, y };
}

