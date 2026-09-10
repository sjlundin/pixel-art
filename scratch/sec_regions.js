// ------------------------------------------------------------ the realm (one big world of walled-off regions)
// The world is a 10x8 grid of 30x17-tile screens. Every region is a 5x4 block of screens laid out by hand in
// `layout` (roles: S start, M waystone + boss arena, C chest (the first C is a vault sealed by a rune gate),
// F forest, P pond, R graveyard rows, D dense props, . open). Regions are walled off by two rings of trees or
// rocks; GATES punch a 3-wide passage through and block it with a bramble gate until the objective is met and the
// hero has chosen to press on. Three beacons per region open its vault. `future` regions are placeholders: fogged
// boxes on the map and a sealed gate on the world edge that says so.
const SCR_W = 30, SCR_H = 17, WORLD_COLS = 10, WORLD_ROWS = 8;
const REGIONS = {
  meadow: {
    name: 'THE MEADOW', quest: 'Wake the King at the hill waystone', bosses: ['king_shroomp'], limit: 7 * 60, seed: 11, at: [0, 4], tier: 1,
    tiles: 'tiles', tree: 'tree', decals: ['tallgrass', 'mushrooms'], decoSheet: 'tiles', props: ['bush', 'rock', 'stump', 'sign', 'fence'], water: true, hpMul: 1, bonus: [60, 25],
    layout: ['F.P.M', '.F..F', 'P..F.', 'C.S.C'],
    pool: m => { const l = ['shroomp', 'shroomp', 'slime']; if (m > 0.7) l.push('bat', 'bat'); if (m > 1.8) l.push('spiny'); if (m > 2.8) l.push('beetle', 'spiny'); if (m > 4) l.push('skeleton', 'bat'); return l; },
    minimap: { grass: '#63c74d', dirt: '#e4a672', tree: '#265c42' },
  },
  hollow: {
    name: 'HAUNTED HOLLOW', quest: 'Banish the Spook at the graveyard waystone', bosses: ['grand_spook'], limit: 8 * 60, seed: 23, at: [0, 0], tier: 2, req: 'meadow',
    tiles: 'tiles', tree: 'tree_dead', decals: ['mushrooms'], decoSheet: 'tiles', props: ['gravestone_round', 'gravestone_cross', 'grave_mound', 'dead_tree', 'rock'], propSheet: 'tiles_graveyard', water: true, hpMul: 1.7, bonus: [90, 35],
    tint: 'rgba(60,30,110,0.28)',
    layout: ['M.F.R', 'F.P..', '.R.F.', 'C.S.C'],
    pool: m => { const l = ['ghost', 'skeleton', 'bat']; if (m > 1) l.push('imp', 'ghost'); if (m > 2.2) l.push('spiny', 'skeleton'); if (m > 3.5) l.push('beetle', 'imp'); if (m > 5) l.push('skeleton', 'spiny'); return l; },
    minimap: { grass: '#3e8948', dirt: '#b86f50', tree: '#5e3a4c' },
  },
  dunes: {
    name: 'SCORCHED DUNES', quest: 'Break the Knight at the sunken waystone', bosses: ['bone_knight'], limit: 9 * 60, seed: 37, at: [5, 4], tier: 3, req: 'meadow',
    tiles: 'tiles_desert', tree: null, decals: ['bones'], decoSheet: 'tiles_desert', props: ['cactus', 'rock', 'bones'], propSheet: 'tiles_desert', water: false, hpMul: 2.4, bonus: [120, 45],
    tint: 'rgba(255,160,40,0.10)',
    layout: ['C.D.M', '.F.D.', 'D.F.C', 'S..D.'],
    pool: m => { const l = ['crab', 'crab', 'imp']; if (m > 0.6) l.push('cactus', 'beetle'); if (m > 1.8) l.push('spiny', 'crab'); if (m > 2.8) l.push('stormcloud', 'beetle'); if (m > 4) l.push('skeleton', 'stormcloud'); return l; },
    minimap: { grass: '#e4a672', dirt: '#b86f50', tree: '#8b9bb4' },
  },
  frost: {
    name: 'FROZEN CROWN', quest: 'Face all three crowns at the summit waystone', bosses: ['king_shroomp', 'grand_spook', 'bone_knight'], limit: 10 * 60, seed: 53, at: [5, 0], tier: 4, req: 'hollow',
    tiles: 'tiles_snow', tree: 'tree_snow', decals: [], decoSheet: 'tiles_snow', props: ['ice_rock', 'snow_bush', 'snowman', 'rock'], propSheet: 'tiles_snow', water: false, hpMul: 3.2, bossMul: 0.65, bonus: [160, 60],
    tint: 'rgba(120,180,255,0.12)',
    layout: ['F.M.F', 'D.F.D', 'C..F.', 'F.S.C'],
    pool: m => { const l = ['slime', 'ghost', 'stormcloud']; if (m > 0.8) l.push('beetle', 'skeleton'); if (m > 2) l.push('spiny', 'imp'); if (m > 3.2) l.push('bat', 'beetle', 'skeleton'); if (m > 5) l.push('spiny', 'stormcloud'); return l; },
    minimap: { grass: '#ffffff', dirt: '#b86f50', tree: '#265c42' },
  },
  // placeholders: shown fogged on every map, sealed gates on the world edge. Intent: tier 5 and 6 with their own
  // hero, tileset and beasts (see docs/GAME_DESIGN.md, section 9).
  sky: { name: 'SKY ISLES', future: true, at: [10, 0], tier: 5, hint: 'BEYOND THE FROZEN CROWN', quest: 'Storm-born beasts that fear frost' },
  volcano: { name: 'EMBER PEAKS', future: true, at: [10, 4], tier: 6, hint: 'BEYOND THE SCORCHED DUNES', quest: 'Ash and lava. Bring holy light' },
};
const REGION_ORDER = ['meadow', 'hollow', 'dunes', 'frost'];
const FUTURE_REGIONS = ['sky', 'volcano'];
// Gates: passages between two regions. `need` = the region whose boss must be dead this run (plus the choice to press
// on). `sealed` gates lead to future regions and never open; walking up to one says so.
const GATES = [
  { a: 'meadow', b: 'hollow', need: 'meadow' },
  { a: 'meadow', b: 'dunes', need: 'meadow' },
  { a: 'hollow', b: 'frost', need: 'hollow' },
  { a: 'dunes', b: 'frost', need: 'dunes' },
  { a: 'frost', b: 'sky', sealed: true },
  { a: 'dunes', b: 'volcano', sealed: true },
];
const BEACONS_PER_REGION = 3;
// prop catalogue: sheet + anim, solid = blocks walking, big = 32x32 drawn with its base on the tile
const PROP_DEFS = {
  tree: { s: 'tree', a: 'tree', big: true, solid: true }, tree_dead: { s: 'tree_dead', a: 'tree', big: true, solid: true }, tree_snow: { s: 'tree_snow', a: 'tree', big: true, solid: true },
  bush: { s: 'tiles', a: 'bush' }, rock: { s: 'tiles', a: 'rock', solid: true }, stump: { s: 'tiles', a: 'stump', solid: true }, sign: { s: 'tiles', a: 'sign' }, fence: { s: 'tiles', a: 'fence', solid: true },
  gravestone_round: { s: 'tiles_graveyard', a: 'gravestone_round', solid: true }, gravestone_cross: { s: 'tiles_graveyard', a: 'gravestone_cross', solid: true },
  grave_mound: { s: 'tiles_graveyard', a: 'grave_mound' }, dead_tree: { s: 'tiles_graveyard', a: 'dead_tree', solid: true },
  cactus: { s: 'tiles_desert', a: 'cactus', solid: true }, bones: { s: 'tiles_desert', a: 'bones' },
  ice_rock: { s: 'tiles_snow', a: 'ice_rock', solid: true }, snow_bush: { s: 'tiles_snow', a: 'snow_bush' }, snowman: { s: 'tiles_snow', a: 'snowman', solid: true },
  waystone: { s: 'waystone', a: 'glow', solid: true },
  gate: { s: 'gate', a: 'closed', solid: true }, rune_gate: { s: 'rune_gate', a: 'closed', solid: true },
  beacon: { s: 'beacon', a: 'unlit' }, beacon_lit: { s: 'beacon', a: 'lit' },
};
const PROP_LIST = Object.keys(PROP_DEFS), PROP_ID = {}; PROP_LIST.forEach((k, i) => PROP_ID[k] = i + 1);
const KEEP_PROPS = [PROP_ID.waystone, PROP_ID.gate, PROP_ID.rune_gate];   // corridor carving never removes these

function buildWorld() {
  const tw = WORLD_COLS * SCR_W, th = WORLD_ROWS * SCR_H, N = tw * th;
  const ground = new Uint16Array(N), gsheet = new Uint8Array(N), deco = new Int16Array(N).fill(-1), prop = new Uint8Array(N), solid = new Uint8Array(N).fill(1);
  const water = new Uint8Array(N), dirt = new Uint8Array(N), bridge = new Uint8Array(N), region = new Uint8Array(N), keep = new Uint8Array(N);
  const idx = (x, y) => y * tw + x, inb = (x, y) => x >= 0 && y >= 0 && x < tw && y < th;
  const map = { cols: WORLD_COLS, rows: WORLD_ROWS, tw, th, pw: tw * TS, ph: th * TS, ground, gsheet, deco, prop, solid, water, bridge, region, regions: {}, gates: [],
    sheets: REGION_ORDER.map(k => REGIONS[k].tiles), decoSheets: REGION_ORDER.map(k => REGIONS[k].decoSheet) };
  const setProp = (x, y, name) => { if (!inb(x, y)) return; const i = idx(x, y); if (water[i] || keep[i]) return; prop[i] = PROP_ID[name]; solid[i] = PROP_DEFS[name].solid ? 1 : 0; };
  const clearTile = (i) => { if (keep[i]) return; if (water[i]) bridge[i] = 1; else if (!KEEP_PROPS.includes(prop[i])) prop[i] = 0; if (!KEEP_PROPS.includes(prop[i])) solid[i] = 0; dirt[i] = 1; deco[i] = -1; };
  REGION_ORDER.forEach((key, ri) => {
    const S = REGIONS[key], seed = S.seed, x0 = S.at[0] * SCR_W, y0 = S.at[1] * SCR_H, cols = S.layout[0].length, rows = S.layout.length, x1 = x0 + cols * SCR_W - 1, y1 = y0 + rows * SCR_H - 1;
    const R = { key, def: S, idx: ri, x0, y0, x1, y1, cols, rows, start: null, mark: null, chests: [], beacons: [], vault: null, targets: [] };
    map.regions[key] = R;
    const ring = (x, y) => Math.min(x - x0, y - y0, x1 - x, y1 - y);
    const h = (x, y, s) => hash(x, y, seed * 131 + s);
    const treeName = S.tree || 'rock';
    const center = (sx, sy) => ({ x: x0 + sx * SCR_W + (SCR_W >> 1), y: y0 + sy * SCR_H + (SCR_H >> 1) });
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = idx(x, y); region[i] = ri + 1; solid[i] = 0; }
    // border: two solid rings of trees (or rocks) wall the region off
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const rg = ring(x, y); if (rg >= 2) continue;
      solid[idx(x, y)] = 1;
      if (S.tree) { if ((x + y + rg) % 2 === 0) prop[idx(x, y)] = PROP_ID[treeName]; } else prop[idx(x, y)] = PROP_ID.rock;
    }
    // dirt patches everywhere (paths and clearings)
    for (let y = y0 + 2; y < y1 - 1; y++) for (let x = x0 + 2; x < x1 - 1; x++) {
      const r = chunkRect(Math.floor(x / CH) + seed, Math.floor(y / CH));
      if (r && x >= r.x - seed * CH && x < r.x - seed * CH + r.w && y >= r.y && y < r.y + r.h) dirt[idx(x, y)] = 1;
    }
    // screens
    const open = [];
    for (let sy = 0; sy < rows; sy++) for (let sx = 0; sx < cols; sx++) {
      const role = S.layout[sy][sx], c = center(sx, sy), sx0 = x0 + sx * SCR_W, sy0 = y0 + sy * SCR_H;
      if (role === 'S') R.start = c;
      if (role === 'M') R.mark = c;
      if (role === '.') open.push(c);
      if (role === 'P' && S.water) {
        const rx = 6 + Math.floor(h(sx, sy, 1) * 4), ry = 3 + Math.floor(h(sx, sy, 2) * 2), cx = c.x + Math.floor(h(sx, sy, 3) * 6 - 3), cy = c.y + Math.floor(h(sx, sy, 4) * 2 - 1);
        for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
          const dx = (x - cx) / rx, dy = (y - cy) / ry;
          if (dx * dx + dy * dy <= 1 + (h(x, y, 5) - 0.5) * 0.25 && inb(x, y) && ring(x, y) >= 3) { water[idx(x, y)] = 1; solid[idx(x, y)] = 1; prop[idx(x, y)] = 0; }
        }
        if (h(sx, sy, 6) < 0.6) for (let x = cx - rx; x <= cx + rx; x++) if (inb(x, cy) && water[idx(x, cy)]) { bridge[idx(x, cy)] = 1; solid[idx(x, cy)] = 0; }
      }
      for (let y = sy0; y < sy0 + SCR_H; y++) for (let x = sx0; x < sx0 + SCR_W; x++) {
        if (!inb(x, y) || ring(x, y) < 2) continue;
        const i = idx(x, y), r = h(x, y, 7), dS = R.start ? Math.hypot(x - R.start.x, y - R.start.y) : 99, dM = R.mark ? Math.hypot(x - R.mark.x, y - R.mark.y) : 99;
        if (water[i] || dirt[i]) continue;
        if (role === 'S' && dS < 6) continue;
        if (role === 'M' && dM < 8) continue;
        if (role === 'F' && S.tree) { if ((x + y) % 2 === 0 && r < 0.42 && Math.hypot(x - c.x, y - c.y) > 3) { setProp(x, y, treeName); continue; } }
        else if (role === 'F') { if (r < 0.12) { setProp(x, y, pick2(h(x, y, 8), S.props.filter(p => PROP_DEFS[p].solid))); continue; } }
        if (role === 'R') { if (((x - sx0) % 3 === 1) && ((y - sy0) % 4 === 2) && r < 0.8) { setProp(x, y, h(x, y, 9) < 0.5 ? 'gravestone_round' : 'gravestone_cross'); continue; } if (r < 0.04) { setProp(x, y, 'grave_mound'); continue; } if (r < 0.06) { setProp(x, y, 'dead_tree'); continue; } }
        const dens = role === 'D' ? 0.09 : role === 'C' ? 0.03 : 0.028;
        if (r < dens) { setProp(x, y, pick2(h(x, y, 10), S.props)); continue; }
        if (role !== 'F' && S.tree && r < dens + 0.008) { setProp(x, y, treeName); continue; }
        if (S.decals.length && r < dens + 0.06) deco[i] = ri * 256 + sheets[S.decoSheet].anims[pick2(h(x, y, 11), S.decals)].from;
      }
      if (role === 'M') {   // arena: dirt plaza, ring of rocks with four gaps, waystone in the middle
        for (let y = c.y - 5; y <= c.y + 5; y++) for (let x = c.x - 7; x <= c.x + 7; x++) if (inb(x, y) && Math.hypot((x - c.x) / 7, (y - c.y) / 5) <= 1) { const i = idx(x, y); dirt[i] = 1; deco[i] = -1; if (!water[i] && prop[i] !== PROP_ID.waystone) { prop[i] = 0; solid[i] = 0; } }
        for (let a = 0; a < 24; a++) { const ang = a / 24 * Math.PI * 2, x = Math.round(c.x + Math.cos(ang) * 8.5), y = Math.round(c.y + Math.sin(ang) * 6.5); if (a % 6 === 0 || a % 6 === 5 || a % 6 === 1) continue; setProp(x, y, 'rock'); }
        setProp(c.x, c.y - 1, 'waystone'); keep[idx(c.x, c.y - 1)] = 1;
      }
      if (role === 'C') {
        const vault = !R.vault;
        if (vault) {   // sealed vault: a closed ring of rocks, two rune-gate tiles below, opened by the region's beacons
          const tiles = [];
          for (let dy = -3; dy <= 3; dy++) for (let dx = -4; dx <= 4; dx++) {
            const x = c.x + dx, y = c.y + dy; if (!inb(x, y)) continue;
            const i = idx(x, y), e = Math.hypot(dx / 4, dy / 3);
            if (e > 1) continue;
            water[i] = 0; bridge[i] = 0; dirt[i] = 1; deco[i] = -1; prop[i] = 0; solid[i] = 0;
            if (dx === 0 && dy >= 2) { prop[i] = PROP_ID.rune_gate; solid[i] = 1; keep[i] = 1; tiles.push(i); }
            else if (e >= 0.62) { prop[i] = PROP_ID.rock; solid[i] = 1; keep[i] = 1; }
          }
          R.vault = { tiles, open: false, x: c.x * TS + 8, y: (c.y + 3) * TS + 8 };
          R.targets.push({ x: c.x, y: c.y + 5 });
        } else {   // chest in a ring of rocks with one gap
          for (let a = 0; a < 12; a++) { if (a === 3) continue; const ang = a / 12 * Math.PI * 2; setProp(Math.round(c.x + Math.cos(ang) * 3), Math.round(c.y + Math.sin(ang) * 2.5), 'rock'); }
          for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (inb(x, y)) { const i = idx(x, y); if (!water[i]) { prop[i] = 0; solid[i] = 0; dirt[i] = 1; } }
          R.targets.push({ x: c.x, y: c.y });
        }
        R.chests.push({ x: c.x * TS + 8, y: c.y * TS + 8, tx: c.x, ty: c.y, vault });
      }
    }
    // beacons: three braziers spread over the open screens; walking up lights them, all three open the vault
    const picks = open.length >= 3 ? [open[0], open[Math.floor(open.length / 2)], open[open.length - 1]] : open;
    picks.slice(0, BEACONS_PER_REGION).forEach((c, bi) => {
      const bx = c.x + Math.floor(h(bi, 1, 20) * 7 - 3), by = c.y + Math.floor(h(bi, 2, 21) * 5 - 2);
      for (let y = by - 1; y <= by + 1; y++) for (let x = bx - 1; x <= bx + 1; x++) if (inb(x, y) && !keep[idx(x, y)]) { const i = idx(x, y); if (!water[i]) { prop[i] = 0; solid[i] = 0; } }
      if (water[idx(bx, by)]) return;
      prop[idx(bx, by)] = PROP_ID.beacon; solid[idx(bx, by)] = 0; dirt[idx(bx, by)] = 1; keep[idx(bx, by)] = 1;
      R.beacons.push({ i: idx(bx, by), x: bx * TS + 8, y: by * TS + 8, lit: false });
      R.targets.push({ x: bx, y: by });
    });
    R.targets.unshift(R.mark);
  });
  // gates: a 3-wide passage through both rings between two regions (or on the world edge for future regions)
  for (const gd of GATES) {
    const A = map.regions[gd.a], B = map.regions[gd.b], tiles = [], inner = [];
    let cx, cy;
    if (!B) { cy = (A.y0 + A.y1) >> 1; cx = A.x1; for (let x = A.x1 - 1; x <= A.x1; x++) for (let y = cy - 1; y <= cy + 1; y++) tiles.push(idx(x, y)); inner.push({ x: A.x1 - 2, y: cy }); }
    else if (A.y0 === B.y0) {
      const Lr = A.x0 < B.x0 ? A : B, Rr = Lr === A ? B : A; cy = (A.y0 + A.y1) >> 1; cx = Lr.x1;
      for (let x = Lr.x1 - 1; x <= Rr.x0 + 1; x++) for (let y = cy - 1; y <= cy + 1; y++) tiles.push(idx(x, y));
      inner.push({ x: Lr.x1 - 2, y: cy }, { x: Rr.x0 + 2, y: cy });
      if (Lr !== A) inner.reverse();
    } else {
      const T = A.y0 < B.y0 ? A : B, Bo = T === A ? B : A; cx = (A.x0 + A.x1) >> 1; cy = T.y1;
      for (let y = T.y1 - 1; y <= Bo.y0 + 1; y++) for (let x = cx - 1; x <= cx + 1; x++) tiles.push(idx(x, y));
      inner.push({ x: cx, y: T.y1 - 2 }, { x: cx, y: Bo.y0 + 2 });
      if (T !== A) inner.reverse();
    }
    for (const i of tiles) { prop[i] = PROP_ID.gate; solid[i] = 1; water[i] = 0; bridge[i] = 0; dirt[i] = 1; deco[i] = -1; keep[i] = 1; }
    for (const t of inner) { for (let y = t.y - 1; y <= t.y + 1; y++) for (let x = t.x - 1; x <= t.x + 1; x++) { const i = idx(x, y); if (keep[i]) continue; water[i] = 0; bridge[i] = 0; prop[i] = 0; solid[i] = 0; dirt[i] = 1; deco[i] = -1; } }
    const g = { a: gd.a, b: gd.b, need: gd.need, sealed: !!gd.sealed, open: false, tiles, x: (cx + 0.5) * TS, y: (cy + 0.5) * TS, tx: cx, ty: cy };
    map.gates.push(g);
    A.targets.push(inner[0]); if (B) B.targets.push(inner[1]);
  }
  // connectivity: BFS from every region's start; carve corridors (bridges over water) to anything unreachable
  function reach(a, b) {
    const seen = new Uint8Array(N), q = [idx(a.x, a.y)]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(); if (i === idx(b.x, b.y)) return true; const x = i % tw, y = (i / tw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (!inb(xx, yy)) continue; const j = idx(xx, yy); if (seen[j] || solid[j]) continue; seen[j] = 1; q.push(j); } }
    return false;
  }
  for (const key of REGION_ORDER) {
    const R = map.regions[key], ring = (x, y) => Math.min(x - R.x0, y - R.y0, R.x1 - x, R.y1 - y);
    const step = (x, y, horiz) => { for (const [ox, oy] of [[0, 0], [horiz ? 0 : 1, horiz ? 1 : 0]]) { const xx = x + ox, yy = y + oy; if (!inb(xx, yy) || ring(xx, yy) < 2) continue; clearTile(idx(xx, yy)); } };
    const carve = (t, vertFirst) => {
      let x = R.start.x, y = R.start.y;
      if (vertFirst) { while (y !== t.y) { y += Math.sign(t.y - y); step(x, y, false); } while (x !== t.x) { x += Math.sign(t.x - x); step(x, y, true); } }
      else { while (x !== t.x) { x += Math.sign(t.x - x); step(x, y, true); } while (y !== t.y) { y += Math.sign(t.y - y); step(x, y, false); } }
    };
    for (const t of R.targets) {
      if (!t || reach(R.start, t)) continue;
      carve(t, false); if (!reach(R.start, t)) carve(t, true);
    }
  }
  // ground tiles: autotiled dirt, autotiled water (tiles_pond edges, animated interior), bridges
  const isW = (x, y) => inb(x, y) && water[idx(x, y)], isD = (x, y) => inb(x, y) && (dirt[idx(x, y)] || water[idx(x, y)]);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = idx(x, y), ri = region[i] - 1, TG = sheets[map.sheets[ri < 0 ? 0 : ri]], an = n => TG.anims[n].from, r = hash(x, y, 777);
    if (water[i]) {
      const D = (xx, yy) => !isW(xx, yy);
      const name = edgeName('', 'pond', D(x, y - 1), D(x + 1, y), D(x, y + 1), D(x - 1, y), D(x + 1, y - 1), D(x + 1, y + 1), D(x - 1, y + 1), D(x - 1, y - 1));
      if (bridge[i]) { gsheet[i] = 1; ground[i] = sheets.tiles_pond.anims[isW(x - 1, y) || isW(x + 1, y) ? 'bridge_h' : 'bridge_v'].from; }
      else if (name) { gsheet[i] = 1; ground[i] = sheets.tiles_pond.anims[name].from; }
      else gsheet[i] = 2;
    } else if (dirt[i]) {
      const D = (xx, yy) => !isD(xx, yy);
      ground[i] = an(edgeName('dirt', 'path', D(x, y - 1), D(x + 1, y), D(x, y + 1), D(x - 1, y), D(x + 1, y - 1), D(x + 1, y + 1), D(x - 1, y + 1), D(x - 1, y - 1)));
    } else ground[i] = an(r < 0.14 ? 'grass3' : r < 0.4 ? 'grass2' : 'grass1');
  }
  // minimap: one pixel per tile, in each region's colours
  const mc = document.createElement('canvas'); mc.width = tw; mc.height = th; const g = mc.getContext('2d');
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = idx(x, y), pd = prop[i] ? PROP_DEFS[PROP_LIST[prop[i] - 1]] : null, col = REGIONS[REGION_ORDER[Math.max(0, region[i] - 1)]].minimap;
    g.fillStyle = water[i] ? (bridge[i] ? '#b86f50' : '#0099db') : pd && pd.solid ? (pd.big || pd.a === 'dead_tree' || pd.a === 'cactus' ? col.tree : '#8b9bb4') : dirt[i] ? col.dirt : col.grass;
    g.fillRect(x, y, 1, 1);
  }
  map.mini = mc;
  return map;
}
function openGate(g) {   // remove the bramble (or rune) gate: the passage becomes a dirt corridor
  const M = G.map; g.open = true;
  for (const i of g.tiles) { M.prop[i] = 0; M.solid[i] = 0; }
  const gc = M.mini.getContext('2d'); gc.fillStyle = '#b86f50';
  for (const i of g.tiles) gc.fillRect(i % M.tw, (i / M.tw) | 0, 1, 1);
}
function regionKeyAt(px, py) {
  const M = G.map, tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= M.tw || ty >= M.th) return null;
  const r = M.region[ty * M.tw + tx]; return r ? REGION_ORDER[r - 1] : null;
}
function pick2(r, arr) { return arr[Math.min(arr.length - 1, Math.floor(r * arr.length))]; }
function solidAt(px, py) {   // world pixels -> blocked?
  const M = G.map, tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= M.tw || ty >= M.th) return true;
  return M.solid[ty * M.tw + tx] === 1;
}
function footBlocked(x, y) { return solidAt(x - 3, y + 2) || solidAt(x + 3, y + 2) || solidAt(x - 3, y + 7) || solidAt(x + 3, y + 7); }
function freeSpot(x, y) {   // nearest non-solid position (tile ring search)
  const M = G.map; x = clamp(x, 40, M.pw - 40); y = clamp(y, 40, M.ph - 40);
  if (!solidAt(x, y)) return { x, y };
  const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (let r = 1; r < 12; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
    const xx = (tx + dx) * TS + 8, yy = (ty + dy) * TS + 8; if (!solidAt(xx, yy)) return { x: xx, y: yy };
  }
  return { x, y };
}

