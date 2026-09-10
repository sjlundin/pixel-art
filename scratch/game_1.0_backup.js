(() => {
'use strict';
// Meadow Survivors 1.0 - a Vampire Survivors-style run with Zelda-style stage maps.
// Sections: assets / audio / helpers / game data / stages & map generation / meta progression /
// run state / input / level-ups / spawning / combat / update / render / village hub / main loop.
const A = window.__ASSETS;
const W = 480, H = 270;
const canvas = document.getElementById('game');
const back = document.createElement('canvas'); back.width = W; back.height = H;   // the game draws here at 1x ...
const ctx = back.getContext('2d');
const cctx = canvas.getContext('2d');   // ... and present() blits it to the visible canvas at an integer scale
const DBG = /[?&]dbg/.test(location.search);   // ?dbg=1 -> F = fast forward, B = autopilot, window.__MS

// ------------------------------------------------------------ assets
const sheets = {};
function whiten(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
class Sheet {
  constructor(m, img) {
    this.m = m; this.img = img; this.w = m.w; this.h = m.h; this.anims = {};
    for (const a of m.anims) this.anims[a.name] = a;
    this.first = m.anims[0]; this.white = whiten(img);
  }
  anim(n) { return this.anims[n] || this.first; }
  frame(n, t) { const a = this.anim(n); const len = a.to - a.from + 1; let i = Math.floor(t / a.dur); i = a.loop ? i % len : Math.min(i, len - 1); return a.from + i; }
  done(n, t) { const a = this.anim(n); return !a.loop && t >= (a.to - a.from + 1) * a.dur; }
  draw(n, t, x, y, o) { this.drawFrame(this.frame(n, t), x, y, o); }
  drawFrame(f, x, y, o = {}) {
    const img = o.white ? this.white : this.img, w = this.w, h = this.h;
    if (o.flip || o.rot || o.alpha != null || o.scale) {
      ctx.save();
      if (o.alpha != null) ctx.globalAlpha = o.alpha;
      ctx.translate(Math.round(x), Math.round(y));
      if (o.rot) ctx.rotate(o.rot);
      if (o.flip) ctx.scale(-1, 1);
      if (o.scale) ctx.scale(o.scale, o.scale);
      ctx.drawImage(img, f * w, 0, w, h, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else ctx.drawImage(img, f * w, 0, w, h, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }
}
function loadAll() {
  return Promise.all(A.manifest.map(m => new Promise(res => {
    const img = new Image(); img.onload = () => { sheets[m.name] = new Sheet(m, img); res(); }; img.src = A.images[m.name];
  })));
}

// ------------------------------------------------------------ audio (NES-style blips)
let AC = null;
function audioInit() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); }
function beep(freq, dur, type = 'square', vol = 0.06, slide = 0) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type;
  const t = AC.currentTime; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
}
const SFX = {
  pickup: () => beep(880, 0.08, 'square', 0.04, 400),
  hit: () => beep(220, 0.06, 'square', 0.05, -120),
  kill: () => beep(160, 0.15, 'triangle', 0.06, -100),
  shoot: () => beep(520, 0.05, 'square', 0.025, 200),
  hurt: () => beep(110, 0.25, 'sawtooth', 0.07, -60),
  boom: () => beep(80, 0.4, 'sawtooth', 0.08, -50),
  levelup: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'square', 0.05), i * 90)); },
  select: () => beep(660, 0.06, 'square', 0.04),
  boss: () => { [110, 98, 87, 65].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'sawtooth', 0.07), i * 250)); },
  clear: () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'square', 0.05), i * 120)); },
  night: () => { [220, 196, 174, 146, 110].forEach((f, i) => setTimeout(() => beep(f, 0.35, 'triangle', 0.07), i * 200)); },
  guard: () => beep(1400, 0.1, 'square', 0.05, -600),
  freeze: () => beep(1800, 0.3, 'triangle', 0.05, -1200),
};

// ------------------------------------------------------------ helpers
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fmtTime = s => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60), r = s % 60; return `${m}:${r < 10 ? '0' : ''}${r}`; };
function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function text(str, x, y, color = '#fff', size = 8, align = 'left', shadow = true) {
  ctx.font = `${size}px "Press Start 2P", monospace`; ctx.textAlign = align; ctx.textBaseline = 'top';
  if (shadow) { ctx.fillStyle = '#181425'; ctx.fillText(str, x + 1, y + 1); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function drawPanel(x, y, w, h, sel) { drawPanel9('ui_panel', sel ? 'selected' : 'normal', x, y, w, h); }
function drawPanel9(sheet, anim, x, y, w, h) {
  const s = sheets[sheet], sx = s.anim(anim).from * 24, b = 4, img = s.img, mid = 24 - 2 * b;
  const cols = [[0, b, x, b], [b, mid, x + b, w - 2 * b], [24 - b, b, x + w - b, b]];
  const rows = [[0, b, y, b], [b, mid, y + b, h - 2 * b], [24 - b, b, y + h - b, b]];
  for (const r of rows) for (const c of cols) ctx.drawImage(img, sx + c[0], r[0], c[1], r[1], c[2], r[2], c[3], r[3]);
}
function wrap(str, maxChars) {
  const out = [], words = str.split(' '); let line = '';
  for (const w of words) { if ((line + ' ' + w).trim().length > maxChars) { out.push(line.trim()); line = w; } else line += ' ' + w; }
  if (line.trim()) out.push(line.trim()); return out;
}
function dim(a = 0.72) { ctx.fillStyle = `rgba(24,20,37,${a})`; ctx.fillRect(0, 0, W, H); }

// ------------------------------------------------------------ title backdrop (infinite meadow, scrolls forever)
const TS = 16, CH = 8;
function chunkRect(cx, cy) {
  if (hash(cx, cy, 7) > 0.42) return null;
  const w = 3 + Math.floor(hash(cx, cy, 8) * 4), h = 3 + Math.floor(hash(cx, cy, 9) * 3);
  return { x: cx * CH + Math.floor(hash(cx, cy, 10) * (CH - w + 1)), y: cy * CH + Math.floor(hash(cx, cy, 11) * (CH - h + 1)), w, h };
}
function isDirt(tx, ty) {
  const r = chunkRect(Math.floor(tx / CH), Math.floor(ty / CH));
  return !!r && tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
}
// autotile name for a "filled" tile given which neighbours are outside the fill
function edgeName(base, prefix, n, e, s, w, ne, se, sw, nw) {
  if (n && e) return prefix + '_ne'; if (e && s) return prefix + '_se'; if (s && w) return prefix + '_sw'; if (w && n) return prefix + '_nw';
  if (n) return prefix + '_n'; if (e) return prefix + '_e'; if (s) return prefix + '_s'; if (w) return prefix + '_w';
  if (ne) return prefix + '_in_ne'; if (se) return prefix + '_in_se'; if (sw) return prefix + '_in_sw'; if (nw) return prefix + '_in_nw';
  return base;
}
const titleCache = new Map();
function titleTile(tx, ty) {
  const key = tx + ',' + ty; let t = titleCache.get(key); if (t) return t;
  if (titleCache.size > 20000) titleCache.clear();
  const T = sheets.tiles, an = n => T.anims[n].from;
  t = { ground: an('grass1'), decal: -1, prop: null };
  if (isDirt(tx, ty)) {
    const D = (x, y) => !isDirt(x, y);
    t.ground = an(edgeName('dirt', 'path', D(tx, ty - 1), D(tx + 1, ty), D(tx, ty + 1), D(tx - 1, ty), D(tx + 1, ty - 1), D(tx + 1, ty + 1), D(tx - 1, ty + 1), D(tx - 1, ty - 1)));
  } else {
    const r = hash(tx, ty, 1);
    if (r < 0.010) t.prop = 'tree'; else if (r < 0.022) t.prop = 'bush'; else if (r < 0.030) t.prop = 'rock';
    else if (r < 0.034) t.prop = 'sign'; else if (r < 0.040) t.prop = 'stump'; else if (r < 0.045) t.prop = 'fence';
    else if (r < 0.075) t.decal = an('tallgrass'); else if (r < 0.095) t.decal = an('mushrooms');
    else if (r < 0.16) t.ground = an('grass3'); else if (r < 0.40) t.ground = an('grass2');
  }
  titleCache.set(key, t); return t;
}
function drawTitleWorld(camx, camy) {
  const T = sheets.tiles, tw = T.w, props = [];
  const x0 = Math.floor(camx / TS) - 1, y0 = Math.floor(camy / TS) - 2, x1 = Math.ceil((camx + W) / TS) + 1, y1 = Math.ceil((camy + H) / TS) + 1;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = titleTile(tx, ty), px = tx * TS - camx, py = ty * TS - camy;
    ctx.drawImage(T.img, t.ground * tw, 0, 16, 16, px, py, 16, 16);
    if (t.decal >= 0) ctx.drawImage(T.img, t.decal * tw, 0, 16, 16, px, py, 16, 16);
    if (t.prop) props.push({ prop: t.prop, x: tx * TS + 8 - camx, ty, py });
  }
  for (const it of props) {
    if (it.prop === 'tree') sheets.tree.drawFrame(0, it.x, it.py - 8);
    else ctx.drawImage(T.img, T.anims[it.prop].from * 16, 0, 16, 16, it.x - 8, it.py, 16, 16);
  }
}

// ------------------------------------------------------------ game data
// Damage elements. Every weapon deals one; enemies may be `weak` to some (x1.5) and `resist` others (x0.6).
// The lands are themed so the hero who unlocks with a land is the comfortable (never the only) answer to it:
// the Hollow's undead burn (Violet's fireball), the Dunes' heat-born beasts shrug off fire but cut easily (Fern's
// steel boomerangs). Weaknesses are discovered by hitting things, and the notice board (bestiary) remembers.
const ELEMENTS = {
  steel: { name: 'STEEL', color: '#c0cbdc' }, fire: { name: 'FIRE', color: '#f77622' }, frost: { name: 'FROST', color: '#2ce8f5' },
  shock: { name: 'SHOCK', color: '#fee761' }, holy: { name: 'HOLY', color: '#ffffff' },
};
const WEAK_MUL = 1.5, RESIST_MUL = 0.6;
// Enemy archetypes. Flags: fly (ignores terrain, bobs), hop, wobble, charger, zigzag (crab), still (cactus),
// hover (storm cloud: keeps above you and drops bolts), tank (knockback resist), boss. `about` = bestiary line.
const ETYPES = {
  shroomp: { hp: 6, speed: 26, dmg: 1, xp: 1, r: 6, weak: ['fire'], about: 'A walking mushroom. Slow, dim and very numerous.' },
  slime: { hp: 5, speed: 20, dmg: 1, xp: 1, r: 6, hop: true, weak: ['frost'], about: 'Hops in bursts. Sticks to your boots.' },
  bat: { hp: 3, speed: 52, dmg: 1, xp: 2, r: 5, fly: true, wobble: true, weak: ['shock'], about: 'Fast and wobbly. Flies over anything.' },
  ghost: { hp: 9, speed: 32, dmg: 1, xp: 3, r: 6, fly: true, alpha: 0.85, weak: ['fire', 'holy'], resist: ['steel'], about: 'Drifts through trees and graves alike.' },
  skeleton: { hp: 18, speed: 30, dmg: 2, xp: 4, r: 6, weak: ['fire', 'holy'], resist: ['frost'], about: 'Old bones that refuse to stay buried.' },
  spiny: { hp: 12, speed: 95, dmg: 2, xp: 4, r: 6, charger: true, weak: ['frost'], about: 'Winds up, then rolls at you. Step off the red line.' },
  crab: { hp: 10, speed: 44, dmg: 1, xp: 2, r: 6, zigzag: true, weak: ['steel'], resist: ['fire'], about: 'Sidesteps as it comes. Born in the heat.' },
  cactus: { hp: 16, speed: 0, dmg: 2, xp: 3, r: 6, still: true, weak: ['steel'], resist: ['fire'], about: 'Never moves. Do not walk into it.' },
  stormcloud: { hp: 8, speed: 46, dmg: 1, xp: 3, r: 6, fly: true, hover: true, weak: ['frost'], resist: ['shock'], about: 'Hangs above you and drops a bolt where you stood.' },
  beetle: { hp: 32, speed: 22, dmg: 2, xp: 5, r: 7, tank: true, weak: ['shock'], resist: ['fire'], about: 'Thick shell. Hard to shove, hard to kill.' },
  imp: { hp: 9, speed: 34, dmg: 1, xp: 3, r: 5, hop: true, hopMul: 2.6, weak: ['frost'], resist: ['fire'], about: 'A leaping heat spirit with a nasty grin.' },
  king_shroomp: { hp: 600, speed: 20, dmg: 3, xp: 80, r: 13, boss: true, title: 'KING SHROOMP', weak: ['fire'], about: 'Bursts spores of shroomps. Faster when hurt.' },
  grand_spook: { hp: 440, speed: 34, dmg: 2, xp: 80, r: 12, boss: true, fly: true, alpha: 0.85, title: 'GRAND SPOOK', weak: ['fire', 'holy'], resist: ['steel'], about: 'Blinks to your side and calls its ghosts.' },
  bone_knight: { hp: 680, speed: 26, dmg: 3, xp: 90, r: 13, boss: true, tank: true, title: 'BONE KNIGHT', weak: ['shock'], resist: ['fire'], about: 'Winds up, then charges. Raises skeletons.' },
};
const ENEMY_ORDER = Object.keys(ETYPES);
function elemMul(type, elem) { const d = ETYPES[type]; return d.weak && d.weak.includes(elem) ? WEAK_MUL : d.resist && d.resist.includes(elem) ? RESIST_MUL : 1; }
const L = (a, b, c, d, e) => [a, b, c, d, e];
// Weapons. `locked` ones join the pool once bought at the library; `hero` ones are that hero's exclusive
// and join the pool at mastery rank 1 (a stage cleared with that hero). `elem` defaults to steel.
const WEAPONS = {
  slash: { name: 'Star Sword', desc: 'Swing at what is in front of you', icon: 'slash', cd: L(750, 680, 610, 540, 440), dmg: L(4, 5, 6, 8, 10) },
  fireball: { name: 'Fireball', desc: 'Shoots the nearest enemy', icon: 'fireball', cd: L(1300, 1150, 1000, 900, 700), dmg: L(4, 5, 6, 8, 10), count: L(1, 1, 2, 2, 3), elem: 'fire' },
  boomerang: { name: 'Boomerang', desc: 'Flies out and comes back', icon: 'boomerang', cd: L(1900, 1700, 1500, 1300, 1000), dmg: L(3, 4, 5, 6, 8), count: L(1, 1, 2, 2, 3) },
  star: { name: 'Super Star', desc: 'Stars orbit around you', icon: 'star', cd: L(0, 0, 0, 0, 0), dmg: L(2, 2, 3, 3, 4), count: L(1, 2, 3, 4, 5), elem: 'holy' },
  lightning: { name: 'Thunder', desc: 'Strikes random enemies', icon: 'lightning', cd: L(2300, 2100, 1900, 1600, 1200), dmg: L(8, 10, 12, 15, 20), count: L(1, 1, 2, 2, 3), locked: true, elem: 'shock' },
  axe: { name: 'Battle Axe', desc: 'Thrown high, hits hard', icon: 'axe', cd: L(1700, 1500, 1350, 1200, 950), dmg: L(6, 7, 9, 11, 14), count: L(1, 2, 2, 3, 4), locked: true },
  bomb: { name: 'Bob-Bomb', desc: 'Drops a bomb. Stand back!', icon: 'bomb', cd: L(2800, 2500, 2200, 2000, 1600), dmg: L(10, 12, 15, 18, 25), locked: true, elem: 'fire' },
  orb: { name: 'Magic Orb', desc: 'Homing orbs of light', icon: 'orb', cd: L(1200, 1050, 950, 800, 600), dmg: L(2, 3, 3, 4, 5), count: L(1, 1, 2, 2, 3), locked: true, elem: 'holy' },
  holy_book: { name: 'Holy Book', desc: 'Wide orbit that shoves crowds back', icon: 'holy_book', cd: L(0, 0, 0, 0, 0), dmg: L(3, 4, 5, 6, 8), count: L(1, 1, 2, 2, 3), locked: true, elem: 'holy' },
  hammer: { name: 'Sky Hammer', desc: 'Flies straight, hits like a wall', icon: 'hammer', cd: L(1800, 1600, 1400, 1200, 950), dmg: L(8, 10, 12, 15, 20), count: L(1, 1, 2, 2, 3), hero: 'pip' },
  whip: { name: 'Vine Whip', desc: 'A long lash out to the side', icon: 'whip', cd: L(900, 800, 720, 640, 520), dmg: L(5, 6, 8, 10, 13), hero: 'fern' },
  ice_shard: { name: 'Ice Shard', desc: 'Pierces and slows what it hits', icon: 'ice_shard', cd: L(1100, 1000, 900, 800, 650), dmg: L(3, 4, 5, 6, 8), count: L(1, 2, 2, 3, 4), hero: 'violet', elem: 'frost' },
};
const PASSIVES = {
  heart: { name: 'Heart Container', desc: '+1 heart and heal one', icon: 'heart' },
  potion: { name: 'Red Potion', desc: 'Restore all hearts', icon: 'potion', once: true },
  magnet: { name: 'Big Magnet', desc: 'Gems come from farther', icon: 'magnet' },
  coin: { name: 'Lucky Coin', desc: '+20% experience', icon: 'coin' },
};
const MAX_WEAPONS = 5, MAX_PASSIVE_LV = 3;

// ------------------------------------------------------------ stages (Zelda-style bounded overworlds)
// Each stage is a grid of 30x17-tile screens laid out by hand in `layout`. Screen roles:
//   S start   M waystone + boss arena   C chest   F forest   P pond   R graveyard rows   D dense props   . open
// The quest: reach the waystone before the clock runs out; walking up to it wakes the boss. Time out = nightfall.
const SCR_W = 30, SCR_H = 17;
const STAGES = {
  meadow: {
    name: 'THE MEADOW', quest: 'Wake the King at the hill waystone', bosses: ['king_shroomp'], limit: 7 * 60, seed: 11,
    tiles: 'tiles', tree: 'tree', decals: ['tallgrass', 'mushrooms'], decoSheet: 'tiles', props: ['bush', 'rock', 'stump', 'sign', 'fence'], water: true, hpMul: 1, bonus: [60, 25],
    layout: ['F.P.M', '.F..F', 'P..F.', 'C.S.C'],
    pool: m => { const l = ['shroomp', 'shroomp', 'slime']; if (m > 0.7) l.push('bat', 'bat'); if (m > 1.8) l.push('spiny'); if (m > 2.8) l.push('beetle', 'spiny'); if (m > 4) l.push('skeleton', 'bat'); return l; },
    minimap: { grass: '#63c74d', dirt: '#e4a672', tree: '#265c42' },
  },
  hollow: {
    name: 'HAUNTED HOLLOW', quest: 'Banish the Spook at the graveyard waystone', bosses: ['grand_spook'], limit: 8 * 60, seed: 23, req: 'meadow',
    tiles: 'tiles', tree: 'tree_dead', decals: ['mushrooms'], decoSheet: 'tiles', props: ['gravestone_round', 'gravestone_cross', 'grave_mound', 'dead_tree', 'rock'], propSheet: 'tiles_graveyard', water: true, hpMul: 1.7, bonus: [90, 35],
    tint: 'rgba(60,30,110,0.28)',
    layout: ['M.F.R', 'F.P..', '.R.F.', 'C.S.C'],
    pool: m => { const l = ['ghost', 'skeleton', 'bat']; if (m > 1) l.push('imp', 'ghost'); if (m > 2.2) l.push('spiny', 'skeleton'); if (m > 3.5) l.push('beetle', 'imp'); if (m > 5) l.push('skeleton', 'spiny'); return l; },
    minimap: { grass: '#3e8948', dirt: '#b86f50', tree: '#5e3a4c' },
  },
  dunes: {
    name: 'SCORCHED DUNES', quest: 'Break the Knight at the sunken waystone', bosses: ['bone_knight'], limit: 9 * 60, seed: 37, req: 'hollow',
    tiles: 'tiles_desert', tree: null, decals: ['bones'], decoSheet: 'tiles_desert', props: ['cactus', 'rock', 'bones'], propSheet: 'tiles_desert', water: false, hpMul: 2.4, bonus: [120, 45],
    tint: 'rgba(255,160,40,0.10)',
    layout: ['C.D.M', '.F.D.', 'D.F.C', 'S..D.'],
    pool: m => { const l = ['crab', 'crab', 'imp']; if (m > 0.6) l.push('cactus', 'beetle'); if (m > 1.8) l.push('spiny', 'crab'); if (m > 2.8) l.push('stormcloud', 'beetle'); if (m > 4) l.push('skeleton', 'stormcloud'); return l; },
    minimap: { grass: '#e4a672', dirt: '#b86f50', tree: '#8b9bb4' },
  },
  frost: {
    name: 'FROZEN CROWN', quest: 'Face all three crowns at the summit waystone', bosses: ['king_shroomp', 'grand_spook', 'bone_knight'], limit: 10 * 60, seed: 53, req: 'dunes',
    tiles: 'tiles_snow', tree: 'tree_snow', decals: [], decoSheet: 'tiles_snow', props: ['ice_rock', 'snow_bush', 'snowman', 'rock'], propSheet: 'tiles_snow', water: false, hpMul: 3.2, bossMul: 0.65, bonus: [160, 60],
    tint: 'rgba(120,180,255,0.12)',
    layout: ['F.M.F', 'D.F.D', 'C..F.', 'F.S.C'],
    pool: m => { const l = ['slime', 'ghost', 'stormcloud']; if (m > 0.8) l.push('beetle', 'skeleton'); if (m > 2) l.push('spiny', 'imp'); if (m > 3.2) l.push('bat', 'beetle', 'skeleton'); if (m > 5) l.push('spiny', 'stormcloud'); return l; },
    minimap: { grass: '#ffffff', dirt: '#b86f50', tree: '#265c42' },
  },
};
const STAGE_ORDER = ['meadow', 'hollow', 'dunes', 'frost'];
// prop catalogue: sheet + anim, solid = blocks walking, big = 32x32 drawn with its base on the tile
const PROP_DEFS = {
  tree: { s: 'tree', a: 'tree', big: true, solid: true }, tree_dead: { s: 'tree_dead', a: 'tree', big: true, solid: true }, tree_snow: { s: 'tree_snow', a: 'tree', big: true, solid: true },
  bush: { s: 'tiles', a: 'bush' }, rock: { s: 'tiles', a: 'rock', solid: true }, stump: { s: 'tiles', a: 'stump', solid: true }, sign: { s: 'tiles', a: 'sign' }, fence: { s: 'tiles', a: 'fence', solid: true },
  gravestone_round: { s: 'tiles_graveyard', a: 'gravestone_round', solid: true }, gravestone_cross: { s: 'tiles_graveyard', a: 'gravestone_cross', solid: true },
  grave_mound: { s: 'tiles_graveyard', a: 'grave_mound' }, dead_tree: { s: 'tiles_graveyard', a: 'dead_tree', solid: true },
  cactus: { s: 'tiles_desert', a: 'cactus', solid: true }, bones: { s: 'tiles_desert', a: 'bones' },
  ice_rock: { s: 'tiles_snow', a: 'ice_rock', solid: true }, snow_bush: { s: 'tiles_snow', a: 'snow_bush' }, snowman: { s: 'tiles_snow', a: 'snowman', solid: true },
  waystone: { s: 'waystone', a: 'glow', solid: true },
};
const PROP_LIST = Object.keys(PROP_DEFS), PROP_ID = {}; PROP_LIST.forEach((k, i) => PROP_ID[k] = i + 1);

function buildMap(key) {
  const S = STAGES[key], rows = S.layout.length, cols = S.layout[0].length, tw = cols * SCR_W, th = rows * SCR_H, N = tw * th, seed = S.seed;
  const ground = new Uint16Array(N), gsheet = new Uint8Array(N), deco = new Int16Array(N).fill(-1), prop = new Uint8Array(N), solid = new Uint8Array(N), water = new Uint8Array(N), dirt = new Uint8Array(N), bridge = new Uint8Array(N);
  const TG = sheets[S.tiles], an = n => TG.anims[n].from;
  const idx = (x, y) => y * tw + x, inb = (x, y) => x >= 0 && y >= 0 && x < tw && y < th;
  const h = (x, y, s) => hash(x, y, seed * 131 + s);
  const map = { key, stage: S, cols, rows, tw, th, pw: tw * TS, ph: th * TS, ground, gsheet, deco, prop, solid, chests: [], mark: null, start: null };
  const setProp = (x, y, name) => { if (!inb(x, y)) return; const i = idx(x, y); if (water[i]) return; prop[i] = PROP_ID[name]; if (PROP_DEFS[name].solid) solid[i] = 1; };
  const treeName = S.tree || 'rock';
  const center = (sx, sy) => ({ x: sx * SCR_W + (SCR_W >> 1), y: sy * SCR_H + (SCR_H >> 1) });
  // border: two solid rings of trees (or rocks) so the world has edges
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const ring = Math.min(x, y, tw - 1 - x, th - 1 - y);
    if (ring >= 2) continue;
    solid[idx(x, y)] = 1;
    if (S.tree) { if ((x + y + ring) % 2 === 0) prop[idx(x, y)] = PROP_ID[treeName]; } else prop[idx(x, y)] = PROP_ID.rock;
  }
  // dirt patches everywhere (paths and clearings)
  for (let y = 2; y < th - 2; y++) for (let x = 2; x < tw - 2; x++) {
    const r = chunkRect(Math.floor(x / CH) + seed, Math.floor(y / CH));
    if (r && x >= r.x - seed * CH && x < r.x - seed * CH + r.w && y >= r.y && y < r.y + r.h) dirt[idx(x, y)] = 1;
  }
  // screens
  for (let sy = 0; sy < rows; sy++) for (let sx = 0; sx < cols; sx++) {
    const role = S.layout[sy][sx], c = center(sx, sy), x0 = sx * SCR_W, y0 = sy * SCR_H;
    if (role === 'S') map.start = c;
    if (role === 'M') map.mark = c;
    if (role === 'P' && S.water) {
      const rx = 6 + Math.floor(h(sx, sy, 1) * 4), ry = 3 + Math.floor(h(sx, sy, 2) * 2), cx = c.x + Math.floor(h(sx, sy, 3) * 6 - 3), cy = c.y + Math.floor(h(sx, sy, 4) * 2 - 1);
      for (let y = cy - ry; y <= cy + ry; y++) for (let x = cx - rx; x <= cx + rx; x++) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1 + (h(x, y, 5) - 0.5) * 0.25 && inb(x, y) && Math.min(x, y, tw - 1 - x, th - 1 - y) >= 3) { water[idx(x, y)] = 1; solid[idx(x, y)] = 1; prop[idx(x, y)] = 0; }
      }
      if (h(sx, sy, 6) < 0.6) for (let x = cx - rx; x <= cx + rx; x++) if (inb(x, cy) && water[idx(x, cy)]) { bridge[idx(x, cy)] = 1; solid[idx(x, cy)] = 0; }
    }
    for (let y = y0; y < y0 + SCR_H; y++) for (let x = x0; x < x0 + SCR_W; x++) {
      if (!inb(x, y) || Math.min(x, y, tw - 1 - x, th - 1 - y) < 2) continue;
      const i = idx(x, y), r = h(x, y, 7), dS = map.start ? Math.hypot(x - map.start.x, y - map.start.y) : 99, dM = map.mark ? Math.hypot(x - map.mark.x, y - map.mark.y) : 99;
      if (water[i] || dirt[i]) continue;
      if (role === 'S' && dS < 6) continue;
      if (role === 'M' && dM < 8) continue;
      if (role === 'F' && S.tree) { if ((x + y) % 2 === 0 && r < 0.42 && Math.hypot(x - c.x, y - c.y) > 3) { setProp(x, y, treeName); continue; } }
      else if (role === 'F') { if (r < 0.12) { setProp(x, y, pick2(h(x, y, 8), S.props.filter(p => PROP_DEFS[p].solid))); continue; } }
      if (role === 'R') { if (((x - x0) % 3 === 1) && ((y - y0) % 4 === 2) && r < 0.8) { setProp(x, y, h(x, y, 9) < 0.5 ? 'gravestone_round' : 'gravestone_cross'); continue; } if (r < 0.04) { setProp(x, y, 'grave_mound'); continue; } if (r < 0.06) { setProp(x, y, 'dead_tree'); continue; } }
      const dens = role === 'D' ? 0.09 : role === 'C' ? 0.03 : 0.028;
      if (r < dens) { setProp(x, y, pick2(h(x, y, 10), S.props)); continue; }
      if (role !== 'F' && S.tree && r < dens + 0.008) { setProp(x, y, treeName); continue; }
      if (S.decals.length && r < dens + 0.06) deco[i] = sheets[S.decoSheet].anims[pick2(h(x, y, 11), S.decals)].from;
    }
    if (role === 'M') {   // arena: dirt plaza, ring of rocks with four gaps, waystone in the middle
      for (let y = c.y - 5; y <= c.y + 5; y++) for (let x = c.x - 7; x <= c.x + 7; x++) if (inb(x, y) && Math.hypot((x - c.x) / 7, (y - c.y) / 5) <= 1) { const i = idx(x, y); dirt[i] = 1; deco[i] = -1; if (!water[i] && prop[i] !== PROP_ID.waystone) { prop[i] = 0; solid[i] = 0; } }
      for (let a = 0; a < 24; a++) { const ang = a / 24 * Math.PI * 2, x = Math.round(c.x + Math.cos(ang) * 8.5), y = Math.round(c.y + Math.sin(ang) * 6.5); if (a % 6 === 0 || a % 6 === 5 || a % 6 === 1) continue; setProp(x, y, 'rock'); }
      setProp(c.x, c.y - 1, 'waystone');
    }
    if (role === 'C') {   // chest in a ring of rocks with one gap
      for (let a = 0; a < 12; a++) { if (a === 3) continue; const ang = a / 12 * Math.PI * 2; setProp(Math.round(c.x + Math.cos(ang) * 3), Math.round(c.y + Math.sin(ang) * 2.5), 'rock'); }
      for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) if (inb(x, y)) { const i = idx(x, y); if (!water[i]) { prop[i] = 0; solid[i] = 0; dirt[i] = 1; } }
      map.chests.push({ x: c.x * TS + 8, y: c.y * TS + 8, tx: c.x, ty: c.y });
    }
  }
  // connectivity: BFS from the start; carve corridors (bridges over water) to anything unreachable
  const targets = [map.mark, ...map.chests.map(ch => ({ x: ch.tx, y: ch.ty }))];
  for (const t of targets) {
    if (reach(map.start, t)) continue;
    let x = map.start.x, y = map.start.y;
    const step = (x, y, horiz) => { for (const [ox, oy] of [[0, 0], [horiz ? 0 : 1, horiz ? 1 : 0]]) { const xx = x + ox, yy = y + oy; if (!inb(xx, yy) || Math.min(xx, yy, tw - 1 - xx, th - 1 - yy) < 2) continue; const i = idx(xx, yy); if (water[i]) bridge[i] = 1; else if (prop[i] !== PROP_ID.waystone) prop[i] = 0; solid[i] = 0; } };
    while (x !== t.x) { x += Math.sign(t.x - x); step(x, y, true); }
    while (y !== t.y) { y += Math.sign(t.y - y); step(x, y, false); }
  }
  function reach(a, b) {
    const seen = new Uint8Array(N), q = [idx(a.x, a.y)]; seen[q[0]] = 1;
    while (q.length) { const i = q.pop(); if (i === idx(b.x, b.y)) return true; const x = i % tw, y = (i / tw) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (!inb(xx, yy)) continue; const j = idx(xx, yy); if (seen[j] || solid[j]) continue; seen[j] = 1; q.push(j); } }
    return false;
  }
  // ground tiles: autotiled dirt, autotiled water (tiles_pond edges, animated interior), bridges
  const isW = (x, y) => inb(x, y) && water[idx(x, y)], isD = (x, y) => inb(x, y) && (dirt[idx(x, y)] || water[idx(x, y)]);
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = idx(x, y), r = h(x, y, 12);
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
  // minimap: one pixel per tile
  const mc = document.createElement('canvas'); mc.width = tw; mc.height = th; const g = mc.getContext('2d'), col = S.minimap;
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = idx(x, y), pd = prop[i] ? PROP_DEFS[PROP_LIST[prop[i] - 1]] : null;
    g.fillStyle = water[i] ? (bridge[i] ? '#b86f50' : '#0099db') : pd && pd.solid ? (pd.big || pd.a === 'dead_tree' || pd.a === 'cactus' ? col.tree : '#8b9bb4') : dirt[i] ? col.dirt : col.grass;
    g.fillRect(x, y, 1, 1);
  }
  map.mini = mc; map.water = water; map.bridge = bridge;
  return map;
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

// ------------------------------------------------------------ meta progression (village hub)
// Acorns are the between-run currency. Progress is gated by stages cleared, not by grinding:
// shrine levels open up one per stage cleared, heroes unlock through feats, and each hero's mastery
// (stages cleared with that hero) unlocks their exclusive weapon and perks. Dying keeps what you carried.
const SAVE_KEY = 'meadow_meta_v2';
const STATS = {   // key = ui_stat anim; level n costs cost * n; `req` = stages cleared before it can be bought at all
  might: { name: 'Might', desc: '+8% weapon damage', max: 5, cost: 18 },
  armor: { name: 'Armor', desc: '+1 heart at the start', max: 3, cost: 26 },
  haste: { name: 'Haste', desc: '+5% move speed', max: 5, cost: 14 },
  luck: { name: 'Luck', desc: 'Enemies drop more', max: 5, cost: 14 },
  magnet: { name: 'Magnet', desc: '+8 gem pull range', max: 5, cost: 10 },
  greed: { name: 'Greed', desc: '+15% acorns after a run', max: 5, cost: 16 },
  cooldown: { name: 'Cooldown', desc: '-5% weapon cooldown', max: 5, cost: 18 },
  area: { name: 'Area', desc: '+7% weapon size', max: 5, cost: 18 },
  revive: { name: 'Revive', desc: 'Come back once per run', max: 1, cost: 90, req: 2 },
  xp: { name: 'Wisdom', desc: '+7% experience', max: 5, cost: 14 },
  amount: { name: 'Amount', desc: '+1 projectile', max: 1, cost: 80, req: 3 },
  growth: { name: 'Growth', desc: 'Start a run 1 level up', max: 2, cost: 35, req: 1 },
};
const STAT_ORDER = Object.keys(STATS);
// Heroes. passive = a unique trick; exclusive = weapon that joins the pool at mastery rank 1; unlock = feat that recruits them.
// Each hero also has a small base-stat trait (area / amount / dmgMul / kb). Traits multiply with the shrine's
// blessings, so the same blessing is worth a little more on the hero it suits: Area on Pip, Cooldown on Fern
// (more shots, more often), Might on Violet. Nothing is gated by hero; it is only slightly better somewhere.
// Heroes unlock in step with the lands: clearing a land opens the next land and recruits the hero suited to it.
const HEROES = {
  pip: { name: 'Pip', sheet: 'hero', portrait: 'pip', hp: 6, speed: 72, weapon: 'slash', dmgMul: 1, area: 1.15, kb: 1.3, magnet: 0, blurb: 'ALL-ROUNDER',
    traitName: 'BROAD SWINGS', trait: '+15% AREA +30% KB',
    passive: 'guard', passiveName: 'STAR GUARD', passiveDesc: 'Blocks one hit every 20s', exclusive: 'hammer', perk: '+1 HEART', perk2: 'GUARD EVERY 14S' },
  violet: { name: 'Violet', sheet: 'hero_witch', portrait: 'violet', hp: 4, speed: 68, weapon: 'fireball', dmgMul: 1.2, magnet: 0, blurb: 'GLASS CANNON',
    traitName: 'SPELLFIRE', trait: '+20% DAMAGE',
    passive: 'hex', passiveName: 'HEX', passiveDesc: 'Kills have a 10% chance to explode', exclusive: 'ice_shard', perk: 'x1.35 DAMAGE', perk2: 'HEX CHANCE 18%',
    unlock: { text: 'CLEAR THE MEADOW', test: () => stageClears('meadow') > 0 } },
  fern: { name: 'Fern', sheet: 'hero_ranger', portrait: 'fern', hp: 4, speed: 86, weapon: 'boomerang', dmgMul: 1, amount: 1, magnet: 20, blurb: 'FAST. MAGNETIC',
    traitName: 'QUIVER', trait: '+1 PROJECTILE',
    passive: 'quickstep', passiveName: 'QUICKSTEP', passiveDesc: 'Getting hit makes her fast for 2s', exclusive: 'whip', perk: '+10 SPEED', perk2: 'QUICKSTEP LASTS 4S',
    unlock: { text: 'CLEAR THE HAUNTED HOLLOW', test: () => stageClears('hollow') > 0 } },
};
const HERO_ORDER = ['pip', 'violet', 'fern'];
const MASTERY = ['EXCLUSIVE WEAPON JOINS THE POOL', 'HERO PERK', 'STARTING WEAPON BEGINS AT LV 2', 'STRONGER PASSIVE'];
const SHOPS = {   // one-run boosts; META.boosts[key] = count, consumed in newGame()
  smithy: [
    { key: 'whetstone', name: 'Whetstone', desc: 'Starting weapon begins at Lv 2', icon: 'hammer', cost: 20 },
    { key: 'spare_blade', name: 'Spare Blade', desc: 'Start with a second weapon', icon: 'slash', cost: 35 },
    { key: 'star_charm', name: 'Star Charm', desc: 'Start with a Super Star', icon: 'star', cost: 28 },
  ],
  apothecary: [
    { key: 'tonic', name: 'Red Tonic', desc: '+1 heart for the next run', icon: 'potion', cost: 15 },
    { key: 'brew', name: 'Lucky Brew', desc: '+30% experience for one run', icon: 'coin', cost: 18 },
    { key: 'salve', name: 'Magnet Salve', desc: 'Huge gem pull for one run', icon: 'magnet', cost: 12 },
    { key: 'hourglass', name: 'Sand Glass', desc: '+60s on the quest clock', icon: 'clock', cost: 16 },
  ],
};
const UNLOCKS = [   // library: weapons for the shared pool. `req` = stages cleared
  { key: 'lightning', name: 'Thunder', desc: 'Adds Thunder to the power pool', cost: 40, weapon: 'lightning' },
  { key: 'axe', name: 'Battle Axe', desc: 'Adds the Axe to the power pool', cost: 40, weapon: 'axe' },
  { key: 'bomb', name: 'Bob-Bomb', desc: 'Adds Bombs to the power pool', cost: 55, weapon: 'bomb' },
  { key: 'orb', name: 'Magic Orb', desc: 'Adds Orbs to the power pool', cost: 55, weapon: 'orb' },
  { key: 'holy_book', name: 'Holy Book', desc: 'Adds the Book to the power pool', cost: 70, weapon: 'holy_book', req: 2 },
];
function defaultMeta() {
  return { acorns: 0, stats: {}, unlocks: {}, boosts: {}, hero: 'pip', stage: 'meadow', runs: 0, deaths: 0, earned: 0, kills: 0,
    best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, stages: {}, heroClears: {}, bestiary: {} };
}
function loadMeta() {
  const d = defaultMeta(); let m = null;
  try { m = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { m = null; }
  if (m && typeof m === 'object') for (const k in d) if (m[k] != null && typeof m[k] === typeof d[k]) d[k] = m[k];
  if (!HEROES[d.hero]) d.hero = 'pip'; if (!STAGES[d.stage]) d.stage = 'meadow';
  return d;
}
function saveMeta() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(META)); } catch (e) { /* no storage: play without persistence */ } }
const META = loadMeta();
const statLv = k => META.stats[k] || 0;
const stageClears = k => (META.stages[k] && META.stages[k].clears) || 0;
const clearedStages = () => STAGE_ORDER.filter(k => stageClears(k) > 0).length;
const statCap = k => (STATS[k].req || 0) > clearedStages() ? 0 : Math.min(STATS[k].max, 1 + clearedStages());
const masteryRank = h => Object.keys(META.heroClears[h] || {}).length;
// bestiary: met = ever hit, kills, known = elements whose weak/resist reaction has been seen on this beast
const beast = t => META.bestiary[t] || (META.bestiary[t] = { met: 0, kills: 0, known: {} });
const beastLands = t => STAGE_ORDER.filter(k => STAGES[k].bosses.includes(t) || [0, 1, 2, 3, 4, 5, 6, 9].some(m => STAGES[k].pool(m).includes(t)));
const heroOpen = k => !HEROES[k].unlock || HEROES[k].unlock.test();
const stageOpen = k => !STAGES[k].req || stageClears(STAGES[k].req) > 0;
function weaponOpen(k, hero) {   // can this weapon show up in this hero's level-up pool?
  const w = WEAPONS[k];
  if (w.hero) return w.hero === hero && masteryRank(hero) >= 1;
  return !w.locked || !!META.unlocks[k];
}

// ------------------------------------------------------------ run state
let screen = 'title';   // title | hub | run
let G = null;
function newGame(stageKey) {
  const hd = HEROES[META.hero] || HEROES.pip, hk = HEROES[META.hero] ? META.hero : 'pip', rank = masteryRank(hk), used = [];
  const boost = k => { if ((META.boosts[k] || 0) > 0) { META.boosts[k]--; used.push(k); return true; } return false; };
  const tonic = boost('tonic'), brew = boost('brew'), salve = boost('salve'), whet = boost('whetstone'), spare = boost('spare_blade'), charm = boost('star_charm'), glass = boost('hourglass');
  const S = STAGES[stageKey];
  const hp = hd.hp + statLv('armor') * 2 + (tonic ? 2 : 0) + (hk === 'pip' && rank >= 2 ? 2 : 0);
  G = {
    stageKey, stage: S, map: null, state: 'play', time: 0, frame: 0, kills: 0, coins: 0, acorns: 0, level: 1, xp: 0, xpNext: 8, hero: hd, heroKey: hk, rank,
    questT: S.limit + (glass ? 60 : 0), night: false, bossesUp: false, bossesLeft: 0, cleared: false, clearT: 0, markSeen: false,
    player: { x: 0, y: 0, hp, maxHp: hp, speed: (hd.speed + (hk === 'fern' && rank >= 2 ? 10 : 0)) * (1 + statLv('haste') * 0.05), flip: false, anim: 'idle', at: 0, inv: 0, face: { x: 1, y: 0 },
      magnet: 30 + hd.magnet + statLv('magnet') * 8 + (salve ? 50 : 0), xpMul: 1 + statLv('xp') * 0.07 + (brew ? 0.3 : 0), guard: 0, haste: 0 },
    mods: { dmg: (1 + statLv('might') * 0.08) * (hk === 'violet' && rank >= 2 ? 1.35 : hd.dmgMul), cd: (1 - statLv('cooldown') * 0.05) * (hd.cd || 1), area: (1 + statLv('area') * 0.07) * (hd.area || 1), amount: statLv('amount') + (hd.amount || 0), kb: hd.kb || 1,
      luck: statLv('luck') * 0.005, greed: 1 + statLv('greed') * 0.15, revives: statLv('revive'),
      guardCd: hk === 'pip' ? (rank >= 4 ? 14 : 20) : 0, quickstep: hk === 'fern' ? (rank >= 4 ? 4 : 2) : 0, hex: hk === 'violet' ? (rank >= 4 ? 0.18 : 0.10) : 0 },
    pendingLevels: statLv('growth'), boosts: used, earned: 0, bonus: 0, notes: [],
    enemies: [], projectiles: [], pickups: [], fx: [], texts: [], weapons: {}, passives: {},
    cds: {}, spawnT: 1.5, choices: null, sel: 0, banner: null, shake: 0, orbitA: 0, nextId: 1, starPos: null, bookPos: null, freeze: 0, bolts: [],
  };
  G.map = buildMap(stageKey);
  G.player.x = G.map.start.x * TS + 8; G.player.y = G.map.start.y * TS + 8;
  G.weapons[hd.weapon] = (whet || rank >= 3) ? 2 : 1;
  if (spare) { const pool = Object.keys(WEAPONS).filter(k => k !== hd.weapon && k !== 'star' && k !== 'holy_book' && weaponOpen(k, hk)); if (pool.length) G.weapons[pick(pool)] = 1; }
  if (charm) G.weapons.star = (G.weapons.star || 0) + 1;
  for (const ch of G.map.chests) G.pickups.push({ kind: 'chest', x: ch.x, y: ch.y, t: 0 });
  if (used.length) saveMeta();
}
// Called once when a run ends (death, giving up or a cleared quest): bank acorns and records.
function endRun(cleared) {
  if (G.earned) return;
  const before = HERO_ORDER.filter(heroOpen), S = G.stage;
  if (cleared) { G.bonus = S.bonus[stageClears(G.stageKey) ? 1 : 0]; }
  const base = G.acorns + G.coins + Math.floor(G.time / 60) + Math.floor(G.kills / 40) + G.bonus;
  G.earned = Math.max(1, Math.round(base * G.mods.greed));
  META.acorns += G.earned; META.earned += G.earned; META.runs++; META.kills += G.kills; if (!cleared) META.deaths++;
  const b = META.best; b.time = Math.max(b.time, Math.floor(G.time)); b.kills = Math.max(b.kills, G.kills); b.level = Math.max(b.level, G.level);
  META.feats.survive = Math.max(META.feats.survive, Math.floor(G.time));
  if (cleared) {
    const st = META.stages[G.stageKey] || (META.stages[G.stageKey] = { clears: 0, best: 0 });
    st.clears++; st.best = st.best ? Math.min(st.best, Math.floor(G.time)) : Math.floor(G.time);
    const hc = META.heroClears[G.heroKey] || (META.heroClears[G.heroKey] = {}), rankBefore = Object.keys(hc).length;
    hc[G.stageKey] = true;
    const rank = Object.keys(hc).length;
    if (rank > rankBefore) G.notes.push(`${G.hero.name.toUpperCase()} MASTERY ${rank}: ${rank === 2 ? G.hero.perk : rank === 4 ? G.hero.perk2 : MASTERY[rank - 1]}`);
    const next = STAGE_ORDER[STAGE_ORDER.indexOf(G.stageKey) + 1];
    if (next && st.clears === 1) G.notes.push(`THE PORTAL NOW REACHES ${STAGES[next].name}`);
    if (st.clears === 1) G.notes.push(`SHRINE BLESSINGS MAY NOW REACH LV ${Math.min(5, 1 + clearedStages())}`);
  }
  for (const h of HERO_ORDER) if (heroOpen(h) && !before.includes(h)) G.notes.push(`${HEROES[h].name.toUpperCase()} JOINS THE HALL OF HEROES!`);
  saveMeta();
}
function gameOver() { G.state = 'over'; endRun(false); }
function questClear() { G.cleared = true; G.state = 'clear'; endRun(true); SFX.clear(); }
function startRun(stageKey) { META.stage = stageKey; saveMeta(); newGame(stageKey); screen = 'run'; SFX.levelup(); }
function backToHub(fromPortal) {
  G = null; screen = 'hub'; touch = null;
  hubInit(); const p = HUB.p; p.x = fromPortal ? 240 : 200; p.y = fromPortal ? 226 : 140; p.anim = 'idle'; p.at = 0;
  HUB.menu = null; HUB.near = null;
}

// ------------------------------------------------------------ input
const keys = {};
let touch = null;
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }   // DBG keeps F = fast forward
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); const p = canvasPos(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (screen === 'hub') {
    if (HUB.menu) { menuClick(p); return; }
    touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId); return;
  }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } return; }
  if (G.state === 'play' && p.x > W - 30 && p.y < 30) { onPress('m'); return; }   // tap the map corner
  if (G.state !== 'play') { onPress('Enter'); return; }
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
const endTouch = e => {
  if (!touch || e.pointerId !== touch.id) return;
  if (screen === 'hub' && Math.hypot(touch.x - touch.ox, touch.y - touch.oy) < 6 && touch.t < 0.4) hubInteract();
  touch = null;
};
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);

function onPress(k) {
  if (screen === 'title') { if (k === 'Enter' || k === ' ') { SFX.select(); backToHub(false); } return; }
  if (screen === 'hub') { hubPress(k); return; }
  if (G.state === 'over' || G.state === 'clear') { if ((k === 'Enter' || k === ' ') && (G.state === 'clear' ? G.clearT > 1 : true)) { SFX.select(); backToHub(true); } return; }
  if (G.state === 'levelup') {
    if (k === '1' || k === '2' || k === '3') { G.sel = +k - 1; applyChoice(); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'ArrowUp' || k === 'w') { G.sel = (G.sel + 2) % 3; SFX.select(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'ArrowDown' || k === 's') { G.sel = (G.sel + 1) % 3; SFX.select(); }
    else if (k === 'Enter' || k === ' ') applyChoice();
    return;
  }
  const lk = k.toLowerCase();
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play') { G.state = 'map'; SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') { endRun(false); SFX.select(); backToHub(true); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) {
  for (let i = 0; i < 3; i++) { const c = choiceRect(i); if (p.x >= c.x && p.x < c.x + c.w && p.y >= c.y && p.y < c.y + c.h) return i; }
  return -1;
}
function choiceRect(i) { return { x: W / 2 - 150, y: 62 + i * 52, w: 300, h: 46 }; }

// ------------------------------------------------------------ level-up choices
function rollChoices() {
  const opts = [], owned = Object.keys(G.weapons);
  for (const k in WEAPONS) {
    const lv = G.weapons[k] || 0;
    if (lv >= 5) continue;
    if (lv === 0 && (owned.length >= MAX_WEAPONS || !weaponOpen(k, G.heroKey))) continue;
    opts.push({ type: 'weapon', key: k, lv });
  }
  for (const k in PASSIVES) {
    const lv = G.passives[k] || 0;
    if (k === 'potion' && G.player.hp >= G.player.maxHp) continue;
    if (lv >= MAX_PASSIVE_LV && k !== 'potion') continue;
    opts.push({ type: 'passive', key: k, lv });
  }
  const out = [];
  while (out.length < 3 && opts.length) { const i = Math.floor(Math.random() * opts.length); out.push(opts.splice(i, 1)[0]); }
  while (out.length < 3) out.push({ type: 'passive', key: 'potion', lv: 0 });
  return out;
}
function applyChoice() {
  const c = G.choices[G.sel]; if (!c) return;
  const p = G.player;
  if (c.type === 'weapon') G.weapons[c.key] = (G.weapons[c.key] || 0) + 1;
  else {
    G.passives[c.key] = (G.passives[c.key] || 0) + 1;
    if (c.key === 'heart') { p.maxHp += 2; p.hp = Math.min(p.maxHp, p.hp + 1); }
    if (c.key === 'potion') p.hp = p.maxHp;
    if (c.key === 'magnet') p.magnet += 22;
    if (c.key === 'coin') p.xpMul += 0.2;
  }
  G.choices = null; G.state = 'play'; SFX.select();
  addFx('levelup', 'burst', p.x, p.y, { follow: true });
}
function levelUp() { G.level++; G.xpNext = Math.floor(8 + G.level * 5 + G.level * G.level * 0.9); G.choices = rollChoices(); G.sel = 0; G.state = 'levelup'; SFX.levelup(); }

// ------------------------------------------------------------ spawning
function spawnEnemy(type, x, y) {
  const d = ETYPES[type], mins = G.time / 60, S = G.stage;
  const night = G.night ? 1.5 : 1;
  const e = { id: G.nextId++, type, x, y, hp: Math.ceil(d.hp * (1 + mins * 0.45) * S.hpMul * night), maxHp: 0, speed: d.speed * (1 + Math.min(0.5, mins * 0.06)) * (G.night ? 1.2 : 1), dmg: d.dmg + (mins > 5 ? 1 : 0) + (G.night ? 1 : 0), r: d.r,
    at: rnd(0, 1000), flash: 0, kx: 0, ky: 0, flip: false, wob: rnd(0, 6.28), charge: 0, vx: 0, vy: 0, hits: {}, slow: 0, cd1: rnd(2, 5), cd2: rnd(6, 10), tele: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
function spawnAround(type) {
  const p = G.player, side = Math.random(), m = 24;
  let x, y;
  if (side < 0.25) { x = p.x + rnd(-W / 2, W / 2); y = p.y - H / 2 - m; }
  else if (side < 0.5) { x = p.x + rnd(-W / 2, W / 2); y = p.y + H / 2 + m; }
  else if (side < 0.75) { x = p.x - W / 2 - m; y = p.y + rnd(-H / 2, H / 2); }
  else { x = p.x + W / 2 + m; y = p.y + rnd(-H / 2, H / 2); }
  const f = freeSpot(x, y);
  if (dist(f, p) < 120) { f.x = p.x + (f.x - p.x) * 3; f.y = p.y + (f.y - p.y) * 3; Object.assign(f, freeSpot(f.x, f.y)); }
  return spawnEnemy(type, f.x, f.y);
}
function spawnBoss(type, x, y, enraged) {
  const f = freeSpot(x, y), b = spawnEnemy(type, f.x, f.y), S = G.stage, m = G.time / 60;
  b.hp = b.maxHp = Math.ceil(ETYPES[type].hp * S.hpMul * (S.bossMul || 1) * (1 + m * 0.06) * (enraged ? 1.4 : 1));
  if (enraged) { b.speed *= 1.3; b.dmg += 1; b.enraged = true; }
  b.boss = true; G.bossesLeft++; G.bossesUp = true;
  return b;
}
function wakeBosses(enraged) {
  const S = G.stage, p = G.player, m = G.map.mark, mx = m.x * TS + 8, my = m.y * TS + 8;
  S.bosses.forEach((t, i) => {
    const a = i / S.bosses.length * Math.PI * 2 + 1;
    if (enraged) spawnBoss(t, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 200, true); else spawnBoss(t, mx + Math.cos(a) * 60, my + 30 + Math.sin(a) * 30, false);
  });
  banner(enraged ? 'THE CROWNS HUNT YOU!' : S.bosses.length > 1 ? 'THE THREE CROWNS AWAKEN!' : ETYPES[S.bosses[0]].title + ' AWAKENS!', '#e43b44'); SFX.boss(); G.shake = 0.5;
  for (let i = 0; i < 6; i++) spawnAround(pick(S.pool(99)));
}
function updateSpawns(dt) {
  const m = G.time / 60, S = G.stage;
  G.spawnT -= dt;
  const cap = G.night ? 220 : 160;
  if (G.spawnT <= 0 && G.enemies.length < cap) {
    G.spawnT = Math.max(0.14, 1.2 - m * 0.13) / (G.night ? 2 : 1);
    const n = 1 + Math.floor(m * 0.7);
    for (let i = 0; i < n; i++) spawnAround(pick(S.pool(m)));
  }
  // quest: the waystone wakes the boss; the clock running out brings the boss to you
  const p = G.player, mk = G.map.mark, dm = Math.hypot(p.x - (mk.x * TS + 8), p.y - (mk.y * TS + 8));
  if (!G.markSeen && dm < 150) { G.markSeen = true; }
  if (!G.bossesUp && dm < 88) wakeBosses(false);
  if (!G.night) {
    G.questT -= dt;
    if (G.questT <= 0) {
      G.questT = 0; G.night = true; banner('NIGHT FALLS. THE MEADOW TURNS ON YOU.', '#b55088'); SFX.night(); G.shake = 0.4;
      if (!G.bossesUp) wakeBosses(true);
      for (const e of G.enemies) if (!e.boss) { e.hp = e.maxHp = Math.ceil(e.hp * 1.5); e.speed *= 1.2; e.dmg++; }
    }
  }
}
function banner(msg, color) { G.banner = { msg, color, t: 2.8 }; }

// ------------------------------------------------------------ combat
function addFx(sheet, anim, x, y, o = {}) { G.fx.push(Object.assign({ sheet, anim, x, y, t: 0 }, o)); }
function addText(str, x, y, color = '#fee761') { G.texts.push({ str, x, y, t: 0, color }); }
function damageEnemy(e, dmg, kx = 0, ky = 0, elem = 'steel') {
  if (e.dead) return;
  const d = ETYPES[e.type], res = (d.tank ? 0.3 : 1) * G.mods.kb, mul = elemMul(e.type, elem), b = beast(e.type);
  if (mul !== 1) { dmg = Math.max(1, Math.round(dmg * mul)); if (!b.known[elem]) { b.known[elem] = 1; addText(mul > 1 ? `WEAK TO ${ELEMENTS[elem].name}!` : `RESISTS ${ELEMENTS[elem].name}`, e.x, e.y - 20, ELEMENTS[elem].color); } }
  b.met = 1;
  e.hp -= dmg; e.flash = 0.08; e.kx += kx * res; e.ky += ky * res;
  addText(String(dmg) + (mul > 1 ? '!' : ''), e.x + rnd(-4, 4), e.y - 10, mul > 1 ? ELEMENTS[elem].color : mul < 1 ? '#8b9bb4' : dmg >= 10 ? '#f77622' : '#fee761');
  addFx('hit', 'hit', e.x + rnd(-3, 3), e.y + rnd(-3, 3));
  SFX.hit();
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  const d = ETYPES[e.type]; G.kills++; e.dead = true; beast(e.type).kills++;
  addFx('poof', 'poof', e.x, e.y); SFX.kill();
  if (e.boss) {
    G.bossesLeft--; G.shake = 0.5; addFx('explosion', 'boom', e.x, e.y);
    for (let i = 0; i < 6; i++) dropGem(e.x + rnd(-14, 14), e.y + rnd(-10, 10), 'gem_red', 10);
    for (let i = 0; i < 8; i++) G.pickups.push({ kind: 'acorn', x: e.x + rnd(-20, 20), y: e.y + rnd(-14, 14), t: 0 });
    if (G.bossesLeft <= 0) { banner('QUEST COMPLETE!', '#fee761'); G.clearAt = G.time + 2.2; }
    else banner(`${ETYPES[e.type].title} FALLS! ${G.bossesLeft} LEFT`, '#fee761');
  } else {
    const v = d.xp, kind = v >= 10 ? 'gem_red' : v >= 3 ? 'gem_green' : 'gem_blue';
    dropGem(e.x, e.y, kind, v);
    const r = Math.random(), lk = G.mods.luck;
    if (r < 0.012 + lk) G.pickups.push({ kind: 'heart', x: e.x, y: e.y, t: 0 });
    else if (r < 0.04 + 2 * lk) G.pickups.push({ kind: 'coin', x: e.x, y: e.y, t: 0 });
    else if (r < 0.045 + 2 * lk) G.pickups.push({ kind: 'magnet', x: e.x, y: e.y, t: 0 });
    else if (r < 0.049 + lk) G.pickups.push({ kind: 'clock', x: e.x, y: e.y, t: 0 });
    else if (r < 0.055 + lk) G.pickups.push({ kind: 'bomb_crate', x: e.x, y: e.y, t: 0 });
    else if (r < 0.095 + 4 * lk) G.pickups.push({ kind: 'acorn', x: e.x, y: e.y, t: 0 });
    if (G.mods.hex && Math.random() < G.mods.hex) explode(e.x, e.y, Math.max(2, Math.round(4 * G.mods.dmg)), 24, true, 'fire');
  }
}
function dropGem(x, y, kind, v) { G.pickups.push({ kind, x: x + rnd(-3, 3), y: y + rnd(-3, 3), v, t: 0, pull: false }); }
function nearestEnemies(n, maxD = 260) {
  const p = G.player;
  return G.enemies.filter(e => !e.dead && dist(e, p) < maxD).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, n);
}
function shoot(type, x, y, vx, vy, dmg, extra = {}) { const pr = Object.assign({ type, x, y, vx, vy, dmg, t: 0, hits: {}, life: 3, elem: (WEAPONS[type] && WEAPONS[type].elem) || 'steel' }, extra); G.projectiles.push(pr); return pr; }
function orbit(key, radius, angSpeed, kb, store) {
  const p = G.player, lv = G.weapons[key] - 1, n = WEAPONS[key].count[lv] + G.mods.amount, dmg = Math.max(1, Math.round(WEAPONS[key].dmg[lv] * G.mods.dmg));
  const arr = G[store] || (G[store] = []), rr = radius * G.mods.area;
  for (let i = 0; i < n; i++) {
    const a = G.orbitA * angSpeed + i * Math.PI * 2 / n, sx = p.x + Math.cos(a) * rr, sy = p.y + Math.sin(a) * rr;
    arr[i] = { x: sx, y: sy };
    for (const e of G.enemies) {
      if (e.dead || Math.abs(e.x - sx) > 10 || Math.abs(e.y - sy) > 10) continue;
      const k = key + i;
      if (e.hits[k] == null || G.time - e.hits[k] > 0.4) { e.hits[k] = G.time; damageEnemy(e, dmg, Math.cos(a) * kb, Math.sin(a) * kb, WEAPONS[key].elem || 'steel'); }
    }
  }
  arr.length = n;
}
function updateWeapons(dt) {
  const p = G.player;
  for (const k in G.weapons) {
    const lv = G.weapons[k] - 1, wd = WEAPONS[k];
    if (k === 'star' || k === 'holy_book') continue;
    G.cds[k] = (G.cds[k] || 0) - dt * 1000;
    if (G.cds[k] > 0) continue;
    const cnt = wd.count ? wd.count[lv] + G.mods.amount : 1, targets = nearestEnemies(cnt);
    if (!['slash', 'bomb', 'boomerang', 'axe', 'hammer', 'whip'].includes(k) && targets.length === 0) { G.cds[k] = 200; continue; }
    G.cds[k] = wd.cd[lv] * G.mods.cd; const dmg = Math.max(1, Math.round(wd.dmg[lv] * G.mods.dmg)), area = G.mods.area;
    if (k === 'slash') {
      const f = p.face, a = Math.atan2(f.y, f.x);
      shoot('slash', p.x + f.x * 14, p.y + f.y * 14, 0, 0, dmg, { rot: a, life: 0.21, scale: (lv >= 4 ? 1.35 : lv >= 2 ? 1.15 : 1) * area, follow: { dx: f.x * 14, dy: f.y * 14 } });
      if (lv >= 3) shoot('slash', p.x - f.x * 14, p.y - f.y * 14, 0, 0, dmg, { rot: a + Math.PI, life: 0.21, scale: (lv >= 4 ? 1.35 : 1.15) * area, follow: { dx: -f.x * 14, dy: -f.y * 14 }, delay: 0.1 });
      SFX.shoot();
    } else if (k === 'whip') {
      const dir = p.flip ? -1 : 1, sc = (lv >= 4 ? 1.3 : lv >= 1 ? 1.15 : 1) * area;
      shoot('whip', p.x + dir * 20 * sc, p.y - 2, 0, 0, dmg, { life: 0.2, flip: dir < 0, scale: sc, box: { w: 34 * sc, h: 12 * sc }, follow: { dx: dir * 20 * sc, dy: -2 } });
      if (lv >= 2) shoot('whip', p.x - dir * 20 * sc, p.y - 2, 0, 0, dmg, { life: 0.2, flip: dir > 0, scale: sc, box: { w: 34 * sc, h: 12 * sc }, follow: { dx: -dir * 20 * sc, dy: -2 }, delay: 0.1 });
      SFX.shoot();
    } else if (k === 'fireball') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x); shoot('fireball', p.x, p.y, Math.cos(a) * 170, Math.sin(a) * 170, dmg, { rot: a, pierce: lv >= 3 }); }
      SFX.shoot();
    } else if (k === 'ice_shard') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x); shoot('ice_shard', p.x, p.y, Math.cos(a) * 210, Math.sin(a) * 210, dmg, { rot: a, pierce: true, slow: lv >= 3 ? 2.6 : 1.8, life: 1.4 }); }
      SFX.shoot();
    } else if (k === 'boomerang') {
      for (let i = 0; i < cnt; i++) {
        const tgt = targets[i % Math.max(1, targets.length)];
        const a = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : Math.atan2(p.face.y, p.face.x) + i * 0.8;
        shoot('boomerang', p.x, p.y, Math.cos(a) * 190, Math.sin(a) * 190, dmg, { life: 6, pierce: true, hitCd: 0.35, ret: false });
      }
      SFX.shoot();
    } else if (k === 'hammer') {
      for (let i = 0; i < cnt; i++) {
        const a = Math.atan2(p.face.y, p.face.x) + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i % 4];
        shoot('hammer', p.x, p.y - 4, Math.cos(a) * 150, Math.sin(a) * 150, dmg, { life: 1.4, pierce: true, kb: 180, hitCd: 0.6 });
      }
      SFX.shoot();
    } else if (k === 'lightning') {
      for (const e of targets) { shoot('lightning', e.x, e.y - 10, 0, 0, dmg, { life: 0.21, aoe: 16 * area }); }
      G.shake = Math.max(G.shake, 0.12); beep(1200, 0.12, 'square', 0.04, -900);
    } else if (k === 'axe') {
      for (let i = 0; i < cnt; i++) {
        const dir = (i % 2 === 0 ? 1 : -1) * (p.face.x >= 0 ? 1 : -1);
        shoot('axe', p.x, p.y - 6, dir * rnd(35, 70) * (1 + Math.floor(i / 2) * 0.4), -rnd(200, 240), dmg, { life: 2.2, pierce: true, grav: 420 });
      }
      SFX.shoot();
    } else if (k === 'bomb') {
      shoot('bomb', p.x, p.y + 2, 0, 0, dmg, { life: 1.1, fuse: true, aoe: (lv >= 4 ? 46 : 36) * area });
    } else if (k === 'orb') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x) + rnd(-1, 1); shoot('orb', p.x, p.y, Math.cos(a) * 90, Math.sin(a) * 90, dmg, { life: 4, pierce: true, hitCd: 0.5, home: e }); }
      SFX.shoot();
    }
  }
  G.orbitA += dt;
  if (G.weapons.star) orbit('star', 32, 3.2, 40, 'starPos'); else G.starPos = null;
  if (G.weapons.holy_book) orbit('holy_book', 54, 2.1, 110, 'bookPos'); else G.bookPos = null;
}
function updateProjectiles(dt) {
  const p = G.player;
  for (const pr of G.projectiles) {
    if (pr.delay > 0) { pr.delay -= dt; if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; } continue; }
    pr.t += dt; pr.life -= dt;
    if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; }
    if (pr.grav) pr.vy += pr.grav * dt;
    if (pr.home && !pr.home.dead) {
      const a = Math.atan2(pr.home.y - pr.y, pr.home.x - pr.x), sp = Math.hypot(pr.vx, pr.vy), ca = Math.atan2(pr.vy, pr.vx);
      let d = a - ca; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      const na = ca + clamp(d, -4 * dt, 4 * dt); pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
    } else if (pr.home && pr.home.dead) { const n = nearestEnemies(1); pr.home = n[0] || null; }
    if (pr.type === 'boomerang') {
      if (!pr.ret && pr.t > 0.55) pr.ret = true;
      if (pr.ret) {
        const a = Math.atan2(p.y - pr.y, p.x - pr.x); pr.vx += Math.cos(a) * 700 * dt; pr.vy += Math.sin(a) * 700 * dt;
        const sp = Math.hypot(pr.vx, pr.vy); if (sp > 230) { pr.vx *= 230 / sp; pr.vy *= 230 / sp; }
        if (pr.t > 0.9 && dist(pr, p) < 12) pr.life = 0;
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.fuse) { if (pr.life <= 0) explode(pr.x, pr.y, pr.dmg, pr.aoe, false, pr.elem); continue; }
    if (pr.type === 'lightning') { if (pr.t < dt * 1.5) { for (const e of G.enemies) if (!e.dead && dist(e, { x: pr.x, y: pr.y + 10 }) < pr.aoe) damageEnemy(e, pr.dmg, 0, 0, pr.elem); } continue; }
    const rr = pr.type === 'slash' ? 14 * (pr.scale || 1) : (pr.type === 'orb' ? 6 : 9) * G.mods.area;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (pr.hits[e.id] != null && (!pr.hitCd || G.time - pr.hits[e.id] < pr.hitCd)) continue;
      if (pr.box) { if (Math.abs(e.x - pr.x) > pr.box.w / 2 + e.r || Math.abs(e.y - pr.y) > pr.box.h / 2 + e.r) continue; }
      else if (Math.abs(e.x - pr.x) > rr + e.r || Math.abs(e.y - pr.y) > rr + e.r) continue;
      pr.hits[e.id] = G.time;
      const kb = pr.kb || (pr.type === 'slash' || pr.type === 'whip' ? 90 : 40), a = Math.atan2(e.y - p.y, e.x - p.x);
      damageEnemy(e, pr.dmg, Math.cos(a) * kb, Math.sin(a) * kb, pr.elem);
      if (pr.slow) e.slow = Math.max(e.slow, pr.slow);
      if (!pr.pierce && !pr.box && pr.type !== 'slash') { pr.life = 0; break; }
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0 || pr.delay > 0);
}
function explode(x, y, dmg, r, quiet, elem = 'fire') {
  addFx('explosion', 'boom', x, y); if (!quiet) { G.shake = Math.max(G.shake, 0.3); SFX.boom(); }
  for (const e of G.enemies) if (!e.dead && dist(e, { x, y }) < r + e.r) { const a = Math.atan2(e.y - y, e.x - x); damageEnemy(e, dmg, Math.cos(a) * 120, Math.sin(a) * 120, elem); }
}
function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player; if (p.inv > 0) return;
  if (G.mods.guardCd && p.guard <= 0) { p.guard = G.mods.guardCd; p.inv = 0.6; addText('GUARD!', p.x, p.y - 16, '#2ce8f5'); addFx('levelup', 'burst', p.x, p.y, { follow: true }); SFX.guard(); return; }
  p.hp -= dmg; p.inv = 0.8; p.anim = 'hurt'; p.at = 0; G.shake = 0.2; SFX.hurt();
  if (G.mods.quickstep) p.haste = G.mods.quickstep;
  if (fromX != null) { const dx = p.x - fromX, dy = p.y - fromY, dd = Math.hypot(dx, dy) || 1; const nx = p.x + dx / dd * 10, ny = p.y + dy / dd * 10; if (!footBlocked(nx, ny)) { p.x = nx; p.y = ny; } }
  if (p.hp <= 0) {
    if (G.mods.revives > 0) {   // shrine revive: back on your feet once, enemies thrown back
      G.mods.revives--; p.hp = p.maxHp; p.inv = 2.5; G.shake = 0.5; banner('REVIVED!', '#63c74d'); SFX.levelup();
      addFx('levelup', 'burst', p.x, p.y, { follow: true }); addFx('explosion', 'boom', p.x, p.y);
      for (const o of G.enemies) { const od = dist(o, p) || 1; if (od < 90 && !o.boss) { o.kx += (o.x - p.x) / od * 260; o.ky += (o.y - p.y) / od * 260; } }
    } else { p.hp = 0; gameOver(); addFx('poof', 'poof', p.x, p.y); }
  }
}

// ------------------------------------------------------------ update
function moveDir() {
  let mx = 0, my = 0;
  if (keys['arrowleft'] || keys['a']) mx -= 1; if (keys['arrowright'] || keys['d']) mx += 1;
  if (keys['arrowup'] || keys['w']) my -= 1; if (keys['arrowdown'] || keys['s']) my += 1;
  if (touch) { const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy); if (d > 6) { mx = dx / Math.max(d, 24); my = dy / Math.max(d, 24); } }
  if (G.bot) { const b = botDir(); mx = b.x; my = b.y; }
  return { mx, my };
}
function botDir() {   // debug autopilot: score 16 headings by predicted clearance, gems, walls and the quest goal
  const p = G.player, M = G.map, b = G.bot, look = 40;
  const near = G.enemies.filter(e => dist(e, p) < 170).map(e => { const d = dist(e, p) || 1; return { x: e.x + (p.x - e.x) / d * e.speed * 0.5, y: e.y + (p.y - e.y) / d * e.speed * 0.5, boss: e.boss }; });
  let gem = null, gd = 120;
  for (const pk of G.pickups) if (pk.kind.startsWith('gem') || pk.kind === 'heart' || pk.kind === 'chest') { const d = dist(pk, p); if (d < gd) { gd = d; gem = pk; } }
  const goal = G.time > b.goAt ? { x: M.mark.x * TS + 8, y: M.mark.y * TS + 8 } : null;
  let best = null, bs = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), qx = p.x + dx * look, qy = p.y + dy * look;
    let sc = 0, minD = 200;
    for (const e of near) { const d = Math.hypot(e.x - qx, e.y - qy); if (d < minD) minD = d; if (e.boss && d < 60) sc -= 60 - d; }
    sc += Math.min(minD, 90);
    if (footBlocked(qx, qy) || footBlocked(p.x + dx * 12, p.y + dy * 12)) sc -= 200;
    if (qx < 60 || qx > M.pw - 60 || qy < 60 || qy > M.ph - 60) sc -= 80;
    if (gem) sc += ((gem.x - p.x) * dx + (gem.y - p.y) * dy) / Math.max(1, gd) * 18;
    if (goal) { const d = Math.hypot(goal.x - p.x, goal.y - p.y) || 1; sc += ((goal.x - p.x) * dx + (goal.y - p.y) * dy) / d * 30; }
    if (b.last) sc += (b.last.x * dx + b.last.y * dy) * 10;
    if (near.length && near.length < 10 && p.hp > 2) { const e = near[0]; const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; sc += ((e.x - p.x) * dx + (e.y - p.y) * dy) / d * 14; }
    if (sc > bs) { bs = sc; best = { x: dx, y: dy }; }
  }
  b.last = best || { x: 1, y: 0 }; return b.last;
}
function update(dt) {
  G.frame++;
  if (G.state === 'clear') { G.clearT += dt; return; }
  if (G.state !== 'play') return;
  G.time += dt;
  const p = G.player, M = G.map;
  if (G.clearAt && G.time >= G.clearAt) { questClear(); return; }
  if (G.pendingLevels > 0 && G.time > 0.6) { G.pendingLevels--; levelUp(); return; }   // growth stat
  // movement with terrain collision (slide along walls)
  const { mx: mx0, my: my0 } = moveDir(); let mx = mx0, my = my0;
  let ml = Math.hypot(mx, my);
  if (ml > 1) { mx /= ml; my /= ml; ml = 1; }
  if (ml > 0.01) {
    const sp = p.speed * (p.haste > 0 ? 1.45 : 1), nx = p.x + mx * sp * dt, ny = p.y + my * sp * dt;
    if (!footBlocked(nx, p.y)) p.x = nx; if (!footBlocked(p.x, ny)) p.y = ny;
    p.face = { x: mx / ml, y: my / ml };
    if (Math.abs(mx) > 0.05) p.flip = mx < 0;
    if (p.anim === 'idle') { p.anim = 'walk'; p.at = 0; }
  } else if (p.anim === 'walk') { p.anim = 'idle'; p.at = 0; }
  p.x = clamp(p.x, 24, M.pw - 24); p.y = clamp(p.y, 24, M.ph - 24);
  p.at += dt * 1000; p.inv = Math.max(0, p.inv - dt); p.haste = Math.max(0, p.haste - dt); p.guard = Math.max(0, p.guard - dt);
  if (p.anim === 'hurt' && p.inv < 0.5) { p.anim = ml > 0.01 ? 'walk' : 'idle'; }
  G.freeze = Math.max(0, G.freeze - dt);
  updateSpawns(dt); updateWeapons(dt); updateProjectiles(dt);
  if (G.state !== 'play') return;
  // enemies
  const grid = new Map();
  for (const e of G.enemies) { if (e.dead) continue; const k = ((e.x / 16) | 0) + ',' + ((e.y / 16) | 0); let c = grid.get(k); if (!c) { c = []; grid.set(k, c); } c.push(e); }
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = ETYPES[e.type]; e.flash = Math.max(0, e.flash - dt);
    const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1;
    if (G.freeze > 0 && !e.boss) { if (dd < e.r + 5) hurtPlayer(e.dmg, e.x, e.y); continue; }
    e.at += dt * 1000; e.slow = Math.max(0, e.slow - dt);
    const spd = e.speed * (e.slow > 0 ? 0.5 : 1);
    let vx = dx / dd * spd, vy = dy / dd * spd;
    if (d.still) { vx = vy = 0; }
    if (d.hop) { const ph = (e.at % 500) / 500; const f = ph < 0.5 ? (d.hopMul || 1.8) : 0.2; vx *= f; vy *= f; }
    if (d.wobble) { e.wob += dt * 6; vx += Math.cos(e.wob) * 30; vy += Math.sin(e.wob * 1.3) * 30; }
    if (d.zigzag) { e.wob += dt * 4; const s = Math.sin(e.wob) * spd * 1.2; vx += -dy / dd * s; vy += dx / dd * s; }
    if (d.charger) {   // spiny: wind up (flash + target ring where the roll ends), lock the aim, then roll
      e.charge -= dt;
      if (e.aim) {
        e.aimT -= dt; vx = vy = 0;
        if (e.aimT <= 0) { e.aim = null; e.charge = 1.3; SFX.shoot(); }
      } else {
        if (e.charge <= 0) {
          if (dd < 220) { e.vx = dx / dd * spd * 2.4; e.vy = dy / dd * spd * 2.4; e.aim = { x: e.x + e.vx * 0.5, y: e.y + e.vy * 0.5 }; e.aimT = 0.4; e.flash = 0.4; e.flip = dx < 0; beep(240, 0.1, 'square', 0.03, 260); }
          else e.charge = 1.3;
        }
        const f = e.charge > 0.8 ? 1 : 0.15; vx = e.vx * f; vy = e.vy * f;
      }
    }
    if (d.hover) {   // storm cloud: hang above and to the side, then drop a bolt where you stand
      const gx = p.x + e.side * 40, gy = p.y - 46, gd = Math.hypot(gx - e.x, gy - e.y) || 1;
      vx = (gx - e.x) / gd * Math.min(spd, gd * 3); vy = (gy - e.y) / gd * Math.min(spd, gd * 3);
      e.cd1 -= dt;
      if (e.cd1 <= 0 && e.tele <= 0 && dd < 110) { e.tele = 0.7; e.bolt = { x: p.x, y: p.y }; }
      if (e.tele > 0) { e.tele -= dt; vx *= 0.2; vy *= 0.2; if (e.tele <= 0) { e.cd1 = 3.5; G.bolts.push({ x: e.bolt.x, y: e.bolt.y, t: 0, dmg: e.dmg }); addFx('lightning', 'strike', e.bolt.x, e.bolt.y - 10); beep(1200, 0.12, 'square', 0.04, -900); } }
    }
    if (e.boss) bossBrain(e, dt, dx, dy, dd);
    if (e.rush > 0) { e.rush -= dt; vx = e.vx; vy = e.vy; }
    if (e.wind > 0) { e.wind -= dt; vx = vy = 0; }
    // separation
    const gx = (e.x / 16) | 0, gy = (e.y / 16) | 0; let sx = 0, sy = 0;
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const cell = grid.get((gx + ox) + ',' + (gy + oy)); if (!cell) continue;
      for (const o of cell) { if (o === e) continue; const ddx = e.x - o.x, ddy = e.y - o.y, dl = Math.hypot(ddx, ddy) || 0.01, min = e.r + o.r; if (dl < min) { sx += ddx / dl * (min - dl); sy += ddy / dl * (min - dl); } }
    }
    const nx = e.x + (vx + e.kx) * dt + sx * 0.5, ny = e.y + (vy + e.ky) * dt + sy * 0.5;
    if (d.fly || e.boss) { e.x = nx; e.y = ny; }
    else {   // ground enemies walk around terrain: blocked axis -> slide, both blocked -> sidestep
      const bx = solidAt(nx, e.y + 3), by = solidAt(e.x, ny + 3);
      if (!bx) e.x = nx; if (!by) e.y = ny;
      if (bx && by) { const px2 = e.x + -dy / dd * spd * dt * e.side, py2 = e.y + dx / dd * spd * dt * e.side; if (!solidAt(px2, py2 + 3)) { e.x = px2; e.y = py2; } else e.side = -e.side; }
    }
    e.x = clamp(e.x, 20, M.pw - 20); e.y = clamp(e.y, 20, M.ph - 20);
    e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt);
    e.flip = vx < -1 ? true : vx > 1 ? false : e.flip;
    if (dd < e.r + 5) hurtPlayer(e.dmg, e.x, e.y);
    if (dd > 560 && !e.boss) { const f = freeSpot(p.x - dx / dd * 300, p.y - dy / dd * 300); e.x = f.x; e.y = f.y; }
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  // storm bolts land a moment after the flash
  for (const b of G.bolts) { b.t += dt; if (!b.hit && b.t > 0.05) { b.hit = true; if (dist(b, p) < 14) hurtPlayer(b.dmg, null); } }
  G.bolts = G.bolts.filter(b => b.t < 0.3);
  // pickups
  for (const pk of G.pickups) {
    pk.t += dt; const dd = dist(pk, p) || 0.01;
    const isGem = pk.kind.startsWith('gem'), still = pk.kind === 'chest';
    if (isGem && (pk.pull || dd < p.magnet)) pk.pull = true;
    if (pk.pull || (!isGem && !still && dd < 22)) { const sp = 260 + pk.t * 200; pk.x += (p.x - pk.x) / dd * Math.min(sp * dt, dd); pk.y += (p.y - pk.y) / dd * Math.min(sp * dt, dd); }
    if (dd < (still ? 12 : 8)) {
      pk.got = true; SFX.pickup();
      if (isGem) gainXp(pk.v);
      else if (pk.kind === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 1); addText('+HP', p.x, p.y - 14, '#e43b44'); }
      else if (pk.kind === 'coin') { G.coins++; gainXp(3); addText('+COIN', p.x, p.y - 14, '#fee761'); }
      else if (pk.kind === 'acorn') { G.acorns++; addText('+ACORN', p.x, p.y - 14, '#b86f50'); }
      else if (pk.kind === 'magnet') { for (const o of G.pickups) if (o.kind.startsWith('gem')) o.pull = true; addText('MAGNET!', p.x, p.y - 14, '#2ce8f5'); }
      else if (pk.kind === 'clock') { G.freeze = 4; addText('FREEZE!', p.x, p.y - 14, '#2ce8f5'); SFX.freeze(); }
      else if (pk.kind === 'bomb_crate') { explode(p.x, p.y, Math.max(10, Math.round(30 * G.mods.dmg)), 70); addText('KABOOM!', p.x, p.y - 14, '#f77622'); }
      else if (pk.kind === 'chest') { addText('TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += 3; G.choices = rollChoices(); G.sel = 0; G.state = 'levelup'; SFX.levelup(); addFx('levelup', 'burst', pk.x, pk.y); }
    }
  }
  G.pickups = G.pickups.filter(pk => !pk.got);
  // fx & texts
  for (const f of G.fx) { f.t += dt * 1000; if (f.follow) { f.x = p.x; f.y = p.y; } }
  G.fx = G.fx.filter(f => !sheets[f.sheet].done(f.anim, f.t));
  for (const t of G.texts) { t.t += dt; t.y -= 22 * dt; }
  G.texts = G.texts.filter(t => t.t < 0.7);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt);
}
// Boss signature moves. King: spore bursts of shroomps, faster when hurt. Spook: blinks next to you and calls ghosts.
// Knight: winds up, then charges; calls skeletons.
function bossBrain(e, dt, dx, dy, dd) {
  e.cd1 -= dt; e.cd2 -= dt;
  if (e.type === 'king_shroomp') {
    if (e.hp < e.maxHp * 0.5) e.speed = Math.max(e.speed, ETYPES.king_shroomp.speed * 1.6 * (e.enraged ? 1.3 : 1));
    if (e.cd1 <= 0) { e.cd1 = 7; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; const s = spawnEnemy('shroomp', e.x + Math.cos(a) * 22, e.y + Math.sin(a) * 22); s.kx = Math.cos(a) * 120; s.ky = Math.sin(a) * 120; } addFx('poof', 'poof', e.x, e.y - 8); addText('SPORES!', e.x, e.y - 22, '#b55088'); }
  } else if (e.type === 'grand_spook') {
    if (e.cd1 <= 0) { e.cd1 = 5; const a = rnd(0, 6.283), f = freeSpot(G.player.x + Math.cos(a) * 64, G.player.y + Math.sin(a) * 64); addFx('poof', 'poof', e.x, e.y); e.x = f.x; e.y = f.y; addFx('poof', 'poof', e.x, e.y); e.flash = 0.15; }
    if (e.cd2 <= 0) { e.cd2 = 9; for (let i = 0; i < 3; i++) spawnEnemy('ghost', e.x + rnd(-20, 20), e.y + rnd(-16, 16)); addText('BOO!', e.x, e.y - 22, '#c0cbdc'); }
  } else if (e.type === 'bone_knight') {
    if (e.cd1 <= 0 && !e.wind && !e.rush) { e.cd1 = 4.5; e.wind = 0.6; e.flash = 0.6; addText('!', e.x, e.y - 24, '#e43b44'); }
    if (e.wind > 0 && e.wind - dt <= 0) { e.rush = 0.7; e.vx = dx / dd * 230; e.vy = dy / dd * 230; }
    if (e.cd2 <= 0) { e.cd2 = 12; for (let i = 0; i < 3; i++) spawnEnemy('skeleton', e.x + rnd(-20, 20), e.y + rnd(-16, 16)); addText('RISE!', e.x, e.y - 22, '#c0cbdc'); }
  }
}
function gainXp(v) {
  G.xp += v * G.player.xpMul;
  if (G.xp >= G.xpNext) { G.xp -= G.xpNext; levelUp(); }
}

// ------------------------------------------------------------ render (run)
function drawMap(camx, camy, list) {
  const M = G.map, S = M.stage, TG = sheets[S.tiles], TP = sheets.tiles_pond, TW = sheets.water, TD = sheets[S.decoSheet];
  const x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS) - 1), x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS) + 1);
  const wf = TW.frame('flow', G.time * 1000);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * M.tw + tx, px = tx * TS - camx, py = ty * TS - camy, gs = M.gsheet[i];
    if (gs === 0) ctx.drawImage(TG.img, M.ground[i] * 16, 0, 16, 16, px, py, 16, 16);
    else if (gs === 1) ctx.drawImage(TP.img, M.ground[i] * 16, 0, 16, 16, px, py, 16, 16);
    else ctx.drawImage(TW.img, wf * 16, 0, 16, 16, px, py, 16, 16);
    if (M.deco[i] >= 0) ctx.drawImage(TD.img, M.deco[i] * 16, 0, 16, 16, px, py, 16, 16);
    if (M.prop[i]) { const pd = PROP_DEFS[PROP_LIST[M.prop[i] - 1]]; list.push({ y: ty * TS + 14, prop: pd, x: tx * TS + 8, ty }); }
  }
}
function drawProp(it) {
  const pd = it.prop, s = sheets[pd.s];
  if (pd.big) s.drawFrame(s.anim(pd.a).from, it.x, it.ty * TS - 8);
  else s.draw(pd.a, G.time * 1000, it.x, it.ty * TS + 8);
}
function render() {
  const p = G.player, M = G.map;
  let camx = Math.round(clamp(p.x - W / 2, 0, M.pw - W)), camy = Math.round(clamp(p.y - H / 2 + 6, 0, M.ph - H));
  if (G.shake > 0) { camx += irnd(-2, 2); camy += irnd(-2, 2); }
  ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, H);
  const list = [];
  drawMap(camx, camy, list);
  ctx.save(); ctx.translate(-camx, -camy);
  const sh = sheets.shadow;
  for (const e of G.enemies) { const d = ETYPES[e.type]; if (e.boss) sh.draw('idle', 0, e.x, e.y + 14, { scale: 2 }); else sh.draw('idle', 0, e.x, e.y + (d.fly ? 10 : 7), { alpha: d.fly ? 0.5 : 1 }); }
  if (G.state !== 'over') sh.draw('idle', 0, p.x, p.y + 7);
  for (const pk of G.pickups) if (pk.kind === 'chest') sh.draw('idle', 0, pk.x, pk.y + 6);
  for (const e of G.enemies) list.push({ y: e.y, e });
  if (G.state !== 'over') list.push({ y: p.y, player: true });
  for (const pk of G.pickups) list.push({ y: pk.kind === 'chest' ? pk.y + 6 : pk.y - 1000, pk });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.prop) drawProp(it);
    else if (it.e) {
      const e = it.e, d = ETYPES[e.type], s = sheets[e.type];
      const bob = d.fly ? Math.sin(e.at / 150) * 2 : 0, frozen = G.freeze > 0 && !e.boss;
      if (e.tele > 0) s.drawFrame(s.anim('walk').to, e.x, e.y + bob, { flip: e.flip, alpha: d.alpha });
      else s.draw('walk', frozen ? 0 : e.at, e.x, e.y - (e.boss ? 4 : 0) + bob, { flip: e.flip, white: e.flash > 0, alpha: frozen ? 0.7 : d.alpha });
      if (e.slow > 0 || frozen) { ctx.fillStyle = 'rgba(44,232,245,0.35)'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 6, 12, 12); }
      if (e.boss) { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(e.x) - 17, Math.round(e.y) + 14, 34, 4); ctx.fillStyle = e.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(Math.round(e.x) - 16, Math.round(e.y) + 15, Math.max(0, Math.round(32 * e.hp / e.maxHp)), 2); }
    } else if (it.player) {
      const vis = p.inv <= 0 || (G.frame % 6) < 3;
      if (vis) sheets[G.hero.sheet].draw(p.anim, p.at, p.x, p.y, { flip: p.flip });
      if (G.mods.guardCd && p.guard <= 0) sheets.ui_glyph.draw('star', 0, p.x + 7, p.y - 9);
    } else if (it.pk) {
      const pk = it.pk, s = sheets[pk.kind];
      const by = pk.kind === 'chest' ? 0 : Math.sin(pk.t * 5) * 1.5;
      s.draw(pk.kind === 'chest' ? 'closed' : s.first.name, pk.t * 1000, pk.x, pk.y + by);
    }
  }
  for (const pr of G.projectiles) {
    if (pr.delay > 0) continue;
    const s = sheets[pr.type];
    if (pr.type === 'slash') s.draw('swing', pr.t * 1000, pr.x, pr.y, { rot: pr.rot, scale: pr.scale });
    else if (pr.type === 'whip') s.draw('swing', pr.t * 1000, pr.x, pr.y, { flip: pr.flip, scale: pr.scale });
    else if (pr.type === 'fireball' || pr.type === 'ice_shard') s.draw('fly', pr.t * 1000, pr.x, pr.y, { rot: pr.rot });
    else if (pr.type === 'lightning') s.draw('strike', pr.t * 1000, pr.x, pr.y);
    else s.draw(s.first.name, pr.t * 1000, pr.x, pr.y);
  }
  if (G.starPos) for (let i = 0; i < G.starPos.length; i++) sheets.star.draw('fly', G.frame * 16 + i * 100, G.starPos[i].x, G.starPos[i].y);
  if (G.bookPos) for (let i = 0; i < G.bookPos.length; i++) sheets.holy_book.draw('idle', G.frame * 16 + i * 100, G.bookPos[i].x, G.bookPos[i].y);
  for (const e of G.enemies) if (e.tele > 0) { ctx.strokeStyle = 'rgba(254,231,52,0.8)'; ctx.beginPath(); ctx.arc(e.bolt.x, e.bolt.y, 10 + Math.sin(G.time * 30) * 2, 0, 6.283); ctx.stroke(); }
  for (const e of G.enemies) if (e.aim) {   // charge telegraph: dashed path + pulsing ring where the roll ends
    const k = 1 - e.aimT / 0.4, ax = Math.round(e.aim.x), ay = Math.round(e.aim.y);
    ctx.strokeStyle = 'rgba(228,59,68,' + (0.7 + k * 0.3) + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(Math.round(e.x), Math.round(e.y) + 3); ctx.lineTo(ax, ay + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax, ay + 3, 12 - k * 5, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(228,59,68,' + (0.3 + k * 0.5) + ')'; ctx.beginPath(); ctx.arc(ax, ay + 3, 3, 0, 6.283); ctx.fill();
  }
  for (const f of G.fx) sheets[f.sheet].draw(f.anim, f.t, f.x, f.y);
  for (const t of G.texts) text(t.str, Math.round(t.x), Math.round(t.y), t.color, 8, 'center');
  ctx.restore();
  if (M.stage.tint) { ctx.fillStyle = M.stage.tint; ctx.fillRect(0, 0, W, H); }
  if (G.night) { ctx.fillStyle = 'rgba(20,16,70,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (G.questT < 60) { ctx.fillStyle = `rgba(60,20,80,${(60 - G.questT) / 60 * 0.3})`; ctx.fillRect(0, 0, W, H); }
  drawHud();
  if (G.state === 'levelup') drawLevelUp();
  if (G.state === 'map') drawMapOverlay();
  if (G.state === 'pause') { dim(); text('PAUSED', W / 2, H / 2 - 12, '#fee761', 16, 'center'); text('P TO RESUME   M FOR THE MAP', W / 2, H / 2 + 14, '#c0cbdc', 8, 'center'); text('Q TO GIVE UP AND WALK BACK TO THE VILLAGE', W / 2, H / 2 + 30, '#8b9bb4', 6, 'center'); }
  if (G.state === 'over') drawOver();
  if (G.state === 'clear') drawClear();
  if (touch && G.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 24, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(d, 24);
    ctx.beginPath(); ctx.arc(touch.ox + dx / d * l, touch.oy + dy / d * l, 8, 0, 6.283); ctx.fill();
  }
}
function iconFrame(name) { return name === 'slash' || name === 'lightning' ? 1 : 0; }
function drawIcon(name, x, y, scale) {   // weapon / passive icon centred at x,y, scaled to roughly `scale` * 16px
  const s = sheets[name], f = iconFrame(name), w = name === 'whip' ? 32 : s.w;
  s.drawFrame(f, x, y, { scale: (scale || 1) * (w >= 24 ? 0.65 : w === 8 ? 1.6 : 1) });
}
function drawHud() {
  const p = G.player, hs = sheets.ui_heart, M = G.map;
  for (let i = 0; i < p.maxHp / 2; i++) { const v = p.hp - i * 2; hs.draw(v >= 2 ? 'full' : v === 1 ? 'half' : 'empty', 0, 10 + i * 10, 12); }
  const bs = sheets.ui_bar, bx = 6, by = 20, bw = 120;
  bs.draw('left', 0, bx + 4, by + 4); for (let x = bx + 8; x < bx + bw - 8; x += 8) bs.draw('mid', 0, x + 4, by + 4); bs.draw('right', 0, bx + bw - 4, by + 4);
  const fw = Math.round((bw - 4) * clamp(G.xp / G.xpNext, 0, 1));
  if (fw > 0) { ctx.fillStyle = '#2ce8f5'; ctx.fillRect(bx + 2, by + 2, fw, 1); ctx.fillStyle = '#0099db'; ctx.fillRect(bx + 2, by + 3, fw, 2); ctx.fillStyle = '#124e89'; ctx.fillRect(bx + 2, by + 5, fw, 1); }
  text('LV ' + G.level, bx + bw + 6, by, '#fee761');
  // quest clock (counts down), run clock, kills, coins, acorns
  const qc = G.night ? '#b55088' : G.questT < 60 ? '#e43b44' : '#fee761';
  sheets.ui_icons.draw('clock', 0, W / 2 - 34, 12); text(G.night ? 'NIGHT' : fmtTime(G.questT), W / 2 - 26, 8, qc, 10);
  text(fmtTime(G.time), W / 2 - 26, 20, '#c0cbdc', 6);
  sheets.ui_icons.draw('skull', 0, W - 60, 12); text(String(G.kills), W - 52, 8, '#ffffff');
  sheets.coin.drawFrame(0, W - 60, 24); text(String(G.coins), W - 52, 20, '#fee761');
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 36); text(String(G.acorns), W - 52, 32, '#b86f50');
  // Zelda-style screen grid: where you are, where the waystone is
  const cw = 7, chh = 5, gx = 6, gy = 32;
  ctx.fillStyle = 'rgba(24,20,37,0.7)'; ctx.fillRect(gx - 1, gy - 1, M.cols * cw + 2, M.rows * chh + 2);
  for (let sy = 0; sy < M.rows; sy++) for (let sx = 0; sx < M.cols; sx++) { ctx.fillStyle = '#3a4466'; ctx.fillRect(gx + sx * cw, gy + sy * chh, cw - 1, chh - 1); }
  const psx = Math.floor(p.x / TS / SCR_W), psy = Math.floor(p.y / TS / SCR_H), msx = Math.floor(M.mark.x / SCR_W), msy = Math.floor(M.mark.y / SCR_H);
  ctx.fillStyle = G.bossesUp ? '#b55088' : '#e43b44'; ctx.fillRect(gx + msx * cw + 1, gy + msy * chh + 1, cw - 3, chh - 3);
  if ((G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#63c74d'; ctx.fillRect(gx + psx * cw, gy + psy * chh, cw - 1, chh - 1); }
  text('M', gx + M.cols * cw + 4, gy + 6, '#8b9bb4', 6);
  // weapon slots (left) and passives (right)
  let i = 0;
  for (const k in G.weapons) {
    const x = 6 + i * 22, y = H - 28;
    drawPanel(x, y, 22, 22, false); drawIcon(WEAPONS[k].icon, x + 11, y + 11);
    text(String(G.weapons[k]), x + 18, y + 14, G.weapons[k] >= 5 ? '#2ce8f5' : '#fee761', 6); i++;
  }
  let j = 0;
  for (const k in G.passives) {
    const x = W - 28 - j * 22, y = H - 28;
    drawPanel(x, y, 22, 22, false); drawIcon(PASSIVES[k].icon, x + 11, y + 11);
    if (G.passives[k] > 1) text(String(G.passives[k]), x + 18, y + 14, '#fee761', 6); j++;
  }
  const bosses = G.enemies.filter(e => e.boss);
  bosses.forEach((b, n) => { text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, 30 + n * 14, b.enraged ? '#b55088' : '#e43b44', 6, 'center'); ctx.fillStyle = '#181425'; ctx.fillRect(W / 2 - 61, 38 + n * 14, 122, 6); ctx.fillStyle = b.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(W / 2 - 60, 39 + n * 14, Math.max(0, Math.round(120 * b.hp / b.maxHp)), 4); });
  if (G.banner) { ctx.save(); ctx.globalAlpha = Math.min(1, G.banner.t * 2); text(G.banner.msg, W / 2, 72, G.banner.color, 10, 'center'); ctx.restore(); }
  if (G.time < 6 && !G.bossesUp) text(`QUEST: ${G.stage.quest.toUpperCase()}  -  M: MAP`, W / 2, 56, '#fee761', 6, 'center');
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
}
function drawMapOverlay() {
  dim(0.8);
  const M = G.map, p = G.player, sc = Math.min(2, Math.floor(280 / M.tw)) || 1, mw = M.tw * sc, mh = M.th * sc, ox = Math.round(W / 2 - mw / 2), oy = 44;
  text(M.stage.name, W / 2, 10, '#fee761', 10, 'center');
  text(G.stage.quest.toUpperCase(), W / 2, 26, '#c0cbdc', 6, 'center');
  ctx.fillStyle = '#181425'; ctx.fillRect(ox - 2, oy - 2, mw + 4, mh + 4);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, ox, oy, mw, mh);
  ctx.strokeStyle = 'rgba(24,20,37,0.5)'; ctx.lineWidth = 1;
  for (let sx = 1; sx < M.cols; sx++) { ctx.beginPath(); ctx.moveTo(ox + sx * SCR_W * sc + 0.5, oy); ctx.lineTo(ox + sx * SCR_W * sc + 0.5, oy + mh); ctx.stroke(); }
  for (let sy = 1; sy < M.rows; sy++) { ctx.beginPath(); ctx.moveTo(ox, oy + sy * SCR_H * sc + 0.5); ctx.lineTo(ox + mw, oy + sy * SCR_H * sc + 0.5); ctx.stroke(); }
  for (const pk of G.pickups) if (pk.kind === 'chest') sheets.chest.draw('closed', 0, ox + pk.x / TS * sc, oy + pk.y / TS * sc, { scale: 0.75 });
  sheets.waystone.draw('glow', G.frame * 16, ox + (M.mark.x + 0.5) * sc, oy + (M.mark.y - 0.5) * sc);
  for (const e of G.enemies) if (e.boss) sheets.ui_glyph.draw('cross', 0, ox + e.x / TS * sc, oy + e.y / TS * sc);
  if ((G.frame / 12 | 0) % 2 === 0) sheets.portrait.draw(G.hero.portrait, 0, ox + p.x / TS * sc, oy + p.y / TS * sc);
  const left = G.night ? 'NIGHT HAS FALLEN' : `${fmtTime(G.questT)} UNTIL NIGHTFALL`;
  text(left, W / 2, oy + mh + 8, G.night ? '#b55088' : '#fee761', 8, 'center');
  text(G.bossesUp ? 'THE BOSS IS AWAKE. FINISH IT.' : 'WALK UP TO THE WAYSTONE TO WAKE THE BOSS. FARM FIRST.', W / 2, oy + mh + 22, '#8b9bb4', 6, 'center');
  text('M / ESC: BACK', W / 2, H - 12, '#8b9bb4', 6, 'center');
}
function drawLevelUp() {
  dim();
  text('LEVEL UP!', W / 2, 30, '#fee761', 16, 'center');
  text('CHOOSE A POWER', W / 2, 50, '#c0cbdc', 8, 'center');
  for (let i = 0; i < 3; i++) {
    const c = G.choices[i], r = choiceRect(i), sel = i === G.sel;
    drawPanel(r.x, r.y, r.w, r.h, sel);
    const def = c.type === 'weapon' ? WEAPONS[c.key] : PASSIVES[c.key];
    const rarity = c.type === 'weapon' ? (c.lv === 0 ? 'epic' : c.lv === 4 ? 'legendary' : 'rare') : 'common';
    sheets.ui_slot.draw(rarity, 0, r.x + 24, r.y + 23, { scale: 2 });
    drawIcon(def.icon, r.x + 24, r.y + 23, 1.2);
    const tag = c.type === 'weapon' ? (c.lv === 0 ? 'NEW!' : c.lv === 4 ? 'MAX' : 'LV ' + (c.lv + 1)) : (c.lv === 0 || def.once ? '' : 'LV ' + (c.lv + 1));
    text(def.name.toUpperCase(), r.x + 50, r.y + 10, sel ? '#fee761' : '#ffffff');
    if (tag) text(tag, r.x + r.w - 12, r.y + 10, tag === 'NEW!' ? '#63c74d' : '#2ce8f5', 8, 'right');
    text(def.desc, r.x + 50, r.y + 26, '#c0cbdc', 6);
    if (c.type === 'weapon') { const el = ELEMENTS[def.elem || 'steel']; text(el.name, r.x + r.w - 12, r.y + 27, el.color, 6, 'right'); }
    if (sel) sheets.ui_cursor.draw('bounce', G.frame * 16, r.x - 8, r.y + 22);
  }
  text('1 2 3 / ARROWS + ENTER / TAP', W / 2, H - 28, '#8b9bb4', 6, 'center');
}
function drawOver() {
  dim();
  text('GAME OVER', W / 2, 52, '#e43b44', 20, 'center');
  text(`${G.stage.name}   SURVIVED ${fmtTime(G.time)}`, W / 2, 88, '#ffffff', 8, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}   COINS ${G.coins}`, W / 2, 104, '#fee761', 8, 'center');
  sheets[G.hero.sheet].drawFrame(6, W / 2, 140, { scale: 3 });
  sheets.acorn.draw('idle', G.time * 1000, W / 2 - 60, 172); text(`+${G.earned} ACORNS CARRIED HOME`, W / 2 - 50, 168, '#b86f50');
  const tips = ['THE SHRINE MAKES EVERY RUN A LITTLE STRONGER.', 'FARM THE FIRST MINUTES, THEN GO FOR THE WAYSTONE.', 'PRESS M FOR THE MAP. PLAN THE ROUTE BEFORE NIGHT.', 'CHESTS SIT IN THE FAR CORNERS OF EVERY LAND.', 'ONE-RUN BOOSTS FROM BRANN AND MORREL ARE CHEAP INSURANCE.', 'BEASTS FEAR DIFFERENT THINGS. THE NOTICE BOARD REMEMBERS WHAT YOU LEARN.'];
  text(tips[META.runs % tips.length], W / 2, 190, '#8b9bb4', 6, 'center');
  G.notes.forEach((n, i) => text(n, W / 2, 204 + i * 10, '#63c74d', 6, 'center'));
  if ((G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE VILLAGE', W / 2, 240, '#c0cbdc', 8, 'center');
}
function drawClear() {
  dim(Math.min(0.75, G.clearT * 0.5));
  if (G.clearT < 0.6) return;
  text('QUEST COMPLETE!', W / 2, 44, '#fee761', 18, 'center');
  text(`${G.stage.name} IN ${fmtTime(G.time)}`, W / 2, 76, '#ffffff', 8, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}`, W / 2, 92, '#c0cbdc', 8, 'center');
  sheets.shadow.draw('idle', 0, W / 2, 138, { scale: 3 }); sheets[G.hero.sheet].draw('walk', G.clearT * 1000, W / 2, 124, { scale: 3 });
  sheets.acorn.draw('idle', G.clearT * 1000, W / 2 - 84, 162); text(`+${G.earned} ACORNS  (QUEST BONUS ${G.bonus})`, W / 2 - 74, 158, '#b86f50');
  G.notes.forEach((n, i) => text(n, W / 2, 180 + i * 10, '#63c74d', 6, 'center'));
  if (G.clearT > 1 && (G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE VILLAGE', W / 2, 240, '#c0cbdc', 8, 'center');
}
// title screen
const title = { t: 0, parade: [] };
function renderTitle(dt) {
  title.t += dt;
  drawTitleWorld(Math.round(title.t * 20), 0);
  dim();
  if (title.parade.length === 0) { ['shroomp', 'slime', 'bat', 'ghost', 'skeleton', 'spiny', 'crab', 'beetle', 'imp'].forEach((n, i) => title.parade.push({ n, x: 300 + i * 36, at: i * 137 })); }
  for (const e of title.parade) {
    e.x -= dt * 24; e.at += dt * 1000; if (e.x < -20) e.x = W + 60;
    sheets.shadow.draw('idle', 0, e.x, 214);
    sheets[e.n].draw('walk', e.at, e.x, 207 + (ETYPES[e.n].fly ? Math.sin(e.at / 150) * 2 : 0), { flip: true, alpha: ETYPES[e.n].alpha });
  }
  sheets.shadow.draw('idle', 0, 120, 216, { scale: 2 });
  sheets.hero.draw('walk', title.t * 1000, 120, 200, { scale: 2 });
  sheets.king_shroomp.draw('walk', title.t * 1000, W - 60, 190, { flip: true });
  sheets.ui_logo.draw('logo', 0, W / 2, 62, { scale: 3 });
  sheets.star.draw('fly', title.t * 1000, W / 2 - 160, 62); sheets.star.draw('fly', title.t * 1000 + 100, W / 2 + 160, 62);
  text('1.0', W / 2 + 150, 92, '#c0cbdc', 8, 'center');
  if ((title.t * 2 | 0) % 2 === 0) text('PRESS ENTER OR TAP TO VISIT THE VILLAGE', W / 2, 126, '#c0cbdc', 8, 'center');
  text('WASD / ARROWS TO MOVE  -  WEAPONS FIRE ON THEIR OWN  -  M FOR THE MAP', W / 2, 148, '#8b9bb4', 6, 'center');
  text('REACH THE WAYSTONE BEFORE NIGHTFALL. SLAY WHAT WAITS. BRING ACORNS HOME.', W / 2, 160, '#8b9bb4', 6, 'center');
}


// ------------------------------------------------------------ village hub (screen before a run)
// One 480x270 screen, no camera. Static ground is baked once into HUB.ground; buildings, props,
// villagers and the hero are y-sorted every frame. Talkers stand in front of their door and play
// `talk` while their menu is open. Layout mirrors tools/mockup_village.lua.
const HUB = { p: null, ground: null, solids: [], props: [], talkers: [], walkers: [], menu: null, near: null, t: 0 };
const BUILDING_Y = 16;
const HUB_BUILDINGS = [   // x = left edge; the door is at x + 16, the keeper stands at x + 20
  { name: 'hero_hall', x: 24, npc: 'npc_greta', who: 'GRETA', menu: 'hall', title: 'HALL OF HEROES', line: 'Pick your champion. Each hero grows on their own: clear a land with one and they learn a new trick.' },
  { name: 'smithy', x: 92, npc: 'npc_brann', who: 'BRANN', menu: 'shop', shop: 'smithy', title: 'THE SMITHY', line: 'Tempered steel for your next run. It will not last past one, mind.' },
  { name: 'tavern', x: 160, npc: 'npc_marta', who: 'MARTA', menu: 'records', title: 'THE TAVERN', line: 'Sit down, hero. Every death is a story here, and the village loves a story.' },
  { name: 'apothecary', x: 236, npc: 'npc_morrel', who: 'MORREL', menu: 'shop', shop: 'apothecary', title: 'THE APOTHECARY', line: 'Brews and tonics! One dose lasts one run. Do not drink two.' },
  { name: 'library', x: 304, npc: 'npc_elwin', who: 'ELWIN', menu: 'unlocks', title: 'THE LIBRARY', line: 'Knowledge costs acorns. Everything worth knowing does.' },
  { name: 'shrine', x: 372, npc: 'npc_sera', who: 'SERA', menu: 'shrine', title: 'SHRINE OF THE MEADOW', line: 'Offer acorns and grow stronger. The meadow deepens each blessing only for those who have cleared its lands.' },
];
function hubInit() {
  if (HUB.ground) return;
  HUB.p = { x: 200, y: 140, flip: false, anim: 'idle', at: 0 };
  const gc = document.createElement('canvas'); gc.width = W; gc.height = 272; const g = gc.getContext('2d');
  const T = sheets.tiles, V = sheets.tiles_village;
  const tile = (S, name, tx, ty) => g.drawImage(S.img, S.anims[name].from * 16, 0, 16, 16, tx * 16, ty * 16, 16, 16);
  const inSq = (tx, ty) => tx >= 1 && tx <= 28 && ty >= 3 && ty <= 13;
  for (let ty = 0; ty < 17; ty++) for (let tx = 0; tx < 30; tx++) {
    const r = hash(tx, ty, 21); tile(T, r < 0.12 ? 'grass3' : r < 0.4 ? 'grass2' : 'grass1', tx, ty);
    if (!inSq(tx, ty)) continue;
    const n = !inSq(tx, ty - 1), e = !inSq(tx + 1, ty), s = !inSq(tx, ty + 1), w = !inSq(tx - 1, ty);
    let name = hash(tx, ty, 22) < 0.14 ? 'cobble3' : hash(tx, ty, 23) < 0.4 ? 'cobble2' : 'cobble1';
    if (n && w) name = 'street_nw'; else if (n && e) name = 'street_ne'; else if (s && w) name = 'street_sw'; else if (s && e) name = 'street_se';
    else if (n) name = 'street_n'; else if (s) name = 'street_s'; else if (w) name = 'street_w'; else if (e) name = 'street_e';
    else if ((tx >= 13 && tx <= 16 && ty >= 6 && ty <= 9) || (tx >= 13 && tx <= 16 && ty >= 11 && ty <= 12)) name = 'plaza';
    tile(V, name, tx, ty);
  }
  for (const [tx, ty] of [[0, 2], [29, 2], [0, 14], [29, 14], [0, 8], [29, 8], [12, 14], [13, 14], [16, 14], [17, 14]]) tile(V, 'flowerbed', tx, ty);
  HUB.ground = gc;
  const solid = (x, y, w, h) => HUB.solids.push({ x, y, w, h });
  const prop = (name, x, y, o = {}) => { HUB.props.push(Object.assign({ name, x, y, sheet: 'tiles_village', anim: name }, o)); if (!o.noSolid) solid(x - 7, y - 1, 14, 9); };
  for (const b of HUB_BUILDINGS) solid(b.x, BUILDING_Y + 4, 32, 28);
  prop('lamp_post', 72, 80, { sheet: 'lamp_post', anim: 'glow', noSolid: true }); solid(69, 90, 6, 6);
  prop('lamp_post', 408, 80, { sheet: 'lamp_post', anim: 'glow', noSolid: true }); solid(405, 90, 6, 6);
  prop('lamp_post', 140, 200, { sheet: 'lamp_post', anim: 'glow', noSolid: true }); solid(137, 210, 6, 6);
  prop('lamp_post', 340, 200, { sheet: 'lamp_post', anim: 'glow', noSolid: true }); solid(337, 210, 6, 6);
  prop('fountain', 240, 128, { noSolid: true }); solid(232, 122, 16, 14);
  prop('bench', 216, 152); prop('bench', 264, 152);
  prop('anvil', 130, 60); prop('barrel', 146, 82); prop('notice_board', 152, 100);
  prop('banner_green', 214, 58, { noSolid: true }); solid(211, 60, 6, 6);
  prop('pot_plant', 232, 66); prop('pot_plant', 276, 66);
  prop('crate', 346, 70); prop('sack', 358, 82);
  prop('banner_red', 84, 98, { noSolid: true }); solid(81, 100, 6, 6);
  prop('banner_blue', 396, 98, { noSolid: true }); solid(393, 100, 6, 6);
  prop('dummy', 120, 176); prop('dummy', 136, 186);
  prop('crate_apples', 36, 190);
  prop('hay_bale', 232, 244);
  for (let tx = 16; tx <= 21; tx++) prop('hedge', tx * 16 + 8, 248, { noSolid: true });
  for (let tx = 22; tx <= 26; tx++) prop('stone_wall', tx * 16 + 8, 248, { noSolid: true });
  prop('stone_wall_end', 27 * 16 + 8, 248, { noSolid: true }); solid(256, 244, 192, 10);
  prop('bush', 142, 36, { sheet: 'tiles' }); prop('rock', 286, 36, { sheet: 'tiles' });
  prop('market_stall', 40, 166, { sheet: 'market_stall', anim: 'idle', big: true, noSolid: true }); solid(24, 160, 32, 22);
  prop('well', 416, 166, { sheet: 'well', anim: 'idle', big: true, noSolid: true }); solid(400, 160, 32, 22);
  prop('portal', 240, 192, { sheet: 'portal', anim: 'idle', big: true, noSolid: true }); solid(226, 186, 28, 20);
  prop('cart', 200, 244, { sheet: 'cart', anim: 'idle', big: true, noSolid: true }); solid(184, 240, 32, 12);
  prop('windmill', 448, 18, { sheet: 'windmill', anim: 'spin', big: true, noSolid: true }); solid(432, 20, 32, 14);
  prop('tree', 12, 254, { sheet: 'tree', anim: 'tree', big: true, noSolid: true }); solid(4, 258, 16, 10);
  prop('tree', 470, 250, { sheet: 'tree', anim: 'tree', big: true, noSolid: true }); solid(462, 254, 16, 12);
  for (const b of HUB_BUILDINGS) HUB.talkers.push(Object.assign({ x: b.x + 20, y: 58, at: rnd(0, 1000) }, b));
  HUB.talkers.push({ npc: 'npc_ollo', who: 'OLLO', x: 72, y: 180, at: 0, menu: 'talk', title: 'MARKET STALL', line: 'Acorns fall from beasts, from coins, from every minute you last and from every quest you finish. Bring me stories.' });
  HUB.talkers.push({ npc: 'npc_bo', who: 'BO', x: 286, y: 246, at: 300, menu: 'talk', title: 'THE FARM CART', line: 'Died again? So did my uncle, thrice, before he ever saw the waystone. Mind the hay.' });
  HUB.talkers.push({ portal: true, who: 'PORTAL', x: 240, y: 224, menu: 'portal', title: 'THE PORTAL', line: 'Choose a land. Reach its waystone before nightfall, slay what waits, and come home.' });
  HUB.talkers.push({ board: true, who: 'NOTICE BOARD', x: 152, y: 112, menu: 'bestiary', title: 'BESTIARY', line: 'Every beast the village has met is pinned here. Hit them with everything you have and learn what they fear.' });
  const tam = { npc: 'npc_tam', x: 150, y: 168, dir: 1, minX: 130, maxX: 350, at: 0, wait: 0, anim: 'walk', flip: false };
  HUB.walkers.push(tam, { npc: 'dog', x: 130, y: 172, follow: tam, at: 200, anim: 'idle', flip: false });
  HUB.walkers.push({ npc: 'chicken', x: 50, y: 238, tx: 50, ty: 238, wait: 1, at: 0, anim: 'idle', flip: false, box: [40, 110, 230, 258] });
  HUB.walkers.push({ npc: 'chicken', x: 90, y: 252, tx: 90, ty: 252, wait: 2, at: 400, anim: 'idle', flip: true, box: [40, 110, 230, 258] });
}
function hubBlocked(x, y) {
  if (x < 8 || x > W - 8 || y < 12 || y > H - 6) return true;
  for (const s of HUB.solids) if (x + 4 > s.x && x - 4 < s.x + s.w && y + 7 > s.y && y + 1 < s.y + s.h) return true;
  return false;
}
function updateHub(dt) {
  HUB.t += dt; const p = HUB.p;
  if (touch) touch.t += dt;
  let mx = 0, my = 0;
  if (!HUB.menu) {
    if (keys['arrowleft'] || keys['a']) mx -= 1; if (keys['arrowright'] || keys['d']) mx += 1;
    if (keys['arrowup'] || keys['w']) my -= 1; if (keys['arrowdown'] || keys['s']) my += 1;
    if (touch) { const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy); if (d > 6) { mx = dx / Math.max(d, 24); my = dy / Math.max(d, 24); } }
  }
  let ml = Math.hypot(mx, my); if (ml > 1) { mx /= ml; my /= ml; ml = 1; }
  if (ml > 0.01) {
    const sp = 64 * dt, nx = p.x + mx * sp, ny = p.y + my * sp;
    if (!hubBlocked(nx, p.y)) p.x = nx; if (!hubBlocked(p.x, ny)) p.y = ny;
    if (Math.abs(mx) > 0.05) p.flip = mx < 0;
    if (p.anim !== 'walk') { p.anim = 'walk'; p.at = 0; }
  } else if (p.anim !== 'idle') { p.anim = 'idle'; p.at = 0; }
  p.at += dt * 1000;
  let best = null, bd = 24;
  for (const t of HUB.talkers) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < bd) { bd = d; best = t; } }
  HUB.near = best;
  for (const t of HUB.talkers) t.at += dt * 1000;
  for (const w of HUB.walkers) {
    w.at += dt * 1000;
    if (w.minX != null) {
      if (w.wait > 0) { w.wait -= dt; w.anim = 'idle'; if (w.wait <= 0) { w.dir = -w.dir; w.flip = w.dir < 0; } }
      else { w.x += w.dir * 26 * dt; w.anim = 'walk'; if (w.x > w.maxX || w.x < w.minX) { w.x = clamp(w.x, w.minX, w.maxX); w.wait = 1.4; } }
    } else if (w.follow) {
      const f = w.follow, gx = f.x - f.dir * 16, gy = f.y + 4, d = Math.hypot(gx - w.x, gy - w.y);
      if (d > 3) { w.x += (gx - w.x) / d * Math.min(d, 40 * dt); w.y += (gy - w.y) / d * Math.min(d, 40 * dt); w.anim = 'walk'; w.flip = gx < w.x; }
      else w.anim = 'idle';
    } else {
      const d = Math.hypot(w.tx - w.x, w.ty - w.y);
      if (d > 1) { w.x += (w.tx - w.x) / d * Math.min(d, 18 * dt); w.y += (w.ty - w.y) / d * Math.min(d, 18 * dt); w.anim = 'walk'; w.flip = w.tx < w.x; }
      else { w.anim = 'idle'; w.wait -= dt; if (w.wait <= 0) { w.wait = rnd(1, 3); w.tx = rnd(w.box[0], w.box[1]); w.ty = rnd(w.box[2], w.box[3]); } }
    }
  }
}
function hubInteract() {
  const t = HUB.near; if (!t) return;
  HUB.menu = { kind: t.menu, t, sel: 0, msg: null };
  if (t.menu === 'hall') HUB.menu.sel = Math.max(0, HERO_ORDER.indexOf(META.hero));
  if (t.menu === 'portal') HUB.menu.sel = Math.max(0, STAGE_ORDER.indexOf(META.stage));
  if (t.menu === 'bestiary') HUB.menu.sel = Math.max(0, ENEMY_ORDER.findIndex(k => beast(k).met));
  t.at = 0; SFX.select();
}
function closeMenu() { if (HUB.menu) { HUB.menu.t.at = 0; HUB.menu = null; SFX.select(); } }
function say(msg, bad) { HUB.menu.msg = { text: msg, bad: !!bad, t: 2.4 }; if (bad) SFX.hit(); else SFX.pickup(); }
function spend(cost) { if (META.acorns < cost) { say('NOT ENOUGH ACORNS. THE MEADOW IS FULL OF THEM.', true); return false; } META.acorns -= cost; return true; }
function menuItems(m) {
  const items = [];
  if (m.kind === 'shrine') for (const k of STAT_ORDER) {
    const d = STATS[k], lv = statLv(k), cap = statCap(k), maxed = lv >= d.max, capped = lv >= cap;
    items.push({ key: k, name: d.name, desc: d.desc, lv, max: d.max, cap, maxed, capped, req: d.req || 0, cost: maxed ? 0 : d.cost * (lv + 1), icon: (x, y) => sheets.ui_stat.draw(k, 0, x, y, { scale: 2 }) });
  } else if (m.kind === 'shop') for (const it of SHOPS[m.t.shop]) {
    items.push(Object.assign({}, it, { owned: META.boosts[it.key] || 0, icon: (x, y) => drawIcon(it.icon, x, y) }));
  } else if (m.kind === 'unlocks') for (const u of UNLOCKS) {
    const owned = !!META.unlocks[u.key], gated = (u.req || 0) > clearedStages();
    items.push(Object.assign({ owned, gated, icon: (x, y) => { const s = sheets[u.weapon]; s.drawFrame(iconFrame(u.weapon), x, y, { alpha: owned ? 1 : 0.5 }); } }, u));
  }
  return items;
}
function menuCols(n) { return n > 6 ? 2 : 1; }
function menuRect() { return { x: 32, y: 16, w: 416, h: 196 }; }
function rowRect(i, n) {
  const r = menuRect(), cols = menuCols(n), rows = Math.ceil(n / cols), colW = (r.w - 16) / cols, col = Math.floor(i / rows), row = i % rows;
  return { x: r.x + 8 + col * colW, y: r.y + 26 + row * 26, w: colW - 4, h: 24 };
}
function heroCard(i) { const cx = 240 + (i - 1) * 120; return { x: cx - 50, y: 34, w: 100, h: 150, cx }; }
function menuConfirm() {
  const m = HUB.menu, items = menuItems(m), it = items[m.sel];
  if (m.kind === 'shrine') {
    if (it.maxed) return say(`${it.name.toUpperCase()} IS ALREADY AT ITS PEAK.`, true);
    if (it.capped) return say(it.cap === 0 ? `CLEAR ${it.req} LAND${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CLEAR ANOTHER LAND TO DEEPEN ${it.name.toUpperCase()}.`, true);
    if (!spend(it.cost)) return;
    META.stats[it.key] = it.lv + 1; saveMeta(); say(`THE MEADOW ANSWERS. ${it.name.toUpperCase()} IS NOW LV ${it.lv + 1}.`);
  } else if (m.kind === 'shop') {
    if (it.owned >= 3) return say('YOU CAN ONLY CARRY THREE OF THOSE.', true);
    if (!spend(it.cost)) return;
    META.boosts[it.key] = it.owned + 1; saveMeta(); say(`${it.name.toUpperCase()} PACKED. IT IS USED UP ON YOUR NEXT RUN.`);
  } else if (m.kind === 'unlocks') {
    if (it.owned) return say('YOU HAVE READ THAT ONE ALREADY.', true);
    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} LANDS ARE CLEARED.`, true);
    if (!spend(it.cost)) return;
    META.unlocks[it.key] = true; saveMeta(); say(`${it.name.toUpperCase()} JOINS THE POWER POOL.`);
  } else if (m.kind === 'hall') {
    const k = HERO_ORDER[m.sel];
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);
    META.hero = k; saveMeta(); say(`${HEROES[k].name.toUpperCase()} STEPS FORWARD. GOOD CHOICE.`);
  } else if (m.kind === 'portal') {
    const k = STAGE_ORDER[m.sel];
    if (!stageOpen(k)) return say(`CLEAR ${STAGES[STAGES[k].req].name} FIRST.`, true);
    HUB.menu = null; startRun(k);
  }
  else closeMenu();
}
function menuMove(d, axis) {
  const m = HUB.menu;
  if (m.kind === 'hall') { if (axis === 'x') { m.sel = (m.sel + d + 3) % 3; SFX.select(); } return; }
  if (m.kind === 'portal') { if (axis === 'x') { m.sel = (m.sel + d + 4) % 4; SFX.select(); } return; }
  if (m.kind === 'bestiary') { const n = ENEMY_ORDER.length, c = BEAST_COLS; m.sel = axis === 'x' ? (m.sel + d + n) % n : clamp(m.sel + d * c, 0, n - 1); SFX.select(); return; }
  if (m.kind !== 'shrine' && m.kind !== 'shop' && m.kind !== 'unlocks') return;
  const n = menuItems(m).length, rows = Math.ceil(n / menuCols(n));
  if (axis === 'x') { if (menuCols(n) === 1) return; m.sel = (m.sel + d * rows + n) % n; } else m.sel = (m.sel + d + n) % n;
  SFX.select();
}
function hubPress(k) {
  const m = HUB.menu;
  if (!m) { if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') hubInteract(); return; }
  if (k === 'Escape' || k === 'Backspace' || k === 'q' || k === 'Q') return closeMenu();
  if (k === 'ArrowUp' || k === 'w' || k === 'W') menuMove(-1, 'y');
  else if (k === 'ArrowDown' || k === 's' || k === 'S') menuMove(1, 'y');
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') menuMove(-1, 'x');
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') menuMove(1, 'x');
  else if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') menuConfirm();
}
function menuClick(p) {
  const m = HUB.menu, r = menuRect(), inside = (q) => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h;
  if (!inside(r) && !(p.y >= 216 && p.y < 264)) return closeMenu();
  if (m.kind === 'hall') { for (let i = 0; i < 3; i++) if (inside(heroCard(i))) { if (m.sel === i) menuConfirm(); else { m.sel = i; SFX.select(); } return; } return; }
  if (m.kind === 'portal') { if (p.x < W / 2 - 100) return menuMove(-1, 'x'); if (p.x > W / 2 + 100) return menuMove(1, 'x'); return menuConfirm(); }
  if (m.kind === 'bestiary') { for (let i = 0; i < ENEMY_ORDER.length; i++) { const c = beastCell(i); if (inside({ x: c.x - 16, y: c.y - 16, w: 32, h: 32 })) { m.sel = i; SFX.select(); return; } } return; }
  const items = menuItems(m);
  if (items.length) { for (let i = 0; i < items.length; i++) if (inside(rowRect(i, items.length))) { if (m.sel === i) menuConfirm(); else { m.sel = i; SFX.select(); } return; } return; }
  menuConfirm();
}
function acornTag(x, y, n, color = '#fee761', align = 'left') {
  const str = String(n), tw = str.length * 8 + 12;
  const x0 = align === 'right' ? x - tw : x;
  sheets.acorn.draw('idle', HUB.t * 1000, x0 + 4, y + 4); text(str, x0 + 12, y, color);
}
function renderHub(dt) {
  updateHub(dt);
  const p = HUB.p, m = HUB.menu;
  ctx.fillStyle = '#3e8948'; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(HUB.ground, 0, 0);
  const list = [];
  for (const b of HUB_BUILDINGS) list.push({ y: BUILDING_Y + 32, draw: () => sheets[b.name].draw('idle', HUB.t * 1000, b.x + 16, BUILDING_Y + 16) });
  for (const pr of HUB.props) {
    const s = sheets[pr.sheet], half = s.h / 2;
    list.push({ y: pr.y + half - (pr.sheet === 'tree' ? 6 : 0), draw: () => s.draw(pr.anim, HUB.t * 1000, pr.x, pr.y) });
  }
  const sh = sheets.shadow;
  const npc = (n, x, y, anim, at, flip) => { sh.draw('idle', 0, x, y + 7); list.push({ y: y + 8, draw: () => sheets[n].draw(anim, at, x, y, { flip }) }); };
  for (const t of HUB.talkers) if (t.npc) npc(t.npc, t.x, t.y, m && m.t === t ? 'talk' : 'idle', t.at, p.x < t.x - 2);
  for (const w of HUB.walkers) npc(w.npc, w.x, w.y, w.anim, w.at, w.flip);
  npc(HEROES[META.hero].sheet, p.x, p.y, p.anim, p.at, p.flip);
  list.sort((a, b) => a.y - b.y);
  for (const it of list) it.draw();
  for (const t of HUB.talkers) {
    if (m) break;
    const bx = t.x + 7, by = t.y - (t.portal ? 26 : t.board ? 24 : 16);
    if (t === HUB.near) sheets.ui_bubble.draw(t.portal ? 'alert' : 'dots', 0, bx, by + Math.round(Math.sin(HUB.t * 5)));
    else if (!t.portal && canAffordAt(t) && (HUB.t * 2 | 0) % 3 === 0) sheets.ui_bubble.draw('coin', 0, bx, by);
  }
  const hd = HEROES[META.hero], rank = masteryRank(META.hero);
  drawPanel(4, 4, 24, 24, false); sheets.portrait.draw(hd.portrait, 0, 16, 16); text(hd.name.toUpperCase(), 32, 8, '#fee761');
  for (let i = 0; i < 4; i++) sheets.ui_glyph.draw(i < rank ? 'star' : 'star_empty', 0, 36 + i * 9, 22);
  text(`RUNS ${META.runs}  LANDS ${clearedStages()}/4`, 76, 18, '#c0cbdc', 6);
  acornTag(W - 6, 8, META.acorns, '#fee761', 'right');
  if (!m) {
    const n = HUB.near, hint = n ? (n.portal ? 'ENTER: CHOOSE A LAND' : n.board ? 'ENTER: READ THE BESTIARY' : `ENTER: TALK TO ${n.who}`) : 'WALK UP TO A VILLAGER  -  ENTER TO TALK';
    text(hint, W / 2, H - 9, n ? '#fee761' : '#c0cbdc', 6, 'center');
  } else drawMenu(m, dt);
}
function canAffordAt(t) {
  if (t.menu === 'shrine') return STAT_ORDER.some(k => statLv(k) < statCap(k) && META.acorns >= STATS[k].cost * (statLv(k) + 1));
  if (t.menu === 'shop') return SHOPS[t.shop].some(it => (META.boosts[it.key] || 0) < 3 && META.acorns >= it.cost);
  if (t.menu === 'unlocks') return UNLOCKS.some(u => !META.unlocks[u.key] && (u.req || 0) <= clearedStages() && META.acorns >= u.cost);
  return false;
}
function drawMenu(m, dt) {
  dim();
  const r = menuRect(), t = m.t;
  drawPanel(r.x, r.y, r.w, r.h, false);
  text(t.title, r.x + 8, r.y + 7, '#fee761'); acornTag(r.x + r.w - 8, r.y + 7, META.acorns, '#fee761', 'right');
  let help = 'ARROWS  ENTER: BUY  ESC: LEAVE';
  if (m.kind === 'hall') { drawHall(m); help = 'LEFT / RIGHT  ENTER: CHOOSE  ESC: LEAVE'; }
  else if (m.kind === 'records') { drawRecords(); help = 'ENTER / ESC: LEAVE'; }
  else if (m.kind === 'portal') { drawPortalMenu(m); help = 'LEFT / RIGHT: LAND  ENTER: GO  ESC: NOT YET'; }
  else if (m.kind === 'bestiary') { drawBestiary(m); help = 'ARROWS: BEAST  ESC: LEAVE'; }
  else if (m.kind === 'talk') { help = 'ENTER / ESC: LEAVE'; sheets[t.npc].draw('talk', t.at, W / 2, 110, { scale: 4 }); }
  else drawList(m);
  text(help, W / 2, r.y + r.h - 12, '#8b9bb4', 6, 'center');
  drawPanel9('ui_panel_gold', 'wood', 32, 216, 416, 48);
  if (t.npc) sheets[t.npc].draw('talk', t.at, 56, 240, { scale: 2 });
  else if (t.board) sheets.tiles_village.draw('notice_board', 0, 56, 240, { scale: 2 });
  else sheets.portal.draw('idle', HUB.t * 1000, 56, 240);
  if (m.msg) { m.msg.t -= dt; if (m.msg.t <= 0) m.msg = null; }
  const line = m.msg ? m.msg.text : t.line, color = m.msg ? (m.msg.bad ? '#e43b44' : '#63c74d') : '#c0cbdc';
  text(t.who, 80, 223, '#fee761');
  wrap(line, 60).slice(0, 2).forEach((l, i) => text(l, 80, 236 + i * 10, color, 6));
}
function drawList(m) {
  const items = menuItems(m), n = items.length;
  for (let i = 0; i < n; i++) {
    const it = items[i], r = rowRect(i, n), sel = i === m.sel, afford = META.acorns >= it.cost;
    drawPanel(r.x, r.y, r.w, r.h, sel);
    it.icon(r.x + 13, r.y + 12);
    text(it.name.toUpperCase(), r.x + 26, r.y + 4, sel ? '#fee761' : '#ffffff');
    text(it.desc.toUpperCase(), r.x + 26, r.y + 15, '#c0cbdc', 6);
    const rx = r.x + r.w - 6;
    if (m.kind === 'shrine') {
      for (let l = 0; l < it.max; l++) sheets.ui_pip.draw(l < it.lv ? (it.maxed ? 'max' : 'full') : 'empty', 0, rx - 40 - (it.max - l) * 9 + 4, r.y + 8, { alpha: l < it.cap || l < it.lv ? 1 : 0.35 });
      if (it.maxed) text('MAX', rx, r.y + 4, '#2ce8f5', 8, 'right');
      else if (it.capped) sheets.ui_lock.draw('locked', 0, rx - 8, r.y + 12);
      else acornTag(rx, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    } else if (m.kind === 'shop') {
      if (it.owned) text(`PACKED x${it.owned}`, rx - 44, r.y + 4, '#63c74d', 6, 'right');
      acornTag(rx, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    } else {
      sheets.ui_lock.draw(it.owned ? 'open' : 'locked', 0, rx - 8, r.y + 12);
      if (it.owned) sheets.ui_glyph.draw('check', 0, rx - 26, r.y + 8);
      else if (it.gated) text(`${it.req} LANDS`, rx - 18, r.y + 4, '#8b9bb4', 6, 'right');
      else acornTag(rx - 18, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    }
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, r.x - 6, r.y + 12);
  }
}
function drawHall(m) {
  for (let i = 0; i < 3; i++) {
    const k = HERO_ORDER[i], hd = HEROES[k], c = heroCard(i), sel = i === m.sel, open = heroOpen(k), rank = masteryRank(k);
    drawPanel(c.x, c.y, c.w, c.h, sel);
    drawPanel9('ui_panel_gold', META.hero === k ? 'gold' : 'wood', c.cx - 22, c.y + 6, 44, 44);
    sheets.portrait.draw(open ? hd.portrait : 'locked', 0, c.cx, c.y + 28, { scale: 2 });
    if (!open) sheets.ui_lock.draw('locked', 0, c.cx, c.y + 32);
    text(open ? hd.name.toUpperCase() : '???', c.cx, c.y + 54, sel ? '#fee761' : '#ffffff', 8, 'center');
    if (open) {
      const hearts = hd.hp / 2;
      for (let h = 0; h < hearts; h++) sheets.ui_heart.draw('full', 0, c.cx - (hearts - 1) * 5 + h * 10, c.y + 66);
      text(`SPEED ${hd.speed}`, c.cx, c.y + 74, '#c0cbdc', 6, 'center');
      text(hd.trait, c.cx, c.y + 82, '#fee761', 5, 'center');
      const wn = WEAPONS[hd.weapon].name.toUpperCase(), wx = c.cx - wn.length * 3 - 8;
      drawIcon(hd.weapon, wx, c.y + 94, 0.75); text(wn, wx + 8, c.y + 91, '#c0cbdc', 6);
      text(hd.passiveName, c.cx, c.y + 102, '#2ce8f5', 6, 'center');
      wrap(hd.passiveDesc.toUpperCase(), 17).slice(0, 3).forEach((l, j) => text(l, c.cx, c.y + 110 + j * 6, '#8b9bb4', 5, 'center'));
      for (let s = 0; s < 4; s++) sheets.ui_glyph.draw(s < rank ? 'star' : 'star_empty', 0, c.cx - 13 + s * 9, c.y + 129);
      const nxt = rank < 4 ? (rank === 1 ? hd.perk : rank === 3 ? hd.perk2 : rank === 0 ? WEAPONS[hd.exclusive].name.toUpperCase() : MASTERY[rank]) : 'MASTERED';
      text(rank < 4 ? 'NEXT: ' + nxt : nxt, c.cx, c.y + 135, '#63c74d', 5, 'center');
      if (META.hero === k) { sheets.ui_glyph.draw('check', 0, c.cx - 20, c.y + 148); text('CHOSEN', c.cx - 13, c.y + 144, '#63c74d', 6); }
    } else { text('A LEGEND SO FAR', c.cx, c.y + 80, '#8b9bb4', 6, 'center'); wrap(hd.unlock.text, 16).forEach((l, j) => text(l, c.cx, c.y + 96 + j * 9, '#fee761', 6, 'center')); }
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, c.x - 6, c.y + 60);
  }
  const sk = HERO_ORDER[m.sel];
  if (heroOpen(sk)) { sheets.shadow.draw('idle', 0, 51, 132, { scale: 2 }); sheets[HEROES[sk].sheet].draw('walk', HUB.t * 1000, 51, 116, { scale: 2 }); }
  else sheets.ui_lock.draw('locked', 0, 51, 116, { scale: 2 });
  text('STARS = LANDS CLEARED WITH THAT HERO. EACH STAR TEACHES THEM SOMETHING NEW.', W / 2, 188, '#8b9bb4', 5, 'center');
}
function drawRecords() {
  const b = META.best;
  const rows = [['RUNS / DEATHS', `${META.runs} / ${META.deaths}`], ['LONGEST RUN', fmtTime(b.time)], ['MOST KILLS', String(b.kills)], ['TOTAL KILLS', String(META.kills)], ['ACORNS EARNED', String(META.earned)]];
  rows.forEach((r, i) => { text(r[0], 130, 40 + i * 16, '#c0cbdc'); text(r[1], 330, 40 + i * 16, '#fee761', 8, 'right'); });
  STAGE_ORDER.forEach((k, i) => {
    const st = META.stages[k], y = 128 + i * 14;
    text(STAGES[k].name, 130, y, stageOpen(k) ? '#ffffff' : '#8b9bb4', 6);
    text(st ? `CLEARED x${st.clears}  BEST ${fmtTime(st.best)}` : stageOpen(k) ? 'NOT YET CLEARED' : 'UNKNOWN LAND', 330, y, st ? '#63c74d' : '#8b9bb4', 6, 'right');
  });
  sheets.npc_marta.draw('idle', HUB.t * 1000, 80, 100, { scale: 3 });
  sheets.chicken.draw('idle', HUB.t * 1000, 400, 150, { scale: 2 });
  text(META.runs ? (META.deaths > META.runs / 2 ? 'DYING IS HOW THE VILLAGE LEARNS.' : 'TO THE NEXT ONE!') : 'NO STORIES YET. GO MAKE SOME!', 240, 190, '#8b9bb4', 6, 'center');
}
// Bestiary: a grid of every beast (silhouettes until met), details below. Weaknesses show as ? until you have
// actually hit that beast with the element, so the first run into a new land still has to find out the hard way.
const BEAST_COLS = 7;
function beastCell(i) { return { x: 240 + (i % BEAST_COLS - 3) * 36, y: 58 + Math.floor(i / BEAST_COLS) * 34 }; }
function drawBestiary(m) {
  const met = ENEMY_ORDER.filter(k => beast(k).met).length;
  text(`${met} / ${ENEMY_ORDER.length} MET`, W / 2, 34, '#8b9bb4', 6, 'center');
  ENEMY_ORDER.forEach((k, i) => {
    const c = beastCell(i), b = beast(k), d = ETYPES[k], sel = i === m.sel, s = sheets[k];
    drawPanel(c.x - 16, c.y - 16, 32, 32, sel);
    if (b.met) { sheets.shadow.draw('idle', 0, c.x, c.y + 7, { scale: d.boss ? 1.3 : 1 }); s.draw('walk', HUB.t * 1000 + i * 90, c.x, c.y - (d.boss ? 2 : 0), { alpha: d.alpha, scale: d.boss ? 0.75 : 1 }); }
    else s.drawFrame(0, c.x, c.y, { white: true, alpha: 0.22, scale: d.boss ? 0.75 : 1 });
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, c.x - 22, c.y);
  });
  const k = ENEMY_ORDER[m.sel], d = ETYPES[k], b = beast(k), y0 = 128;
  if (!b.met) { text('? ? ?', W / 2, y0 + 8, '#8b9bb4', 8, 'center'); text('YOU HAVE NOT MET THIS ONE YET.', W / 2, y0 + 24, '#8b9bb4', 6, 'center'); return; }
  const name = d.title || k.toUpperCase(), lands = beastLands(k).map(s => STAGES[s].name).join(', ');
  text(name, 60, y0, '#fee761', 8); if (d.boss) text('BOSS', 60 + name.length * 8 + 8, y0 + 1, '#e43b44', 6);
  text(lands || 'NOWHERE IN PARTICULAR', 60, y0 + 11, '#c0cbdc', 6);
  text(`HP ${d.hp}  SPEED ${d.speed}  DAMAGE ${d.dmg}  XP ${d.xp}`, 60, y0 + 21, '#c0cbdc', 6);
  wrap(d.about.toUpperCase(), 60).slice(0, 2).forEach((l, j) => text(l, 60, y0 + 31 + j * 8, '#8b9bb4', 6));
  const tag = (label, list, x) => {
    text(label, x, y0 + 50, '#8b9bb4', 6);
    if (!list || !list.length) { text('NOTHING', x + 44, y0 + 50, '#8b9bb4', 6); return; }
    let cx = x + 44;
    for (const el of list) { const known = b.known[el]; text(known ? ELEMENTS[el].name : '???', cx, y0 + 50, known ? ELEMENTS[el].color : '#8b9bb4', 6); cx += (known ? ELEMENTS[el].name.length : 3) * 6 + 8; }
  };
  tag('WEAK', d.weak, 60); tag('SHRUGS', d.resist, 250);
  text(`SLAIN ${b.kills}`, 420, y0, b.kills ? '#63c74d' : '#8b9bb4', 6, 'right');
}
function drawPortalMenu(m) {
  const hd = HEROES[META.hero], k = STAGE_ORDER[m.sel], S = STAGES[k], open = stageOpen(k), st = META.stages[k];
  text(`${m.sel + 1} / 4`, W / 2, 34, '#8b9bb4', 6, 'center');
  sheets.ui_glyph.draw(m.sel > 0 ? 'arrow_sel' : 'arrow', 0, W / 2 - 150, 60, { flip: true, scale: 2 }); sheets.ui_glyph.draw(m.sel < 3 ? 'arrow_sel' : 'arrow', 0, W / 2 + 150, 60, { scale: 2 });
  text(open ? S.name : '? ? ?', W / 2, 46, open ? '#fee761' : '#8b9bb4', 12, 'center');
  if (open) {
    text(S.quest.toUpperCase(), W / 2, 64, '#c0cbdc', 6, 'center');
    S.bosses.forEach((b, i) => { const x = W / 2 + (i - (S.bosses.length - 1) / 2) * 44; sheets.shadow.draw('idle', 0, x, 104, { scale: 2 }); sheets[b].draw('walk', HUB.t * 1000, x, 90); });
    text(`${fmtTime(S.limit)} UNTIL NIGHTFALL`, W / 2, 122, '#c0cbdc', 6, 'center');
    text(`FIRST CLEAR +${S.bonus[0]} ACORNS   AGAIN +${S.bonus[1]}`, W / 2, 132, '#c0cbdc', 6, 'center');
    text(st ? `CLEARED x${st.clears}   BEST ${fmtTime(st.best)}` : 'NEVER CLEARED', W / 2, 144, st ? '#63c74d' : '#e43b44', 6, 'center');
  } else {
    sheets.ui_lock.draw('locked', 0, W / 2, 92, { scale: 2 });
    text(`CLEAR ${STAGES[S.req].name} TO OPEN THIS LAND`, W / 2, 124, '#e43b44', 6, 'center');
  }
  sheets.shadow.draw('idle', 0, 72, 100, { scale: 2 }); sheets[hd.sheet].draw('walk', HUB.t * 1000, 72, 84, { scale: 2 });
  text(hd.name.toUpperCase(), 72, 108, '#fee761', 5, 'center');
  const packed = [];
  for (const shop in SHOPS) for (const it of SHOPS[shop]) if (META.boosts[it.key]) packed.push(it.name.toUpperCase());
  text(packed.length ? 'PACKED: ' + packed.join(', ') : 'NOTHING PACKED. BRANN AND MORREL SELL RUN BOOSTS.', W / 2, 160, '#c0cbdc', 6, 'center');
  const blessed = STAT_ORDER.filter(k => statLv(k) > 0);
  let x = W / 2 - blessed.length * 10;
  for (const k of blessed) { sheets.ui_stat.draw(k, 0, x + 4, 180); text(String(statLv(k)), x + 10, 176, '#63c74d', 6); x += 20; }
  if (!blessed.length) text('NO BLESSINGS YET. SERA AT THE SHRINE HAS SOME.', W / 2, 176, '#8b9bb4', 6, 'center');
}

// ------------------------------------------------------------ main loop
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
  ctx.imageSmoothingEnabled = false;
  if (screen === 'title') renderTitle(dt);
  else if (screen === 'hub') renderHub(dt);
  else { if (G.fast) { for (let i = 0; i < 4 && G && screen === 'run'; i++) update(dt); } else update(dt); if (G && screen === 'run') render(); else if (screen === 'hub') renderHub(dt); }
  present();
  requestAnimationFrame(loop);
}
// Fullscreen fit: the visible canvas fills the viewport (letterboxed only for aspect), CSS-scaled from an integer
// upscale of the 480x270 backbuffer. Integer fit -> pixelated; fractional fit -> smooth-scale the integer upscale
// ("sharp bilinear"), which keeps pixels crisp without the shimmer of pixelated fractional scaling.
let scaleK = 1;
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H) || 1;
  const k = Math.min(8, Math.max(1, Math.ceil(s * (devicePixelRatio || 1) - 0.02)));   // integer upscale >= device pixels
  if (k !== scaleK || canvas.width !== W * k) { scaleK = k; canvas.width = W * k; canvas.height = H * k; }
  const integer = Math.abs(s - Math.round(s)) < 0.02;
  canvas.style.imageRendering = integer ? 'pixelated' : 'auto';
  canvas.style.width = Math.floor(W * s) + 'px'; canvas.style.height = Math.floor(H * s) + 'px';
  present();
}
function present() { cctx.imageSmoothingEnabled = false; cctx.drawImage(back, 0, 0, W * scaleK, H * scaleK); }
addEventListener("resize", fit); fit();
// fullscreen: [ ] button (top right, hides when the mouse is idle) or the F key; ESC / F leaves again
const fsBtn = document.getElementById('fs');
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  canvas.focus();
}
if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => { if (fsBtn) fsBtn.textContent = document.fullscreenElement ? '><' : '[ ]'; fit(); });
let idleT = 0;
function wake() { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 2500); }
addEventListener('pointermove', wake); addEventListener('pointerdown', wake); wake();
// debug: __MS.tick(n) advances n frames headless (auto-picks level-ups) so balance can be checked without the pane running
function tick(n, dt = 1 / 60) {
  for (let i = 0; i < n && G && screen === 'run'; i++) {
    if (G.state === 'levelup') { G.sel = Math.floor(Math.random() * 3); applyChoice(); }
    if (G.state === 'over' || G.state === 'clear') break;
    update(dt);
  }
  if (G && screen === 'run') render();
  return G ? { t: Math.floor(G.time), state: G.state, hp: G.player.hp, maxHp: G.player.maxHp, lv: G.level, kills: G.kills, enemies: G.enemies.length, weapons: G.weapons, passives: G.passives, night: G.night, bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned } : null;
}
function dbgRender() { if (screen === 'hub') renderHub(0.016); else if (screen === 'run' && G) render(); else renderTitle(0.016); present(); }
function dbgMenu(kind) { hubInit(); screen = 'hub'; G = null; const t = HUB.talkers.find(t => t.menu === kind); HUB.menu = { kind, t, sel: 0, msg: null }; if (kind === 'portal') HUB.menu.sel = STAGE_ORDER.indexOf(META.stage); dbgRender(); }
if (DBG) window.__MS = { tick, render: dbgRender, menu: dbgMenu, get G() { return G; }, META, STAGES, HEROES, WEAPONS, ETYPES, start: k => { hubInit(); startRun(k || 'meadow'); }, hub: () => backToHub(false), save: saveMeta, reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); } };
const fontReady = (document.fonts && document.fonts.load) ? document.fonts.load('8px "Press Start 2P"').catch(() => 0) : Promise.resolve();
Promise.all([loadAll(), Promise.race([fontReady, new Promise(r => setTimeout(r, 2500))])]).then(() => {
  document.getElementById('loading').hidden = true; canvas.focus(); requestAnimationFrame(loop);
});
})();
