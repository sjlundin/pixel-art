// ---------------------------------------------------------------- terrain
const SOLID_CH = new Set('XMhFw#B');
const GRASSY = new Set("G,'o"), PATHY = new Set('p'), COBBLE = new Set('cq'), WATERY = new Set('w~=');
const CANOPY = new Set('F'), HEDGE = new Set('h'), CLIFFY = new Set('XM#'), MOUNTAIN = new Set('#'), CROP = new Set('fd');
const FACE_H = 2;            // a raised mass shows two courses of face on its south side
const TSHEETS = ['mw_tiles', 'mw_tiles_village', 'mw_tiles_pond', 'mw_tiles_cliff', 'tiles_canopy', 'mw_tiles_farm', 'mw_tiles_stair', 'mw_tiles_desert', 'mw_water', 'mw_ground', 'zen_gravel', 'zen_path', 'ww_ground', 'ww_stream', 'ww_construction', 'crypt_tiles', 'crypt2_tiles'];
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
  if(x>58 && x<118 && y>=23 && y<42) {
    if(ch==='s') return [10,0];
    if(ch==='p') return [11,Math.floor(hash(x,y,711)*4)];
    if(ch==='q') return [9,tframe('mw_ground','paving')];
  }
  if (ch === '=' && x>=147 && x<=161 && y>=69 && y<=75) return [9,tframe('mw_ground','paving')];
  if (ch === 'F') return [9,tframe('mw_ground','forest')];
  if (GRASSY.has(ch)) return [9,tframe('mw_ground','grass'+Math.floor(hash(x,y,5)*4))];
  if (CROP.has(ch)) return [9,tframe('mw_ground','earth')];
  if ('w~'.includes(ch) && [[0,-1],[1,0],[0,1],[-1,0]].every(([dx,dy])=>WATERY.has(get(x+dx,y+dy)))) return [9,tframe('mw_ground',ch==='w'?'deep':'shallow')];
  if (CLIFFY.has(ch) && !faceDepth(get,x,y,CLIFFY) && [[0,-1],[1,0],[0,1],[-1,0]].every(([dx,dy])=>CLIFFY.has(get(x+dx,y+dy)))) return [9,tframe('mw_ground',ch==='#'?'forest':'grass0')];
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

