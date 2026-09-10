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
// Passives. The first four use pickup sprites as icons; the rest reuse the shrine's 8x8 stat glyphs (`stat`).
// `max` defaults to MAX_PASSIVE_LV. A run holds at most MAX_PASSIVES different passives, so picks matter.
const PASSIVES = {
  heart: { name: 'Heart Container', desc: '+1 heart and heal one', icon: 'heart' },
  potion: { name: 'Red Potion', desc: 'Restore all hearts', icon: 'potion', once: true },
  magnet: { name: 'Big Magnet', desc: 'Gems come from farther', icon: 'magnet' },
  coin: { name: 'Lucky Coin', desc: '+20% experience', icon: 'coin' },
  might: { name: 'Whetstone', desc: '+12% weapon damage', stat: 'might' },
  area: { name: 'Candle', desc: '+12% weapon size', stat: 'area' },
  cooldown: { name: 'Hourglass', desc: '-8% weapon cooldown', stat: 'cooldown' },
  amount: { name: 'Duplicator', desc: '+1 projectile', stat: 'amount', max: 2 },
  haste: { name: 'Wing Boots', desc: '+8% move speed', stat: 'haste' },
  luck: { name: 'Clover', desc: 'Beasts drop more', stat: 'luck' },
};
const MAX_PASSIVE_LV = 3, MAX_PASSIVES = 4, BASE_WEAPON_SLOTS = 3;   // a 4th weapon slot is the shrine's Arsenal blessing
// Evolutions: a Lv 5 weapon plus its partner passive (any level) offers a legendary card that turns the weapon into
// something much bigger. Numbers are multipliers on the Lv 5 stats; flags are picked up by the weapon code.
// This is the first tier of "combinations that scale hard"; see docs/GAME_DESIGN.md section 6 for the plan.
const EVOS = {
  slash: { name: 'Comet Blade', desc: 'Three swings, one of them huge', with: 'might', dmg: 1.6, area: 1.2 },
  fireball: { name: 'Inferno', desc: 'Fireballs pierce and explode on hit', with: 'area', dmg: 1.3, boom: 26 },
  boomerang: { name: 'Gale Rangs', desc: 'More rangs that fly far longer', with: 'amount', dmg: 1.4, count: 2, life: 9 },
  star: { name: 'Nova Ring', desc: 'A wide, fast ring of stars', with: 'cooldown', dmg: 1.5, count: 3, radius: 1.3, spin: 1.7 },
  lightning: { name: 'Tempest', desc: 'More bolts, each one wider', with: 'haste', dmg: 1.3, count: 2, area: 1.8 },
  axe: { name: 'Executioner', desc: 'Axes twice as heavy', with: 'might', dmg: 2, count: 1 },
  bomb: { name: 'Cluster Bomb', desc: 'Every blast scatters three more', with: 'luck', dmg: 1.2, cluster: 3 },
  orb: { name: 'Gravity Orb', desc: 'Orbs drag beasts in and linger', with: 'magnet', dmg: 1.4, pull: 40, life: 6 },
  holy_book: { name: 'Testament', desc: 'More books, wider, shoves harder', with: 'coin', dmg: 1.5, count: 2, radius: 1.2, kb: 1.5 },
  hammer: { name: 'Titan Hammer', desc: 'Hits like a mountain', with: 'might', dmg: 1.8, count: 1, kb: 1.5 },
  whip: { name: 'Thorn Lash', desc: 'Both sides, longer, meaner', with: 'haste', dmg: 1.5, area: 1.4, both: true },
  ice_shard: { name: 'Blizzard', desc: 'Shards everywhere, beasts crawl', with: 'cooldown', dmg: 1.5, count: 2, slow: 3.5 },
};
// Element resonance: two or more weapons of one element wake a shared bonus. Frost and shock have a single weapon
// today, so their resonances are placeholders waiting for more weapons of that element.
const RESONANCE = {
  steel: { name: 'STEEL', desc: '12% crits for double damage' },
  fire: { name: 'FIRE', desc: 'Hits burn for 2s' },
  holy: { name: 'HOLY', desc: 'Every 25 kills heals half a heart' },
  frost: { name: 'FROST', desc: 'Every hit slows' },
  shock: { name: 'SHOCK', desc: 'Hits arc to a neighbour' },
};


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
const TSHEETS = ['mw_tiles', 'mw_tiles_village', 'mw_tiles_pond', 'mw_tiles_cliff', 'tiles_canopy', 'mw_tiles_farm', 'mw_tiles_stair', 'mw_tiles_desert', 'mw_water', 'mw_ground'];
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

// ---------------------------------------------------------------- props
// s / a = sprite and anim. anchor: 'base' stands the sprite on the bottom of its tile, 'tile'
// centres it. shadow = multiplier on the shared shadow sprite, 0 for anything with its own plinth.
// solid = [w, h] in tiles blocked, measured from the anchor tile.
const PROPS = {
  stone_rail: {s:'mw_stone_rail',a:'idle',anchor:'base',solid:[15,1]},
  timber_rail: {s:'mw_timber_rail',a:'idle',anchor:'base',solid:[13,1]},
  vault_pier: {s:'mw_ground',a:'forest',anchor:'tile',solid:[1,1],hidden:true},
  palace: {s:'mw_palace',a:'idle',anchor:'base',shadow:0},
  cloister: {s:'mw_cloister',a:'idle',anchor:'base',shadow:0},
  reed: {s:'lumenwild_details',a:'reeds',anchor:'tile',shadow:0},
  lily: {s:'lumenwild_details',a:'water_lily',anchor:'tile',shadow:0},
  flowers: {s:'lumenwild_details',a:'wildflowers',anchor:'tile',shadow:0},
  petals: {s:'lumenwild_details',a:'fallen_petals',anchor:'tile',shadow:0},
  fern: {s:'lw_props',a:'fern',anchor:'tile',shadow:0},
  pumpkin: {s:'lw_props',a:'pumpkin',anchor:'tile',shadow:0},
  _canopy: {s:'mw_canopy',a:'shade',anchor:'base',shadow:0},
  _wheat: {s:'lw_props',a:'wheat',anchor:'tile',shadow:0},
  oak: { s: 'tree', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  oak2: { s: 'tree_oak2', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  willow: { s: 'tree_willow', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  blossom: { s: 'tree_blossom', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  pine: { s: 'tree_pine', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  bush: { s: 'tiles', a: 'bush', anchor: 'tile', shadow: 1 },
  rock: { s: 'tiles', a: 'rock', anchor: 'tile', shadow: 1, solid: [1, 1] },
  sign: { s: 'tiles', a: 'sign', anchor: 'tile', shadow: 0.8 },
  menhir: { s: 'mw_ring_stone', a: 'idle', anchor: 'base', shadow: 1.2, solid: [1, 1] },
  lamp: { s: 'lamp_post', a: 'glow', anchor: 'base', shadow: 1 },
  well: { s: 'well', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1] },
  haystack: { s: 'tiles_village', a: 'hay_bale', anchor: 'tile', shadow: 1.2 },
  cart: { s: 'cart', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1] },
  fountain: { s: 'mw_court_fountain', a: 'idle', anchor: 'base', shadow: 0, solid: [3, 1] },
  statue: { s: 'tiles_village', a: 'dummy', anchor: 'tile', shadow: 1, solid: [1, 1] },
  barrel: { s: 'tiles_village', a: 'barrel', anchor: 'tile', shadow: 0.8 },
  crate: { s: 'tiles_village', a: 'crate', anchor: 'tile', shadow: 0.8 },
  sack: { s: 'tiles_village', a: 'sack', anchor: 'tile', shadow: 0.8 },
  anvil: { s: 'tiles_village', a: 'anvil', anchor: 'tile', shadow: 0.8 },
  bench: { s: 'tiles_village', a: 'bench', anchor: 'tile', shadow: 0.8 },
  duck: { s: 'chicken', a: 'idle', anchor: 'tile', shadow: 0.6 },
  board: { s: 'tiles_village', a: 'notice_board', anchor: 'tile', shadow: 1, menu: 'bestiary', who: 'NOTICE BOARD', title: 'BESTIARY', line: 'Every beast the realm has met is pinned here. Hit them with everything you have and learn what they fear.' },
  waystone: { s: 'mw_elder_waystone', a: 'glow', anchor: 'base', shadow: 1.2 },
  beacon: { s: 'beacon', a: 'unlit', anchor: 'tile', shadow: 1.2 },
  campfire: { s: 'beacon', a: 'lit', anchor: 'tile', shadow: 1.2 },
  vault: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  chest: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  runegate: { s: 'mw_vault_arch', a: 'closed', anchor: 'base', shadow: 0, solid: [3, 1] },
  gate: { s: 'mw_trail_gate', a: 'closed', anchor: 'base', shadow: 0, solid: [1, 1] },
  house: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2] },
  barn: { s: 'smithy', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2] },
  windmill: { s: 'mw_great_windmill', a: 'spin', anchor: 'base', shadow: 0, solid: [2, 2] },
  hero_hall: { s: 'hero_hall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_greta', who: 'GRETA', menu: 'hall', title: 'HALL OF HEROES', line: 'Pick your champion. Each hero grows on their own: clear a region with one and they learn a new trick.' },
  smithy: { s: 'smithy', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_brann', who: 'BRANN', menu: 'shop', shop: 'smithy', title: 'THE SMITHY', line: 'Tempered steel for your next run. It will not last past one, mind.' },
  tavern: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_marta', who: 'MARTA', menu: 'records', title: 'THE TAVERN', line: 'Sit down, hero. Every death is a story here, and the realm loves a story.' },
  apothecary: { s: 'apothecary', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_morrel', who: 'MORREL', menu: 'shop', shop: 'apothecary', title: 'THE APOTHECARY', line: 'Brews and tonics! One dose lasts one run. Do not drink two.' },
  library: { s: 'library', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_elwin', who: 'ELWIN', menu: 'unlocks', title: 'THE LIBRARY', line: 'Knowledge costs acorns. Everything worth knowing does.' },
  shrine: { s: 'mw_village_shrine', a: 'idle', anchor: 'base', shadow: 0, solid: [3, 2], npc: 'npc_sera', who: 'SERA', menu: 'shrine', title: 'SHRINE OF THE MEADOW', line: 'Offer acorns and grow stronger. The meadow deepens each blessing only for those who have charted its regions.' },
  market_stall: { s: 'market_stall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1], npc: 'npc_ollo', who: 'OLLO', menu: 'talk', title: 'THE MARKET STALL', line: 'Acorns fall from beasts, from coins, from every minute you last and from every quest you finish. Bring me stories.' },
  castle_wall: { s: 'castle_wall', a: 'plain', anchor: 'base', shadow: 0 },
  castle_tower: { s: 'castle_tower', a: 'idle', anchor: 'base', shadow: 0 },
  castle_gate: { s: 'castle_gate', a: 'sealed', anchor: 'base', shadow: 0 },
  castle_keep: { s: 'castle_keep', a: 'idle', anchor: 'base', shadow: 0 },
  castle_spire: { s: 'castle_spire', a: 'idle', anchor: 'base', shadow: 0 },
  castle_bastion: { s: 'castle_bastion', a: 'idle', anchor: 'base', shadow: 0 },
  town_gate: { s: 'mw_arrival_gate', a: 'open', anchor: 'base', shadow: 0, menu: 'setout', who: 'THE TOWN GATE',
    title: 'SET OUT', line: 'South lies Willow Meadows. Once you have lit a camp or cleared the stones you may start from there instead.' },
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
  const placed=src.props.slice();
  for (let py=0;py<th;py+=2) for (let px=(py/2)%2;px<tw;px+=2) if(get(px,py)==='F') placed.push([px,py,'_canopy']);
  for (let py=0;py<th;py+=2) for(let px=0;px<tw;px++) if(get(px,py)==='f') placed.push([px,py,'_wheat']);
  for (const [px, py, name0] of placed) {
    let name = name0;
    if (name === 'oak' && hash(px, py, 17) < 0.45) name = 'oak2';
    let d = PROPS[name];
    if (!d) continue;
    if (['oak','oak2','blossom','_canopy'].includes(name)) d={...d,s:'mw_canopy',a:name==='blossom'?'blossom':name==='_canopy'&&hash(Math.floor(px/8),Math.floor(py/8),32)<.72?'shade':'oak'};
    if (name==='gate' && px===src.objects?.gate_west?.x && py===src.objects?.gate_west?.y) d={...d,s:'mw_fallen_oak_gate'};
    const homes={house:0,hero_hall:1,smithy:2,tavern:0,apothecary:3,library:1,barn:2};
    if (Object.hasOwn(homes,name)) d={...d,s:'mw_houses',a:'house'+homes[name],solid:[3,2]};
    const p = { x: px * TS + 8, y: py * TS + 8, tx: px, ty: py, name, d, t: rnd(0, 1000) };
    p.sy = d.anchor === 'base' ? py * TS + 16 : py * TS + 10;
    if(name==='stone_rail'||name==='timber_rail')p.sy-=8; // Sort against the railing foot, so deck-side actors stay in front.
    if(name==='_canopy'){p.x+=Math.floor(hash(px,py,56)*11)-5;p.visualY=Math.floor(hash(px,py,57)*7)-3;}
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
  const [gw,gh]=g.d.solid || [1,1];
  for(let dy=0;dy<gh;dy++) for(let dx=0;dx<gw;dx++) {
    const x=g.tx-((gw-1)>>1)+dx,y=g.ty-(gh-1)+dy;
    if(x>=0&&y>=0&&x<M.tw&&y<M.th) M.solid[y*M.tw+x]=SOLID_CH.has(M.get(x,y))?1:0;
  }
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

// ------------------------------------------------------------ meta progression (village hub)
// Acorns are the between-run currency. Progress is gated by regions charted (cleared at least once and carried home),
// not by grinding: shrine levels open up one per region charted, heroes unlock through feats, and each hero's mastery
// (regions cleared with that hero) unlocks their exclusive weapon and perks. Dying before the first clear of a run
// keeps what you carried; dying after choosing to press on loses everything the run was worth.
const SAVE_KEY = 'meadow_meta_v2';
const STATS = {   // key = ui_stat anim (or `sheet` override); level n costs cost * n; `req` = regions charted before it can be bought
  might: { name: 'Might', desc: '+8% weapon damage', max: 5, cost: 18 },
  armor: { name: 'Armor', desc: '+1 heart at the start', max: 3, cost: 26 },
  haste: { name: 'Haste', desc: '+5% move speed', max: 5, cost: 14 },
  luck: { name: 'Luck', desc: 'Enemies drop more', max: 5, cost: 14 },
  magnet: { name: 'Magnet', desc: '+8 gem pull range', max: 5, cost: 10 },
  greed: { name: 'Greed', desc: '+15% acorns after a run', max: 5, cost: 16 },
  cooldown: { name: 'Cooldown', desc: '-5% weapon cooldown', max: 5, cost: 18 },
  area: { name: 'Area', desc: '+7% weapon size', max: 5, cost: 18 },
  reroll: { name: 'Reroll', desc: '+1 level-up reroll per run', max: 3, cost: 22, req: 1, sheet: 'ui_stat2' },
  xp: { name: 'Wisdom', desc: '+7% experience', max: 5, cost: 14 },
  revive: { name: 'Revive', desc: 'Come back once per run', max: 1, cost: 90, req: 2 },
  growth: { name: 'Growth', desc: 'Start a run 1 level up', max: 2, cost: 35, req: 1 },
  arsenal: { name: 'Arsenal', desc: 'A fourth weapon slot', max: 1, cost: 120, req: 2, sheet: 'ui_stat2' },
  amount: { name: 'Amount', desc: '+1 projectile', max: 1, cost: 80, req: 3 },
};
const STAT_ORDER = Object.keys(STATS);
// Heroes. passive = a unique trick; exclusive = weapon that joins the pool at mastery rank 1; unlock = feat that recruits them.
// Each hero also has a small base-stat trait (area / amount / dmgMul / kb). Traits multiply with the shrine's
// blessings, so the same blessing is worth a little more on the hero it suits: Area on Pip, Cooldown on Fern
// (more shots, more often), Might on Violet. Nothing is gated by hero; it is only slightly better somewhere.
// Heroes unlock in step with the regions: charting a region recruits the hero suited to the one beyond it.
const HEROES = {
  pip: { name: 'Pip', sheet: 'hero', portrait: 'pip', hp: 6, speed: 72, weapon: 'slash', dmgMul: 1, area: 1.15, kb: 1.3, magnet: 0, blurb: 'ALL-ROUNDER',
    traitName: 'BROAD SWINGS', trait: '+15% AREA +30% KB',
    passive: 'guard', passiveName: 'STAR GUARD', passiveDesc: 'Blocks one hit every 20s', exclusive: 'hammer', perk: '+1 HEART', perk2: 'GUARD EVERY 14S' },
  violet: { name: 'Violet', sheet: 'hero_witch', portrait: 'violet', hp: 4, speed: 68, weapon: 'fireball', dmgMul: 1.2, magnet: 0, blurb: 'GLASS CANNON',
    traitName: 'SPELLFIRE', trait: '+20% DAMAGE',
    passive: 'hex', passiveName: 'HEX', passiveDesc: 'Kills have a 10% chance to explode', exclusive: 'ice_shard', perk: 'x1.35 DAMAGE', perk2: 'HEX CHANCE 18%',
    unlock: { text: 'CLEAR THE MEADOW', test: () => regionClears('meadow') > 0 } },
  fern: { name: 'Fern', sheet: 'hero_ranger', portrait: 'fern', hp: 4, speed: 86, weapon: 'boomerang', dmgMul: 1, amount: 1, magnet: 20, blurb: 'FAST. MAGNETIC',
    traitName: 'QUIVER', trait: '+1 PROJECTILE',
    passive: 'quickstep', passiveName: 'QUICKSTEP', passiveDesc: 'Getting hit makes her fast for 2s', exclusive: 'whip', perk: '+10 SPEED', perk2: 'QUICKSTEP LASTS 4S',
    unlock: { text: 'CLEAR THE HAUNTED HOLLOW', test: () => regionClears('hollow') > 0 } },
};
const HERO_ORDER = ['pip', 'violet', 'fern'];
// placeholder for the hero who arrives with the fifth region (see docs/GAME_DESIGN.md section 9)
const FUTURE_HERO = { name: '???', blurb: 'A HERO OF THE SKY ISLES', hint: 'ARRIVES WITH THE FIFTH REGION' };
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
    { key: 'hourglass', name: 'Sand Glass', desc: '+60s on every quest clock', icon: 'clock', cost: 16 },
  ],
};
const UNLOCKS = [   // library: weapons for the shared pool. `req` = regions charted
  { key: 'lightning', name: 'Thunder', desc: 'Adds Thunder to the power pool', cost: 40, weapon: 'lightning' },
  { key: 'axe', name: 'Battle Axe', desc: 'Adds the Axe to the power pool', cost: 40, weapon: 'axe' },
  { key: 'bomb', name: 'Bob-Bomb', desc: 'Adds Bombs to the power pool', cost: 55, weapon: 'bomb' },
  { key: 'orb', name: 'Magic Orb', desc: 'Adds Orbs to the power pool', cost: 55, weapon: 'orb' },
  { key: 'holy_book', name: 'Holy Book', desc: 'Adds the Book to the power pool', cost: 70, weapon: 'holy_book', req: 2 },
];
function defaultMeta() {
  return { acorns: 0, stats: {}, unlocks: {}, boosts: {}, hero: 'pip', start: 'meadow', runs: 0, deaths: 0, earned: 0, kills: 0, lost: 0, deepest: 0,
    best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, regions: {}, heroClears: {}, bestiary: {}, camps: {} };
}
function loadMeta() {
  const d = defaultMeta(); let m = null;
  try { m = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { m = null; }
  if (m && typeof m === 'object') {
    if (m.stages && !m.regions) m.regions = m.stages;   // 1.0 saves called regions "stages"
    if (m.stage && !m.start) m.start = m.stage;
    for (const k in d) if (m[k] != null && typeof m[k] === typeof d[k]) d[k] = m[k];
  }
  if (!HEROES[d.hero]) d.hero = 'pip';
  if (!REGION_DEFS[d.start] || REGION_DEFS[d.start].future) d.start = 'meadow';
  return d;
}
function saveMeta() { if(DBG && new URLSearchParams(location.search).has('review')) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(META)); } catch (e) { /* no storage: play without persistence */ } }
const META = loadMeta();
const statLv = k => META.stats[k] || 0;
const regionClears = k => (META.regions[k] && META.regions[k].clears) || 0;
const clearedRegions = () => REGION_ORDER.filter(k => regionClears(k) > 0).length;
const statCap = k => (STATS[k].req || 0) > clearedRegions() ? 0 : Math.min(STATS[k].max, 1 + clearedRegions());
const masteryRank = h => Object.keys(META.heroClears[h] || {}).length;
const maxWeapons = () => BASE_WEAPON_SLOTS + statLv('arsenal');
// bestiary: met = ever hit, kills, known = elements whose weak/resist reaction has been seen on this beast
const beast = t => META.bestiary[t] || (META.bestiary[t] = { met: 0, kills: 0, known: {} });
const beastLands = t => REGION_ORDER.filter(k => REGION_DEFS[k].bosses.includes(t) || [0, 1, 2, 3, 4, 5, 6, 9].some(m => REGION_DEFS[k].pool(m).includes(t)));
const heroOpen = k => !HEROES[k].unlock || HEROES[k].unlock.test();
// charted = cleared once and carried home: the portal can start a run there. seen = one gate away from a charted region.
const regionOpen = k => k === 'meadow' || regionClears(k) > 0;
const regionSeen = k => regionOpen(k) || !!REGION_DEFS[k];
function weaponOpen(k, hero) {   // can this weapon show up in this hero's level-up pool?
  const w = WEAPONS[k];
  if (w.hero) return w.hero === hero && masteryRank(hero) >= 1;
  return !w.locked || !!META.unlocks[k];
}

// ------------------------------------------------------------ run state
// One sortie out of the Outer Ward. The Ward is inside the world and safe: nothing spawns there,
// the keepers' menus are open, and the quest clock does not run. Walking out of the town gate
// begins the run (that is when one-run boosts are spent). Killing the boss at Kingshill offers the
// choice: go home and bank everything, or press on with the whole run at stake.
let screen = 'title';   // title | run
let G = null;
function newGame(spawnKey) {
  const hd = HEROES[META.hero] || HEROES.pip, hk = HEROES[META.hero] ? META.hero : 'pip', rank = masteryRank(hk);
  const hp = hd.hp + statLv('armor') * 2 + (hk === 'pip' && rank >= 2 ? 2 : 0);
  G = {
    regionKey: 'meadow', map: null, state: 'play', time: 0, frame: 0, kills: 0, coins: 0, acorns: 0,
    level: 1, xp: 0, xpNext: 8, hero: hd, heroKey: hk, rank, spawnKey: spawnKey || 'ward',
    reg: {}, cleared: [], risk: false, begun: false, night: false, questT: 0, bossesUp: false,
    choice: null, choiceAt: 0, questShow: 0, nearHome: false, nearGate: null, sealedNear: null,
    ended: false, lost: null, rerolls: statLv('reroll'), res: {}, holyKills: 0, vaultRoll: false,
    player: { x: 0, y: 0, hp, maxHp: hp, speed: (hd.speed + (hk === 'fern' && rank >= 2 ? 10 : 0)) * (1 + statLv('haste') * 0.05),
      flip: false, anim: 'idle', at: 0, inv: 0, face: { x: 1, y: 0 },
      magnet: 30 + hd.magnet + statLv('magnet') * 8, xpMul: 1 + statLv('xp') * 0.07, guard: 0, haste: 0 },
    mods: { dmg: (1 + statLv('might') * 0.08) * (hk === 'violet' && rank >= 2 ? 1.35 : hd.dmgMul), cd: (1 - statLv('cooldown') * 0.05) * (hd.cd || 1),
      area: (1 + statLv('area') * 0.07) * (hd.area || 1), amount: statLv('amount') + (hd.amount || 0), kb: hd.kb || 1,
      luck: statLv('luck') * 0.005, greed: 1 + statLv('greed') * 0.15, revives: statLv('revive'),
      guardCd: hk === 'pip' ? (rank >= 4 ? 14 : 20) : 0, quickstep: hk === 'fern' ? (rank >= 4 ? 4 : 2) : 0, hex: hk === 'violet' ? (rank >= 4 ? 0.18 : 0.10) : 0 },
    pendingLevels: 0, boosts: [], earned: 0, bonus: 0, notes: [],
    enemies: [], projectiles: [], pickups: [], fx: [], texts: [], weapons: {}, passives: {},
    cds: {}, spawnT: 1.5, choices: null, sel: 0, banner: null, shake: 0, orbitA: 0, nextId: 1,
    starPos: null, bookPos: null, freeze: 0, bolts: [],
  };
  G.map = buildWorld('meadow');
  for (const k of REGION_ORDER) G.reg[k] = { state: 'sleep', T: REGION_DEFS[k].limit, night: false, entered: true, enterT: 0, bossesLeft: 0, beacons: 0, clearT: 0 };
  const sp = spawnPoint(G.spawnKey);
  G.player.x = sp.x; G.player.y = sp.y;
  G.weapons[hd.weapon] = rank >= 3 ? 2 : 1;
  for (const p of G.map.props) if (p.name === 'chest' || p.name === 'vault') p.taken = false;
  recomputeRes();
}
// where a sortie can start. The Ward is always open; a camp opens the moment it is lit, and stays
// open even if that run is lost; a waystone opens once its region has been cleared and carried home.
function spawnPoints() {
  const M = G ? G.map : null, out = [{ key: 'ward', name: 'THE OUTER WARD', desc: 'Safe ground. Full quest clock.', open: true }];
  out.push({ key: 'camp', name: 'THE FORD CAMP', desc: 'East, by the river. Straight into the field.', open: !!META.camps.ford });
  out.push({ key: 'stone', name: 'KINGSHILL WAYSTONE', desc: 'The stones themselves. The boss wakes at once.', open: regionClears('meadow') > 0 });
  return out;
}
function spawnPoint(key) {
  const M = G.map, o = M.objects;
  if (key === 'camp' && M.camp) return { x: M.camp.x, y: M.camp.y + TS };
  if (key === 'stone' && M.stone) return { x: M.stone.x, y: M.stone.y + TS * 3 };
  const s = o.home || o.start || { x: 88, y: 31 };
  return { x: s.x * TS + 8, y: s.y * TS + 8 };
}
// Called the first time the hero steps out of the Ward: this is when the run is really on.
function beginRun() {
  if (G.begun) return;
  G.begun = true;
  const used = [], boost = k => { if ((META.boosts[k] || 0) > 0) { META.boosts[k]--; used.push(k); return true; } return false; };
  const tonic = boost('tonic'), brew = boost('brew'), salve = boost('salve');
  const whet = boost('whetstone'), spare = boost('spare_blade'), charm = boost('star_charm'), glass = boost('hourglass');
  const p = G.player;
  if (tonic) { p.maxHp += 2; p.hp += 2; }
  if (brew) p.xpMul += 0.3;
  if (salve) p.magnet += 50;
  if (glass) G.reg[G.regionKey].T += 60;
  if (whet) G.weapons[G.hero.weapon] = Math.max(2, G.weapons[G.hero.weapon] || 1);
  if (spare) { const pool = Object.keys(WEAPONS).filter(k => k !== G.hero.weapon && k !== 'star' && k !== 'holy_book' && weaponOpen(k, G.heroKey)); if (pool.length) G.weapons[pick(pool)] = 1; }
  if (charm) G.weapons.star = (G.weapons.star || 0) + 1;
  G.boosts = used;
  G.pendingLevels = statLv('growth');
  G.questShow = 6;
  sealWard();
  META.runs++;
  banner(REGION_DEFS[G.regionKey].quest.toUpperCase(), '#fee761');
  if (used.length) saveMeta();
  recomputeRes();
}
// The town gate drops its portcullis when a run begins, so the Ward cannot be used as a bolt-hole.
// The only ways home after that are a cleared waystone or giving up from the pause screen.
function sealWard() {
  const M = G.map, w = M.objects.ward;
  if (!w) return;
  for (let x = w.x0; x <= w.x1; x++) M.solid[w.y1 * M.tw + x] = 1;
  for (const q of M.props) if (q.name === 'town_gate') q.d = Object.assign({}, q.d, { a: 'shut' });
  banner('THE GATE SHUTS BEHIND YOU', '#8b9bb4');
}
const curReg = () => G.reg[G.regionKey];
const clearedThisRun = k => G.reg[k].state === 'cleared';
function runStake() {
  let bonus = 0;
  for (const k of G.cleared) bonus += REGION_DEFS[k].bonus[regionClears(k) ? 1 : 0];
  const base = G.acorns + G.coins + Math.floor(G.time / 60) + Math.floor(G.kills / 40) + bonus;
  return { bonus, total: Math.max(1, Math.round(base * G.mods.greed)), regions: G.cleared.slice() };
}
// `home` = the hero walked back in through the gate or stepped into a cleared waystone.
function endRun(home) {
  if (G.ended) return; G.ended = true;
  if (!G.begun) return;                    // never left the Ward: nothing happened
  const before = HERO_ORDER.filter(heroOpen), stake = runStake(), clearedBefore = clearedRegions();
  META.kills += G.kills;
  const b = META.best; b.time = Math.max(b.time, Math.floor(G.time)); b.kills = Math.max(b.kills, G.kills); b.level = Math.max(b.level, G.level);
  META.feats.survive = Math.max(META.feats.survive, Math.floor(G.time));
  if (!home) META.deaths++;
  if (!home && G.risk) { G.earned = 0; G.lost = stake; META.lost += stake.total; saveMeta(); return; }
  G.bonus = stake.bonus; G.earned = stake.total;
  META.acorns += G.earned; META.earned += G.earned;
  for (const k of G.cleared) {
    const st = META.regions[k] || (META.regions[k] = { clears: 0, best: 0 }), t = Math.floor(G.reg[k].clearT);
    st.clears++; st.best = st.best ? Math.min(st.best, t) : t;
    const hc = META.heroClears[G.heroKey] || (META.heroClears[G.heroKey] = {}), rankBefore = Object.keys(hc).length;
    hc[k] = true;
    const rank = Object.keys(hc).length;
    if (rank > rankBefore) G.notes.push(`${G.hero.name.toUpperCase()} MASTERY ${rank}: ${rank === 2 ? G.hero.perk : rank === 4 ? G.hero.perk2 : MASTERY[rank - 1]}`);
    if (st.clears === 1) G.notes.push(`${REGION_DEFS[k].name} CHARTED. THE WAYSTONE IS NOW A SPAWN POINT`);
  }
  if (clearedRegions() > clearedBefore) G.notes.push(`SHRINE BLESSINGS MAY NOW REACH LV ${Math.min(5, 1 + clearedRegions())}`);
  for (const h of HERO_ORDER) if (heroOpen(h) && !before.includes(h)) G.notes.push(`${HEROES[h].name.toUpperCase()} JOINS THE HALL OF HEROES!`);
  saveMeta();
}
function gameOver() { G.state = 'over'; endRun(false); }
function goHome() { G.state = 'clear'; G.clearT = 0; G.choice = null; endRun(true); SFX.clear(); }
function pressOn() {
  G.risk = true; G.choice = null; G.state = 'play';
  for (const g of G.map.gates) if (!g.open) openGate(g);
  banner('THE GATES OPEN. NO WAY HOME BUT A WAYSTONE.', '#e43b44'); SFX.night(); G.shake = 0.3;
}
function openChoice(atStone) { G.state = 'choice'; G.choice = { sel: 0, confirm: false, atStone: !!atStone }; SFX.select(); }
function startRun(spawnKey) { newGame(spawnKey); screen = 'run'; if (spawnKey && spawnKey !== 'ward') beginRun(); SFX.levelup(); }
// back to the Outer Ward: a fresh sortie, standing in town, menus open
function returnToWard() {
  touch = null; HUB.menu = null; HUB.near = null;
  newGame('ward'); screen = 'run';
}

// ------------------------------------------------------------ input
const keys = {};
let touch = null;
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); const p = canvasPos(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (HUB.menu) { menuClick(p); return; }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } else if (inRect(p, rerollRect())) reroll(); return; }
  if (G.state === 'choice') { const i = choiceBtnAt(p); if (i >= 0) { G.choice.sel = i; onPress('Enter'); } return; }
  if (G.state === 'play' && p.x > W - 30 && p.y < 30) { onPress('m'); return; }
  if (G.state === 'play' && (G.nearHome || HUB.near) && p.y > H - 40) { onPress('Enter'); return; }
  if (G.state !== 'play') { onPress('Enter'); return; }
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
const endTouch = e => { if (!touch || e.pointerId !== touch.id) return; touch = null; };
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

function onPress(k) {
  if (screen === 'title') { if (k === 'Enter' || k === ' ') { SFX.select(); returnToWard(); } return; }
  if (HUB.menu) { hubPress(k); return; }
  if (G.state === 'over' || G.state === 'clear') { if ((k === 'Enter' || k === ' ') && (G.state === 'clear' ? G.clearT > 1 : true)) { SFX.select(); returnToWard(); } return; }
  if (G.state === 'levelup') {
    if (k === '1' || k === '2' || k === '3') { G.sel = +k - 1; applyChoice(); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'ArrowUp' || k === 'w') { G.sel = (G.sel + 2) % 3; SFX.select(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'ArrowDown' || k === 's') { G.sel = (G.sel + 1) % 3; SFX.select(); }
    else if (k === 'r' || k === 'R') reroll();
    else if (k === 'Enter' || k === ' ') applyChoice();
    return;
  }
  if (G.state === 'choice') {
    const c = G.choice;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'ArrowRight' || k === 'd' || k === 'D') { c.sel = 1 - c.sel; SFX.select(); }
    else if (k === 'Enter' || k === ' ') {
      if (!c.confirm) { if (c.sel === 0) goHome(); else { c.confirm = true; c.sel = 0; SFX.hit(); } }
      else { if (c.sel === 0) goHome(); else pressOn(); }
    } else if (k === 'Escape' || k === 'Backspace') {
      if (c.confirm) { c.confirm = false; c.sel = 1; SFX.select(); }
      else if (c.atStone) { G.state = 'play'; G.choice = null; SFX.select(); }
    }
    return;
  }
  const lk = k.toLowerCase();
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play') { G.state = 'map'; SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if ((lk === 'e' || k === 'Enter' || k === ' ') && G.state === 'play') {
    if (HUB.near) { openKeeper(HUB.near); return; }
    if (G.nearHome) { openChoice(true); return; }
  }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') { endRun(false); SFX.select(); returnToWard(); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) { for (let i = 0; i < 3; i++) if (inRect(p, choiceRect(i))) return i; return -1; }
function choiceRect(i) { return { x: W / 2 - 150, y: 58 + i * 52, w: 300, h: 46 }; }
function rerollRect() { return { x: W / 2 - 60, y: H - 44, w: 120, h: 18 }; }
function choiceBtnRect(i) { return { x: W / 2 - 200 + i * 210, y: 168, w: 190, h: 40 }; }
function choiceBtnAt(p) { for (let i = 0; i < 2; i++) if (inRect(p, choiceBtnRect(i))) return i; return -1; }

// ------------------------------------------------------------ level-up choices
function evoReady(k) { return G.weapons[k] === 5 && EVOS[k] && (G.passives[EVOS[k].with] || 0) > 0; }
function rollChoices(vault) {
  const opts = [], owned = Object.keys(G.weapons), ownedP = Object.keys(G.passives), out = [];
  for (const k in G.weapons) if (evoReady(k) && !out.length) out.push({ type: 'evo', key: k, lv: 5 });
  for (const k in WEAPONS) {
    const lv = G.weapons[k] || 0;
    if (lv >= 5) continue;
    if (lv === 0 && (owned.length >= maxWeapons() || !weaponOpen(k, G.heroKey))) continue;
    opts.push({ type: 'weapon', key: k, lv, w: vault && lv === 0 ? 3 : 1 });
  }
  for (const k in PASSIVES) {
    const d = PASSIVES[k], lv = G.passives[k] || 0;
    if (k === 'potion') { if (G.player.hp >= G.player.maxHp) continue; }
    else { if (lv >= (d.max || MAX_PASSIVE_LV)) continue; if (lv === 0 && ownedP.length >= MAX_PASSIVES) continue; }
    opts.push({ type: 'passive', key: k, lv, w: 1 });
  }
  while (out.length < 3 && opts.length) {
    let tot = 0; for (const o of opts) tot += o.w;
    let r = Math.random() * tot, i = 0; while (i < opts.length - 1 && (r -= opts[i].w) > 0) i++;
    out.push(opts.splice(i, 1)[0]);
  }
  while (out.length < 3) out.push({ type: 'passive', key: 'potion', lv: 0 });
  return out;
}
function applyChoice() {
  const c = G.choices[G.sel]; if (!c) return;
  const p = G.player;
  if (c.type === 'evo') { G.weapons[c.key] = 6; banner(`${EVOS[c.key].name.toUpperCase()}!`, '#f77622'); G.shake = 0.3; SFX.clear(); }
  else if (c.type === 'weapon') G.weapons[c.key] = (G.weapons[c.key] || 0) + 1;
  else {
    G.passives[c.key] = (G.passives[c.key] || 0) + 1;
    if (c.key === 'heart') { p.maxHp += 2; p.hp = Math.min(p.maxHp, p.hp + 1); }
    if (c.key === 'potion') p.hp = p.maxHp;
    if (c.key === 'magnet') p.magnet += 22;
    if (c.key === 'coin') p.xpMul += 0.2;
    if (c.key === 'might') G.mods.dmg *= 1.12;
    if (c.key === 'area') G.mods.area *= 1.12;
    if (c.key === 'cooldown') G.mods.cd *= 0.92;
    if (c.key === 'amount') G.mods.amount += 1;
    if (c.key === 'haste') p.speed *= 1.08;
    if (c.key === 'luck') G.mods.luck += 0.01;
  }
  recomputeRes();
  G.choices = null; G.vaultRoll = false; G.state = 'play'; SFX.select();
  addFx('levelup', 'burst', p.x, p.y, { follow: true });
}
function reroll() { if (G.state !== 'levelup' || G.rerolls <= 0) return; G.rerolls--; G.choices = rollChoices(G.vaultRoll); G.sel = 0; SFX.select(); }
function recomputeRes() {
  const n = {}; for (const k in G.weapons) { const e = WEAPONS[k].elem || 'steel'; n[e] = (n[e] || 0) + 1; }
  const was = G.res; G.res = {};
  for (const e in n) if (n[e] >= 2) { G.res[e] = true; if (!was[e]) banner(`${RESONANCE[e].name} RESONANCE: ${RESONANCE[e].desc.toUpperCase()}`, ELEMENTS[e].color); }
}
function levelUp() { G.level++; G.xpNext = Math.floor(8 + G.level * 5 + G.level * G.level * 0.9); G.choices = rollChoices(false); G.sel = 0; G.vaultRoll = false; G.state = 'levelup'; SFX.levelup(); }
function openChest(vault) { G.vaultRoll = !!vault; G.choices = rollChoices(!!vault); G.sel = 0; G.state = 'levelup'; SFX.levelup(); }

// ------------------------------------------------------------ spawning
function spawnEnemy(type, x, y) {
  const d = ETYPES[type], mins = G.time / 60, S = REGION_DEFS[G.regionKey], night = curReg().night;
  const e = { id: G.nextId++, type, x, y, hp: Math.ceil(d.hp * (1 + Math.min(mins, 14) * 0.4) * S.hpMul * (night ? 1.5 : 1)), maxHp: 0,
    speed: d.speed * (1 + Math.min(0.5, mins * 0.06)) * (night ? 1.2 : 1), dmg: d.dmg + (mins > 5 ? 1 : 0) + (night ? 1 : 0), r: d.r,
    region: G.regionKey, at: rnd(0, 1000), flash: 0, kx: 0, ky: 0, flip: false, wob: rnd(0, 6.28), charge: 0, vx: 0, vy: 0,
    hits: {}, slow: 0, burn: 0, burnT: 0, burnDmg: 0, cd1: rnd(2, 5), cd2: rnd(6, 10), tele: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
function spawnAround(type) {
  const p = G.player, side = Math.random(), m = 24;
  let x, y;
  if (side < 0.25) { x = p.x + rnd(-W / 2, W / 2); y = p.y - H / 2 - m; }
  else if (side < 0.5) { x = p.x + rnd(-W / 2, W / 2); y = p.y + H / 2 + m; }
  else if (side < 0.75) { x = p.x - W / 2 - m; y = p.y + rnd(-H / 2, H / 2); }
  else { x = p.x + W / 2 + m; y = p.y + rnd(-H / 2, H / 2); }
  let f = freeSpot(x, y);
  if (inWard(f.x, f.y)) f = freeSpot(2 * p.x - f.x, 2 * p.y - f.y);      // never inside the Ward
  if (dist(f, p) < 120) { f.x = p.x + (f.x - p.x) * 3; f.y = p.y + (f.y - p.y) * 3; Object.assign(f, freeSpot(f.x, f.y)); }
  return spawnEnemy(type, f.x, f.y);
}
function spawnBoss(type, x, y, enraged) {
  const f = freeSpot(x, y), b = spawnEnemy(type, f.x, f.y), S = REGION_DEFS[G.regionKey], m = Math.min(G.time / 60, 20);
  b.hp = b.maxHp = Math.ceil(ETYPES[type].hp * S.hpMul * (S.bossMul || 1) * (1 + m * 0.06) * (enraged ? 1.4 : 1));
  if (enraged) { b.speed *= 1.3; b.dmg += 1; b.enraged = true; }
  b.boss = true; curReg().bossesLeft++; curReg().state = 'awake';
  return b;
}
function wakeBosses(enraged) {
  const S = REGION_DEFS[G.regionKey], p = G.player, st = G.map.stone;
  S.bosses.forEach((t, i) => {
    const a = i / S.bosses.length * Math.PI * 2 + 1;
    if (enraged) spawnBoss(t, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 200, true);
    else spawnBoss(t, st.x + Math.cos(a) * 60, st.y + 40 + Math.sin(a) * 30, false);
  });
  banner(enraged ? 'THE KING HUNTS YOU!' : ETYPES[S.bosses[0]].title + ' AWAKENS!', '#e43b44'); SFX.boss(); G.shake = 0.5;
  for (let i = 0; i < 6; i++) spawnAround(pick(S.pool(99)));
}
function updateSpawns(dt) {
  const m = G.time / 60, S = REGION_DEFS[G.regionKey], R = curReg(), M = G.map, p = G.player;
  if (!G.begun) return;
  G.spawnT -= dt;
  const cap = R.night ? 220 : 160;
  if (G.spawnT <= 0 && G.enemies.length < cap) {
    G.spawnT = Math.max(0.14, 1.2 - m * 0.13) / (R.night ? 2 : 1);
    const n = 1 + Math.floor(m * 0.7);
    for (let i = 0; i < n; i++) spawnAround(pick(S.pool(m)));
  }
  const dm = M.stone ? Math.hypot(p.x - M.stone.x, p.y - M.stone.y) : 9e9;
  if (R.state === 'sleep' && dm < 100) wakeBosses(false);
  if (R.state !== 'cleared' && !R.night) {
    R.T -= dt;
    if (R.T <= 0) {
      R.T = 0; R.night = true; banner('NIGHT FALLS. THE MEADOWS TURN ON YOU.', '#b55088'); SFX.night(); G.shake = 0.4;
      if (R.state === 'sleep') wakeBosses(true);
      for (const e of G.enemies) if (!e.boss) { e.hp = e.maxHp = Math.ceil(e.hp * 1.5); e.speed *= 1.2; e.dmg++; }
    }
  }
  // beacons: walk up to light one, all three open the vault
  for (const bc of M.beacons) if (!bc.lit && Math.abs(p.x - bc.x) < 20 && Math.abs(p.y - bc.y) < 22) {
    bc.lit = true; bc.d = Object.assign({}, bc.d, { a: 'lit' }); R.beacons++;
    SFX.pickup(); addFx('levelup', 'burst', bc.x, bc.y - 4);
    if (R.beacons >= M.beacons.length && M.runegate && !M.runegate.open) {
      openGate(M.runegate); banner('ALL BEACONS LIT. THE VAULT OPENS!', '#2ce8f5'); SFX.clear();
    } else banner(`BEACON ${R.beacons} / ${M.beacons.length} LIT`, '#fee761');
  }
  // the ford camp: lighting it unlocks it as a spawn point for good
  if (M.camp && !META.camps.ford && Math.abs(p.x - M.camp.x) < 20 && Math.abs(p.y - M.camp.y) < 22) {
    META.camps.ford = 1; saveMeta(); SFX.clear();
    banner('THE FORD CAMP IS YOURS. YOU MAY SET OUT FROM HERE.', '#2ce8f5');
  }
  G.nearGate = null;
  for (const g of M.gates) if (Math.abs(p.x - g.x) < 40 && Math.abs(p.y - g.y) < 34) G.nearGate = g;
  G.nearHome = R.state === 'cleared' && dm < 40;
}
function banner(msg, color) { G.banner = { msg, color, t: 2.8 }; }

// ------------------------------------------------------------ combat
function addFx(sheet, anim, x, y, o = {}) { G.fx.push(Object.assign({ sheet, anim, x, y, t: 0 }, o)); }
function addText(str, x, y, color = '#fee761') { G.texts.push({ str, x, y, t: 0, color }); }
// `quiet` = a burn tick or an arc: no sound, no spark, small text. Resonance (two weapons of one element) adds crits
// (steel), burning (fire), arcs (shock) and slows (frost) here; holy heals in killEnemy.
function damageEnemy(e, dmg, kx = 0, ky = 0, elem = 'steel', quiet = false) {
  if (e.dead) return;
  const d = ETYPES[e.type], res = (d.tank ? 0.3 : 1) * G.mods.kb, mul = elemMul(e.type, elem), b = beast(e.type);
  let crit = false;
  if (mul !== 1) { dmg = Math.max(1, Math.round(dmg * mul)); if (!b.known[elem]) { b.known[elem] = 1; addText(mul > 1 ? `WEAK TO ${ELEMENTS[elem].name}!` : `RESISTS ${ELEMENTS[elem].name}`, e.x, e.y - 20, ELEMENTS[elem].color); } }
  if (!quiet && G.res.steel && elem === 'steel' && Math.random() < 0.12) { dmg *= 2; crit = true; }
  if (!quiet && G.res.fire && elem === 'fire') { e.burn = 2; e.burnDmg = Math.max(1, Math.round(dmg * 0.2)); }
  if (!quiet && G.res.frost && elem === 'frost') e.slow = Math.max(e.slow, 1);
  b.met = 1;
  e.hp -= dmg; e.flash = 0.08; e.kx += kx * res; e.ky += ky * res;
  if (quiet) addText(String(dmg), e.x + rnd(-4, 4), e.y - 8, elem === 'fire' ? '#f77622' : '#fee761');
  else {
    addText(String(dmg) + (mul > 1 ? '!' : '') + (crit ? ' CRIT' : ''), e.x + rnd(-4, 4), e.y - 10, crit ? '#ffffff' : mul > 1 ? ELEMENTS[elem].color : mul < 1 ? '#8b9bb4' : dmg >= 10 ? '#f77622' : '#fee761');
    addFx('hit', 'hit', e.x + rnd(-3, 3), e.y + rnd(-3, 3));
    SFX.hit();
    if (G.res.shock && elem === 'shock' && Math.random() < 0.2) {
      let best = null, bd = 48;
      for (const o of G.enemies) { if (o === e || o.dead) continue; const od = dist(o, e); if (od < bd) { bd = od; best = o; } }
      if (best) { addFx('lightning', 'strike', best.x, best.y - 10); damageEnemy(best, Math.max(1, Math.round(dmg * 0.6)), 0, 0, 'shock', true); }
    }
  }
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  const d = ETYPES[e.type]; G.kills++; e.dead = true; beast(e.type).kills++;
  addFx('poof', 'poof', e.x, e.y); SFX.kill();
  if (G.res.holy && ++G.holyKills >= 25) { G.holyKills = 0; const p = G.player; if (p.hp < p.maxHp) { p.hp++; addText('+HP', p.x, p.y - 14, '#ffffff'); } }
  if (e.boss) {
    const R = G.reg[e.region]; R.bossesLeft--; G.shake = 0.5; addFx('explosion', 'boom', e.x, e.y);
    for (let i = 0; i < 6; i++) dropGem(e.x + rnd(-14, 14), e.y + rnd(-10, 10), 'gem_red', 10);
    for (let i = 0; i < 8; i++) G.pickups.push({ kind: 'acorn', x: e.x + rnd(-20, 20), y: e.y + rnd(-14, 14), t: 0 });
    if (R.bossesLeft <= 0) {   // region cleared: dawn breaks there, and the way home opens in a moment
      R.state = 'cleared'; R.night = false; R.clearT = G.time; if (!G.cleared.includes(e.region)) G.cleared.push(e.region);
      banner(G.risk ? 'QUEST COMPLETE! DAWN BREAKS.' : 'QUEST COMPLETE!', '#fee761'); G.choiceAt = G.time + 2.2;
    } else banner(`${ETYPES[e.type].title} FALLS! ${R.bossesLeft} LEFT`, '#fee761');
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
// weapon level helpers: G.weapons[k] is 1..5, or 6 once evolved (Lv 5 stats times the EVOS multipliers)
const wEvo = k => G.weapons[k] >= 6 ? EVOS[k] : null;
const wLv = k => Math.min(4, G.weapons[k] - 1);
function orbit(key, radius, angSpeed, kb, store) {
  const p = G.player, lv = wLv(key), ev = wEvo(key), n = WEAPONS[key].count[lv] + G.mods.amount + (ev && ev.count || 0), dmg = Math.max(1, Math.round(WEAPONS[key].dmg[lv] * G.mods.dmg * (ev ? ev.dmg : 1)));
  const arr = G[store] || (G[store] = []), rr = radius * G.mods.area * (ev && ev.radius || 1), sp = angSpeed * (ev && ev.spin || 1), kbb = kb * (ev && ev.kb || 1);
  for (let i = 0; i < n; i++) {
    const a = G.orbitA * sp + i * Math.PI * 2 / n, sx = p.x + Math.cos(a) * rr, sy = p.y + Math.sin(a) * rr;
    arr[i] = { x: sx, y: sy };
    for (const e of G.enemies) {
      if (e.dead || Math.abs(e.x - sx) > 10 || Math.abs(e.y - sy) > 10) continue;
      const k = key + i;
      if (e.hits[k] == null || G.time - e.hits[k] > 0.4) { e.hits[k] = G.time; damageEnemy(e, dmg, Math.cos(a) * kbb, Math.sin(a) * kbb, WEAPONS[key].elem || 'steel'); }
    }
  }
  arr.length = n;
}
function updateWeapons(dt) {
  const p = G.player;
  for (const k in G.weapons) {
    const lv = wLv(k), wd = WEAPONS[k], ev = wEvo(k);
    if (k === 'star' || k === 'holy_book') continue;
    G.cds[k] = (G.cds[k] || 0) - dt * 1000;
    if (G.cds[k] > 0) continue;
    const cnt = (wd.count ? wd.count[lv] + G.mods.amount : 1) + (ev && ev.count || 0), targets = nearestEnemies(cnt);
    if (!['slash', 'bomb', 'boomerang', 'axe', 'hammer', 'whip'].includes(k) && targets.length === 0) { G.cds[k] = 200; continue; }
    G.cds[k] = wd.cd[lv] * G.mods.cd * (ev && ev.cd || 1); const dmg = Math.max(1, Math.round(wd.dmg[lv] * G.mods.dmg * (ev ? ev.dmg : 1))), area = G.mods.area * (ev && ev.area || 1);
    if (k === 'slash') {
      const f = p.face, a = Math.atan2(f.y, f.x);
      shoot('slash', p.x + f.x * 14, p.y + f.y * 14, 0, 0, dmg, { rot: a, life: 0.21, scale: (lv >= 4 ? 1.35 : lv >= 2 ? 1.15 : 1) * area, follow: { dx: f.x * 14, dy: f.y * 14 } });
      if (lv >= 3) shoot('slash', p.x - f.x * 14, p.y - f.y * 14, 0, 0, dmg, { rot: a + Math.PI, life: 0.21, scale: (lv >= 4 ? 1.35 : 1.15) * area, follow: { dx: -f.x * 14, dy: -f.y * 14 }, delay: 0.1 });
      if (ev) shoot('slash', p.x + f.x * 22, p.y + f.y * 22, 0, 0, dmg * 2, { rot: a, life: 0.24, scale: 2.2 * area, follow: { dx: f.x * 22, dy: f.y * 22 }, delay: 0.22 });   // Comet Blade
      SFX.shoot();
    } else if (k === 'whip') {
      const dir = p.flip ? -1 : 1, sc = (lv >= 4 ? 1.3 : lv >= 1 ? 1.15 : 1) * area;
      shoot('whip', p.x + dir * 20 * sc, p.y - 2, 0, 0, dmg, { life: 0.2, flip: dir < 0, scale: sc, box: { w: 34 * sc, h: 12 * sc }, follow: { dx: dir * 20 * sc, dy: -2 } });
      if (lv >= 2 || ev) shoot('whip', p.x - dir * 20 * sc, p.y - 2, 0, 0, dmg, { life: 0.2, flip: dir > 0, scale: sc, box: { w: 34 * sc, h: 12 * sc }, follow: { dx: -dir * 20 * sc, dy: -2 }, delay: 0.1 });
      SFX.shoot();
    } else if (k === 'fireball') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x); shoot('fireball', p.x, p.y, Math.cos(a) * 170, Math.sin(a) * 170, dmg, { rot: a, pierce: lv >= 3 || !!ev, boom: ev ? ev.boom * area : 0 }); }
      SFX.shoot();
    } else if (k === 'ice_shard') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x); shoot('ice_shard', p.x, p.y, Math.cos(a) * 210, Math.sin(a) * 210, dmg, { rot: a, pierce: true, slow: ev ? ev.slow : lv >= 3 ? 2.6 : 1.8, life: 1.4 }); }
      SFX.shoot();
    } else if (k === 'boomerang') {
      for (let i = 0; i < cnt; i++) {
        const tgt = targets[i % Math.max(1, targets.length)];
        const a = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : Math.atan2(p.face.y, p.face.x) + i * 0.8;
        shoot('boomerang', p.x, p.y, Math.cos(a) * 190, Math.sin(a) * 190, dmg, { life: ev ? ev.life : 6, pierce: true, hitCd: 0.35, ret: false, out: ev ? 1.3 : 0.55 });
      }
      SFX.shoot();
    } else if (k === 'hammer') {
      for (let i = 0; i < cnt; i++) {
        const a = Math.atan2(p.face.y, p.face.x) + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i % 4];
        shoot('hammer', p.x, p.y - 4, Math.cos(a) * 150, Math.sin(a) * 150, dmg, { life: 1.4, pierce: true, kb: 180 * (ev ? ev.kb : 1), hitCd: 0.6 });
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
      shoot('bomb', p.x, p.y + 2, 0, 0, dmg, { life: 1.1, fuse: true, aoe: (lv >= 4 ? 46 : 36) * area, cluster: ev ? ev.cluster : 0 });
    } else if (k === 'orb') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x) + rnd(-1, 1); shoot('orb', p.x, p.y, Math.cos(a) * 90, Math.sin(a) * 90, dmg, { life: ev ? ev.life : 4, pierce: true, hitCd: 0.5, home: e, pull: ev ? ev.pull : 0 }); }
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
    if (pr.pull) for (const e of G.enemies) { if (e.dead || e.boss) continue; const dd = dist(e, pr); if (dd < pr.pull && dd > 2) { e.kx += (pr.x - e.x) / dd * 140 * dt * 8; e.ky += (pr.y - e.y) / dd * 140 * dt * 8; } }   // Gravity Orb
    if (pr.type === 'boomerang') {
      if (!pr.ret && pr.t > pr.out) pr.ret = true;
      if (pr.ret) {
        const a = Math.atan2(p.y - pr.y, p.x - pr.x); pr.vx += Math.cos(a) * 700 * dt; pr.vy += Math.sin(a) * 700 * dt;
        const sp = Math.hypot(pr.vx, pr.vy); if (sp > 230) { pr.vx *= 230 / sp; pr.vy *= 230 / sp; }
        if (pr.t > pr.out + 0.35 && dist(pr, p) < 12) pr.life = 0;
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.fuse) { if (pr.life <= 0) explode(pr.x, pr.y, pr.dmg, pr.aoe, false, pr.elem, pr.cluster); continue; }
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
      if (pr.boom) explode(pr.x, pr.y, Math.max(1, Math.round(pr.dmg * 0.6)), pr.boom, true, 'fire');   // Inferno
      if (!pr.pierce && !pr.box && pr.type !== 'slash') { pr.life = 0; break; }
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0 || pr.delay > 0);
}
function explode(x, y, dmg, r, quiet, elem = 'fire', cluster = 0) {
  addFx('explosion', 'boom', x, y); if (!quiet) { G.shake = Math.max(G.shake, 0.3); SFX.boom(); }
  for (const e of G.enemies) if (!e.dead && dist(e, { x, y }) < r + e.r) { const a = Math.atan2(e.y - y, e.x - x); damageEnemy(e, dmg, Math.cos(a) * 120, Math.sin(a) * 120, elem); }
  for (let i = 0; i < cluster; i++) shoot('bomb', x + rnd(-30, 30), y + rnd(-22, 22), 0, 0, Math.max(1, Math.round(dmg * 0.5)), { life: 0.45 + i * 0.12, fuse: true, aoe: r * 0.65, elem: 'fire' });   // Cluster Bomb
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
  const st = M.stone, goal = (G.time > b.goAt && curReg().state !== 'cleared' && st) ? { x: st.x, y: st.y } : null;
  let best = null, bs = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), qx = p.x + dx * look, qy = p.y + dy * look;
    let sc = 0, minD = 200;
    for (const e of near) { const d = Math.hypot(e.x - qx, e.y - qy); if (d < minD) minD = d; if (e.boss && d < 60) sc -= 60 - d; }
    sc += Math.min(minD, 90);
    if (footBlocked(qx, qy) || footBlocked(p.x + dx * 12, p.y + dy * 12)) sc -= 200;
    if (inWard(qx, qy)) sc -= 300;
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
  if (HUB.menu) { HUB.t += dt; return; }
  HUB.t += dt;
  if (G.state === 'clear') { G.clearT += dt; return; }
  if (G.state !== 'play') return;
  G.time += dt;
  const p = G.player, M = G.map;
  { const R = curReg(); G.night = R.night; G.questT = R.T; G.bossesUp = R.state !== 'sleep'; }
  G.questShow = Math.max(0, G.questShow - dt);
  // stepping out of the Ward is what begins a run
  if (!G.begun && !inWard(p.x, p.y)) beginRun();
  // the nearest keeper you could talk to, but only while the Ward is quiet
  HUB.near = null;
  if (inWard(p.x, p.y) && !G.enemies.length) {
    let bd = 22;
    for (const k of M.keepers) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; HUB.near = k; } }
  }
  if (G.choiceAt && G.time >= G.choiceAt) { G.choiceAt = 0; openChoice(false); return; }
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
  updateSpawns(dt);
  if (!inWard(p.x, p.y) || G.enemies.length) updateWeapons(dt);
  updateProjectiles(dt);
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
    if (e.burn > 0) { e.burn -= dt; e.burnT -= dt; if (e.burnT <= 0) { e.burnT = 0.5; damageEnemy(e, e.burnDmg, 0, 0, 'fire', true); if (e.dead) continue; } }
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
      else if (pk.kind === 'chest') { addText('TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += 3; openChest(false); addFx('levelup', 'burst', pk.x, pk.y); }
    }
  }
  G.pickups = G.pickups.filter(pk => !pk.got);
  // the chest in the orchard and the vault behind the rune gate: walk into them
  for (const q of G.map.props) {
    if (q.taken || (q.name !== 'chest' && q.name !== 'vault')) continue;
    if (Math.abs(p.x - q.x) > 16 || Math.abs(p.y - q.y) > 18) continue;
    q.taken = true; q.d = Object.assign({}, q.d, { a: 'open' });
    const vault = q.name === 'vault';
    G.acorns += vault ? 10 : 3;
    addText(vault ? 'VAULT TREASURE!' : 'TREASURE!', p.x, p.y - 14, '#fee761');
    addFx('levelup', 'burst', q.x, q.y); openChest(vault);
    return;
  }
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
function drawMap(camx, camy) {
  const M = G.map;
  const x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS));
  const x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS));
  const wf = sheets.water.frame('flow', G.time * 1000);
  const imgs = TSHEETS.map(n => sheets[n].img);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * M.tw + tx, px = tx * TS - camx, py = ty * TS - camy, s = M.gs[i];
    const ch=M.get(tx,ty);
    const f=s===TS_WATER?wf:s===9&&'w~'.includes(ch)?sheets.mw_ground.frame(ch==='w'?'deep':'shallow',G.time*1000):M.gf[i];
    ctx.drawImage(imgs[s], f * 16, 0, 16, 16, px, py, 16, 16);
    if (M.deco[i] >= 0) ctx.drawImage(imgs[0], M.deco[i] * 16, 0, 16, 16, px, py, 16, 16);
  }
}
function propShadow(p) {
  const k = p.d.shadow;
  if (!k) return;
  sheets.shadow.draw('idle', 0, p.x, (p.ty + 1) * TS - 4, { scale: k, alpha: 0.85 });
}
function drawProp(p) {
  if(p.d.hidden) return;
  const s = sheets[p.d.s], t = p.t + G.time * 1000;
  if (p.d.anchor === 'base') s.draw(p.d.a, t, p.x, (p.ty + 1) * TS - s.h / 2+(p.visualY||0));
  else s.draw(p.d.a, t, p.x, p.y);
}
function render() {
  const p = G.player, M = G.map;
  let lift = inWard(p.x, p.y) ? 46 : 0;
  // Give tall approach landmarks headroom, fading smoothly back to the normal combat camera.
  if(!lift) for(const landmark of M.props) if(landmark.name==='windmill'||landmark.name==='town_gate') {
    const dy=p.y-landmark.y;
    if(dy>=0 && dy<160) lift=Math.max(lift,52*clamp(1-Math.abs(p.x-landmark.x)/112,0,1)*clamp((160-dy)/96,0,1)*clamp(dy/24,0,1));
  }
  let camx = Math.round(clamp(p.x - W / 2, 0, M.pw - W)), camy = Math.round(clamp(p.y - H / 2 + 6 - lift, 0, M.ph - H));
  if (G.shake > 0) { camx += irnd(-2, 2); camy += irnd(-2, 2); }
  ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, H);
  drawMap(camx, camy);
  ctx.save(); ctx.translate(-camx, -camy);
  const sh = sheets.shadow;
  const vis = it => {
    const art=it.d && sheets[it.d.s], half=art ? art.w/2 : 90, tall=art ? art.h : 150;
    return it.x+half>camx && it.x-half<camx+W && it.y+24>camy && it.y-tall<camy+H;
  };
  const list = [];
  for (const q of M.props) if (vis(q)) { propShadow(q); list.push({ sy: q.sy, prop: q }); }
  for (const k of M.keepers) if (k.npc && vis(k)) { sh.draw('idle', 0, k.x, k.y + 7); list.push({ sy: k.y + 8, keeper: k }); }
  for (const e of G.enemies) { const d = ETYPES[e.type]; if (e.boss) sh.draw('idle', 0, e.x, e.y + 14, { scale: 2 }); else sh.draw('idle', 0, e.x, e.y + (d.fly ? 10 : 7), { alpha: d.fly ? 0.5 : 1 }); list.push({ sy: e.y, e }); }
  if (G.state !== 'over') { sh.draw('idle', 0, p.x, p.y + 7); list.push({ sy: p.y, player: true }); }
  for (const pk of G.pickups) list.push({ sy: pk.kind === 'chest' ? pk.y + 6 : pk.y - 1000, pk });
  list.sort((a, b) => a.sy - b.sy);
  for (const it of list) {
    if (it.prop) drawProp(it.prop);
    else if (it.keeper) sheets[it.keeper.npc].draw(HUB.menu && HUB.menu.t === it.keeper ? 'talk' : 'idle', it.keeper.at + G.time * 1000, it.keeper.x, it.keeper.y, { flip: p.x < it.keeper.x - 2 });
    else if (it.e) {
      const e = it.e, d = ETYPES[e.type], s = sheets[e.type];
      const bob = d.fly ? Math.sin(e.at / 150) * 2 : 0, frozen = G.freeze > 0 && !e.boss;
      if (e.tele > 0) s.drawFrame(s.anim('walk').to, e.x, e.y + bob, { flip: e.flip, alpha: d.alpha });
      else s.draw('walk', frozen ? 0 : e.at, e.x, e.y - (e.boss ? 4 : 0) + bob, { flip: e.flip, white: e.flash > 0, alpha: frozen ? 0.7 : d.alpha });
      if (e.slow > 0 || frozen) { ctx.fillStyle = 'rgba(44,232,245,0.35)'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 6, 12, 12); }
      if (e.burn > 0) { ctx.fillStyle = 'rgba(247,118,34,0.35)'; ctx.fillRect(Math.round(e.x) - 5, Math.round(e.y) - 7 + Math.round(Math.sin(G.time * 20)), 10, 12); }
      if (e.boss) { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(e.x) - 17, Math.round(e.y) + 14, 34, 4); ctx.fillStyle = e.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(Math.round(e.x) - 16, Math.round(e.y) + 15, Math.max(0, Math.round(32 * e.hp / e.maxHp)), 2); }
    } else if (it.player) {
      const shown = p.inv <= 0 || (G.frame % 6) < 3;
      if (shown) sheets[G.hero.sheet].draw(p.anim, p.at, p.x, p.y, { flip: p.flip });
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
  for (const e of G.enemies) if (e.aim) {
    const k = 1 - e.aimT / 0.4, ax = Math.round(e.aim.x), ay = Math.round(e.aim.y);
    ctx.strokeStyle = 'rgba(228,59,68,' + (0.7 + k * 0.3) + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(Math.round(e.x), Math.round(e.y) + 3); ctx.lineTo(ax, ay + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax, ay + 3, 12 - k * 5, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(228,59,68,' + (0.3 + k * 0.5) + ')'; ctx.beginPath(); ctx.arc(ax, ay + 3, 3, 0, 6.283); ctx.fill();
  }
  // a cleared waystone glows: it is the way home
  if (curReg().state === 'cleared' && M.stone) {
    ctx.strokeStyle = `rgba(44,232,245,${0.4 + Math.sin(G.time * 4) * 0.3})`;
    ctx.beginPath(); ctx.arc(M.stone.x, M.stone.y + 4, 16 + Math.sin(G.time * 4) * 2, 0, 6.283); ctx.stroke();
  }
  for (const f of G.fx) sheets[f.sheet].draw(f.anim, f.t, f.x, f.y);
  for (const t of G.texts) text(t.str, Math.round(t.x), Math.round(t.y), t.color, 8, 'center');
  ctx.restore();
  if (curReg().night) { ctx.fillStyle = 'rgba(20,16,70,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (G.begun && curReg().state !== 'cleared' && curReg().T < 60) { ctx.fillStyle = `rgba(60,20,80,${(60 - curReg().T) / 60 * 0.3})`; ctx.fillRect(0, 0, W, H); }
  drawHud();
  if (HUB.menu) drawMenu(HUB.menu, 1 / 60);
  else if (G.state === 'levelup') drawLevelUp();
  else if (G.state === 'choice') drawChoice();
  else if (G.state === 'map') drawMapOverlay();
  else if (G.state === 'pause') { dim(); text('PAUSED', W / 2, H / 2 - 12, '#fee761', 16, 'center'); text('P TO RESUME   M FOR THE MAP', W / 2, H / 2 + 14, '#c0cbdc', 8, 'center'); text(G.risk ? 'Q TO GIVE UP. EVERYTHING AT STAKE IS LOST.' : 'Q TO GIVE UP AND WALK BACK TO THE WARD', W / 2, H / 2 + 30, G.risk ? '#e43b44' : '#8b9bb4', 6, 'center'); }
  else if (G.state === 'over') drawOver();
  else if (G.state === 'clear') drawClear();
  if (touch && G.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 24, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(d, 24);
    ctx.beginPath(); ctx.arc(touch.ox + dx / d * l, touch.oy + dy / d * l, 8, 0, 6.283); ctx.fill();
  }
}
function iconFrame(name) { return name === 'slash' || name === 'lightning' ? 1 : 0; }
function drawIcon(name, x, y, scale) {
  const s = sheets[name], f = iconFrame(name), w = name === 'whip' ? 32 : s.w;
  s.drawFrame(f, x, y, { scale: (scale || 1) * (w >= 24 ? 0.65 : w === 8 ? 1.6 : 1) });
}
function drawPassiveIcon(def, x, y, scale) { if (def.stat) sheets.ui_stat.draw(def.stat, 0, x, y, { scale: (scale || 1) * 1.6 }); else drawIcon(def.icon, x, y, scale); }
function drawHud() {
  const p = G.player, hs = sheets.ui_heart, M = G.map, R = curReg(), ward = inWard(p.x, p.y);
  for (let i = 0; i < p.maxHp / 2; i++) { const v = p.hp - i * 2; hs.draw(v >= 2 ? 'full' : v === 1 ? 'half' : 'empty', 0, 10 + i * 10, 12); }
  const bs = sheets.ui_bar, bx = 6, by = 20, bw = 120;
  bs.draw('left', 0, bx + 4, by + 4); for (let x = bx + 8; x < bx + bw - 8; x += 8) bs.draw('mid', 0, x + 4, by + 4); bs.draw('right', 0, bx + bw - 4, by + 4);
  const fw = Math.round((bw - 4) * clamp(G.xp / G.xpNext, 0, 1));
  if (fw > 0) { ctx.fillStyle = '#2ce8f5'; ctx.fillRect(bx + 2, by + 2, fw, 1); ctx.fillStyle = '#0099db'; ctx.fillRect(bx + 2, by + 3, fw, 2); ctx.fillStyle = '#124e89'; ctx.fillRect(bx + 2, by + 5, fw, 1); }
  text('LV ' + G.level, bx + bw + 6, by, '#fee761');
  const cleared = R.state === 'cleared';
  const qc = !G.begun ? '#8b9bb4' : cleared ? '#63c74d' : R.night ? '#b55088' : R.T < 60 ? '#e43b44' : '#fee761';
  sheets.ui_icons.draw('clock', 0, W / 2 - 34, 12);
  text(!G.begun ? '--:--' : cleared ? 'DAWN' : R.night ? 'NIGHT' : fmtTime(R.T), W / 2 - 26, 8, qc, 10);
  text(G.begun ? fmtTime(G.time) : 'SAFE', W / 2 - 26, 20, '#c0cbdc', 6);
  if (G.risk && (G.frame / 20 | 0) % 2 === 0) text('ALL AT STAKE', W / 2 + 40, 10, '#e43b44', 6);
  sheets.ui_icons.draw('skull', 0, W - 60, 12); text(String(G.kills), W - 52, 8, '#ffffff');
  sheets.coin.drawFrame(0, W - 60, 24); text(String(G.coins), W - 52, 20, '#fee761');
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 36); text(String(G.acorns), W - 52, 32, '#b86f50');
  // the corner map: the region at one pixel per tile, with where you are and what matters
  const mw = Math.round(M.tw / 3), mh = Math.round(M.th / 3), gx = 6, gy = 32;
  ctx.fillStyle = 'rgba(24,20,37,0.65)'; ctx.fillRect(gx - 1, gy - 1, mw + 2, mh + 2);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, gx, gy, mw, mh);
  const mx = t => gx + t / M.tw * mw, my = t => gy + t / M.th * mh;
  if (M.stone) { ctx.fillStyle = cleared ? '#2ce8f5' : R.state === 'awake' ? '#b55088' : '#e43b44'; ctx.fillRect(mx(M.stone.tx) - 1, my(M.stone.ty) - 1, 3, 3); }
  for (const bc of M.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(mx(bc.tx), my(bc.ty), 2, 2); }
  for (const g of M.gates) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(mx(g.tx) - 1, my(g.ty) - 1, 3, 3); }
  if ((G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(mx(p.x / TS) - 1, my(p.y / TS) - 1, 3, 3); }
  text('M', gx + mw + 3, gy + mh - 6, '#8b9bb4', 6);
  // weapon slots (left, empty ones shown) and items (right)
  const slots = maxWeapons(); let i = 0;
  for (const k in G.weapons) {
    const x = 6 + i * 22, y = H - 28, evo = G.weapons[k] >= 6;
    drawPanel(x, y, 22, 22, evo); drawIcon(WEAPONS[k].icon, x + 11, y + 11);
    text(evo ? 'EV' : String(G.weapons[k]), x + 18 - (evo ? 4 : 0), y + 14, evo ? '#f77622' : G.weapons[k] >= 5 ? '#2ce8f5' : '#fee761', 6); i++;
  }
  for (; i < slots; i++) { drawPanel(6 + i * 22, H - 28, 22, 22, false); ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(6 + i * 22 + 3, H - 25, 16, 16); }
  let j = 0;
  for (const k in G.passives) {
    const x = W - 28 - j * 22, y = H - 28;
    drawPanel(x, y, 22, 22, false); drawPassiveIcon(PASSIVES[k], x + 11, y + 11);
    if (G.passives[k] > 1) text(String(G.passives[k]), x + 18, y + 14, '#fee761', 6); j++;
  }
  for (; j < MAX_PASSIVES; j++) { drawPanel(W - 28 - j * 22, H - 28, 22, 22, false); ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(W - 28 - j * 22 + 3, H - 25, 16, 16); }
  let rx = 6; for (const e in G.res) { text(RESONANCE[e].name, rx, H - 36, ELEMENTS[e].color, 5); rx += RESONANCE[e].name.length * 5 + 6; }
  const bosses = G.enemies.filter(e => e.boss);
  bosses.forEach((b, n) => { text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, 30 + n * 14, b.enraged ? '#b55088' : '#e43b44', 6, 'center'); ctx.fillStyle = '#181425'; ctx.fillRect(W / 2 - 61, 38 + n * 14, 122, 6); ctx.fillStyle = b.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(W / 2 - 60, 39 + n * 14, Math.max(0, Math.round(120 * b.hp / b.maxHp)), 4); });
  if (G.banner) { ctx.save(); ctx.globalAlpha = Math.min(1, G.banner.t * 2); text(G.banner.msg, W / 2, 72, G.banner.color, 10, 'center'); ctx.restore(); }
  if (G.questShow > 0 && !bosses.length) text(`${REGION_DEFS[G.regionKey].quest.toUpperCase()}  -  M: MAP`, W / 2, 56, '#fee761', 6, 'center');
  // the prompt line at the foot of the screen
  let prompt = null, pc = '#fee761';
  if (ward && !G.begun) prompt = 'THE OUTER WARD OF CASTLE LUMEN. WALK SOUTH THROUGH THE GATE TO SET OUT.';
  if (HUB.near) prompt = `ENTER: ${HUB.near.who === 'NOTICE BOARD' ? 'READ THE BESTIARY' : 'TALK TO ' + HUB.near.who}`;
  else if (G.nearHome) { prompt = 'ENTER: STEP INTO THE WAYSTONE AND GO HOME'; pc = (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff'; }
  else if (G.nearGate) {
    const g = G.nearGate, r = REGION_DEFS[g.to];
    prompt = g.open ? `${g.label || 'THE GATE'} STANDS OPEN` : `${g.label || 'THE GATE'}: ${r ? r.name : 'BEYOND'} LIES BEYOND`;
    pc = '#8b9bb4';
    if (r && r.future) text('(NOT BUILT YET: ' + r.hint + ')', W / 2, H - 40, '#5a6988', 5, 'center');
  }
  if (prompt && G.state === 'play') text(prompt, W / 2, H - 30, pc, 6, 'center');
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
}
// The region map: the whole of Willow Meadows at two pixels per tile, with everything that matters.
function drawMapOverlay() {
  dim(0.85);
  const M = G.map, p = G.player, R = curReg();
  const sc = Math.max(1, Math.min(Math.floor(464 / M.tw), Math.floor(204 / M.th)));
  const mw = M.tw * sc, mh = M.th * sc, ox = Math.round(W / 2 - mw / 2), oy = 26;
  text(M.name || 'THE REGION', W / 2, 4, '#fee761', 10, 'center');
  text(R.state === 'cleared' ? 'CLEARED. THE WAYSTONE LEADS HOME.' : REGION_DEFS[G.regionKey].quest.toUpperCase(), W / 2, 17, '#c0cbdc', 6, 'center');
  ctx.fillStyle = '#181425'; ctx.fillRect(ox - 2, oy - 2, mw + 4, mh + 4);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, ox, oy, mw, mh);
  const mx = t => ox + t * sc, my = t => oy + t * sc;
  if (M.ward) { ctx.strokeStyle = '#fee761'; ctx.lineWidth = 1; ctx.strokeRect(mx(M.ward.x0 / TS) + 0.5, my(M.ward.y0 / TS) + 0.5, (M.ward.x1 - M.ward.x0) / TS * sc, (M.ward.y1 - M.ward.y0) / TS * sc); }
  for (const bc of M.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(mx(bc.tx) - 1, my(bc.ty) - 1, sc + 2, sc + 2); }
  for (const g of M.gates) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(mx(g.tx) - 1, my(g.ty) - 1, sc + 2, sc + 2); }
  if (M.camp) { ctx.fillStyle = META.camps.ford ? '#feae34' : '#5a6988'; ctx.fillRect(mx(M.camp.tx) - 1, my(M.camp.ty) - 1, sc + 2, sc + 2); }
  for (const q of M.props) if ((q.name === 'chest' || q.name === 'vault') && !q.taken) sheets.chest.draw('closed', 0, mx(q.tx), my(q.ty), { scale: 0.75 });
  if (M.runegate && !M.runegate.open) sheets.rune_gate.draw('closed', 0, mx(M.runegate.tx), my(M.runegate.ty), { scale: 0.75 });
  if (M.stone) sheets.waystone.draw('glow', G.frame * 16, mx(M.stone.tx), my(M.stone.ty));
  if (M.objects.great_gate) { const o = M.objects.great_gate; sheets.ui_lock.draw('locked', 0, mx(o.x), my(o.y)); }
  for (const e of G.enemies) if (e.boss) sheets.ui_glyph.draw('cross', 0, mx(e.x / TS), my(e.y / TS));
  if ((G.frame / 12 | 0) % 2 === 0) sheets.portrait.draw(G.hero.portrait, 0, mx(p.x / TS), my(p.y / TS));
  const y2 = oy + mh + 8;
  text(!G.begun ? 'THE WARD IS SAFE. THE CLOCK STARTS WHEN YOU LEAVE IT.' : R.state === 'cleared' ? 'DAWN. THIS REGION IS YOURS.' : R.night ? 'NIGHT HAS FALLEN' : `${fmtTime(R.T)} UNTIL NIGHTFALL`,
    W / 2, y2, !G.begun ? '#8b9bb4' : R.state === 'cleared' ? '#63c74d' : R.night ? '#b55088' : '#fee761', 8, 'center');
  text(`BEACONS ${R.beacons}/${M.beacons.length} OPEN THE VAULT      GOLD RING = THE WARD      LOCK = THE GREAT GATE`, W / 2, y2 + 14, '#8b9bb4', 6, 'center');
  text('M / ESC: BACK', W / 2, H - 12, '#8b9bb4', 6, 'center');
}
function drawLevelUp() {
  dim();
  text(G.vaultRoll ? 'VAULT TREASURE!' : 'LEVEL UP!', W / 2, 26, '#fee761', 16, 'center');
  text(`CHOOSE A POWER     WEAPONS ${Object.keys(G.weapons).length}/${maxWeapons()}   ITEMS ${Object.keys(G.passives).length}/${MAX_PASSIVES}`, W / 2, 46, '#c0cbdc', 6, 'center');
  for (let i = 0; i < 3; i++) {
    const c = G.choices[i], r = choiceRect(i), sel = i === G.sel;
    drawPanel(r.x, r.y, r.w, r.h, sel);
    const def = c.type === 'evo' ? EVOS[c.key] : c.type === 'weapon' ? WEAPONS[c.key] : PASSIVES[c.key];
    const rarity = c.type === 'evo' ? 'legendary' : c.type === 'weapon' ? (c.lv === 0 ? 'epic' : c.lv === 4 ? 'legendary' : 'rare') : 'common';
    sheets.ui_slot.draw(rarity, 0, r.x + 24, r.y + 23, { scale: 2 });
    if (c.type === 'passive') drawPassiveIcon(def, r.x + 24, r.y + 23, 1.2); else drawIcon(WEAPONS[c.key].icon, r.x + 24, r.y + 23, 1.2);
    const tag = c.type === 'evo' ? 'EVOLVE!' : c.type === 'weapon' ? (c.lv === 0 ? 'NEW!' : c.lv === 4 ? 'MAX' : 'LV ' + (c.lv + 1)) : (c.lv === 0 || def.once ? '' : 'LV ' + (c.lv + 1));
    text(def.name.toUpperCase(), r.x + 50, r.y + 8, c.type === 'evo' ? '#f77622' : sel ? '#fee761' : '#ffffff');
    if (tag) text(tag, r.x + r.w - 12, r.y + 8, tag === 'NEW!' ? '#63c74d' : tag === 'EVOLVE!' ? '#f77622' : '#2ce8f5', 8, 'right');
    text(def.desc, r.x + 50, r.y + 22, '#c0cbdc', 6);
    if (c.type !== 'passive') {
      const el = ELEMENTS[WEAPONS[c.key].elem || 'steel']; text(el.name, r.x + r.w - 12, r.y + 23, el.color, 6, 'right');
      const ev = EVOS[c.key], hasP = ev && G.passives[ev.with];
      if (c.type === 'weapon' && ev) text(`EVOLVES AT LV 5 WITH ${PASSIVES[ev.with].name.toUpperCase()}${hasP ? ' (OWNED!)' : ''}`, r.x + 50, r.y + 34, hasP ? '#63c74d' : '#5a6988', 5);
      const sameEl = Object.keys(G.weapons).filter(k => k !== c.key && (WEAPONS[k].elem || 'steel') === (WEAPONS[c.key].elem || 'steel')).length;
      if (c.type === 'weapon' && c.lv === 0 && sameEl) text(`${el.name} RESONANCE!`, r.x + r.w - 12, r.y + 34, el.color, 5, 'right');
    } else {
      const partner = Object.keys(EVOS).filter(k => EVOS[k].with === c.key && G.weapons[k] && G.weapons[k] < 6);
      if (partner.length) text(`EVOLVES ${partner.map(k => WEAPONS[k].name.toUpperCase()).join(', ')}`, r.x + 50, r.y + 34, '#63c74d', 5);
    }
    if (sel) sheets.ui_cursor.draw('bounce', G.frame * 16, r.x - 8, r.y + 22);
  }
  const rr = rerollRect(); drawPanel(rr.x, rr.y, rr.w, rr.h, G.rerolls > 0);
  text(G.rerolls > 0 ? `R: REROLL (${G.rerolls} LEFT)` : 'NO REROLLS (SHRINE)', rr.x + rr.w / 2, rr.y + 6, G.rerolls > 0 ? '#fee761' : '#5a6988', 6, 'center');
  text('1 2 3 / ARROWS + ENTER / TAP', W / 2, H - 20, '#8b9bb4', 6, 'center');
}
function drawChoice() {
  dim(0.8);
  const c = G.choice, st = runStake(), before = clearedRegions();
  text(c.atStone ? 'THE WAYSTONE HUMS. GO HOME?' : 'THE WAY HOME OPENS', W / 2, 22, '#2ce8f5', 14, 'center');
  drawPanel9('ui_panel_gold', 'gold', W / 2 - 200, 44, 400, 100);
  text('WHAT THIS RUN IS WORTH RIGHT NOW', W / 2, 52, '#fee761', 8, 'center');
  sheets.acorn.draw('idle', G.frame * 16, W / 2 - 96, 70); text(`${st.total} ACORNS  (QUEST BONUS ${st.bonus}, GREED x${G.mods.greed.toFixed(2)})`, W / 2 - 86, 66, '#ffffff', 6);
  const lines = [];
  for (const k of G.cleared) lines.push(`${REGION_DEFS[k].name} CLEARED${regionClears(k) ? '' : ' (FIRST TIME: CHARTED)'}`);
  const newLands = REGION_ORDER.filter(k => !regionClears(k) && G.cleared.includes(k)).length;
  if (newLands) lines.push(`SHRINE BLESSINGS WOULD REACH LV ${Math.min(5, 1 + before + newLands)}`);
  const hc = Object.assign({}, META.heroClears[G.heroKey] || {}); let gain = 0;
  for (const k of G.cleared) if (!hc[k]) { hc[k] = 1; gain++; }
  if (gain) lines.push(`${G.hero.name.toUpperCase()} MASTERY +${gain}`);
  if (G.cleared.includes('meadow') && !heroOpen('violet')) lines.push('VIOLET WOULD JOIN THE HALL OF HEROES');
  lines.slice(0, 5).forEach((l, i) => text(l, W / 2 - 96, 80 + i * 10, '#63c74d', 6));
  if (!c.confirm) {
    text('GO HOME: BANK ALL OF IT IN THE WARD.   PRESS ON: THE GATES OPEN AND ALL OF IT IS AT STAKE.', W / 2, 152, '#c0cbdc', 5, 'center');
    const b0 = choiceBtnRect(0), b1 = choiceBtnRect(1);
    drawPanel(b0.x, b0.y, b0.w, b0.h, c.sel === 0); text('GO HOME', b0.x + b0.w / 2, b0.y + 8, c.sel === 0 ? '#fee761' : '#ffffff', 10, 'center'); text('KEEP EVERYTHING', b0.x + b0.w / 2, b0.y + 26, '#63c74d', 6, 'center');
    drawPanel(b1.x, b1.y, b1.w, b1.h, c.sel === 1); text('PRESS ON', b1.x + b1.w / 2, b1.y + 8, c.sel === 1 ? '#fee761' : '#ffffff', 10, 'center'); text('RISK EVERYTHING', b1.x + b1.w / 2, b1.y + 26, '#e43b44', 6, 'center');
    if (c.sel === 1) text('IF YOU DIE OUT THERE YOU LOSE EVERYTHING ABOVE. NO ACORNS. NO CLEARS. NOTHING.', W / 2, 216, (G.frame / 15 | 0) % 2 ? '#e43b44' : '#ffffff', 6, 'center');
    else text('NIGHT KEEPS COMING AND THE BEASTS KEEP GROWING. ONLY THE WAYSTONE LEADS HOME.', W / 2, 216, '#8b9bb4', 6, 'center');
    sheets.ui_cursor.draw('bounce', G.frame * 16, (c.sel === 0 ? b0.x : b1.x) - 8, b0.y + 20);
    text(`LEFT / RIGHT   ENTER: CHOOSE${c.atStone ? '   ESC: NOT YET' : ''}`, W / 2, H - 14, '#8b9bb4', 6, 'center');
  } else {
    ctx.fillStyle = 'rgba(228,59,68,0.2)'; ctx.fillRect(0, 148, W, 92);
    text('ARE YOU SURE?', W / 2, 150, '#e43b44', 14, 'center');
    text('DIE OUT THERE AND YOU WALK HOME WITH NOTHING.', W / 2, 168, '#ffffff', 6, 'center');
    text(`NOT THE ${st.total} ACORNS. NOT THE CLEARS. NOT THE MASTERY.`, W / 2, 178, (G.frame / 15 | 0) % 2 ? '#e43b44' : '#ffffff', 6, 'center');
    const b0 = { x: W / 2 - 200, y: 192, w: 190, h: 34 }, b1 = { x: W / 2 + 10, y: 192, w: 190, h: 34 };
    drawPanel(b0.x, b0.y, b0.w, b0.h, c.sel === 0); text('NO, TAKE ME HOME', b0.x + b0.w / 2, b0.y + 8, c.sel === 0 ? '#fee761' : '#ffffff', 8, 'center'); text('BANK IT ALL', b0.x + b0.w / 2, b0.y + 22, '#63c74d', 6, 'center');
    drawPanel(b1.x, b1.y, b1.w, b1.h, c.sel === 1); text('YES, RISK IT ALL', b1.x + b1.w / 2, b1.y + 8, c.sel === 1 ? '#e43b44' : '#ffffff', 8, 'center'); text('I KNOW WHAT I AM DOING', b1.x + b1.w / 2, b1.y + 22, '#e43b44', 6, 'center');
    sheets.ui_cursor.draw('bounce', G.frame * 16, (c.sel === 0 ? b0.x : b1.x) - 8, b0.y + 17);
    text('LEFT / RIGHT   ENTER: CHOOSE   ESC: BACK', W / 2, H - 14, '#8b9bb4', 6, 'center');
  }
}
function drawOver() {
  dim();
  const lost = G.lost;
  text(lost ? 'FALLEN. EVERYTHING LOST.' : 'GAME OVER', W / 2, 44, '#e43b44', lost ? 16 : 20, 'center');
  text(`${REGION_DEFS[G.regionKey].name}   SURVIVED ${fmtTime(G.time)}`, W / 2, 80, '#ffffff', 8, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}   COINS ${G.coins}`, W / 2, 96, '#fee761', 8, 'center');
  sheets[G.hero.sheet].drawFrame(6, W / 2, 132, { scale: 3 });
  if (lost) {
    text(`YOU PRESSED ON WITH ${lost.total} ACORNS AT STAKE. THEY ARE GONE.`, W / 2, 160, '#e43b44', 6, 'center');
    text('WHAT YOU LEARNED STAYS: THE BESTIARY, THE CAMPS YOU LIT, THE RECORDS.', W / 2, 176, '#8b9bb4', 6, 'center');
  } else {
    sheets.acorn.draw('idle', G.time * 1000, W / 2 - 60, 168); text(`+${G.earned} ACORNS CARRIED HOME`, W / 2 - 50, 164, '#b86f50');
    const tips = ['THE SHRINE MAKES EVERY RUN A LITTLE STRONGER.', 'FARM THE MEADOWS, THEN GO FOR KINGSHILL.', 'PRESS M FOR THE MAP. PLAN THE ROUTE BEFORE NIGHT.', 'LIGHT THE THREE BEACONS AND THE VAULT OPENS.', 'LIGHT THE FORD CAMP AND YOU CAN SET OUT FROM IT.', 'BEASTS FEAR DIFFERENT THINGS. THE NOTICE BOARD REMEMBERS.', 'A LV 5 WEAPON AND ITS PARTNER ITEM EVOLVE INTO SOMETHING FEARSOME.'];
    text(tips[META.runs % tips.length], W / 2, 186, '#8b9bb4', 6, 'center');
  }
  G.notes.forEach((n, i) => text(n, W / 2, 200 + i * 10, '#63c74d', 6, 'center'));
  if ((G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE WARD', W / 2, 240, '#c0cbdc', 8, 'center');
}
function drawClear() {
  dim(Math.min(0.75, G.clearT * 0.5));
  if (G.clearT < 0.6) return;
  text('HOME SAFE!', W / 2, 40, '#fee761', 18, 'center');
  text(G.cleared.length ? `${G.cleared.map(k => REGION_DEFS[k].name).join(', ')} IN ${fmtTime(G.time)}` : `WALKED HOME AFTER ${fmtTime(G.time)}`, W / 2, 72, '#ffffff', 6, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}`, W / 2, 86, '#c0cbdc', 8, 'center');
  sheets.shadow.draw('idle', 0, W / 2, 134, { scale: 3 }); sheets[G.hero.sheet].draw('walk', G.clearT * 1000, W / 2, 120, { scale: 3 });
  sheets.acorn.draw('idle', G.clearT * 1000, W / 2 - 84, 158); text(`+${G.earned} ACORNS  (QUEST BONUS ${G.bonus})`, W / 2 - 74, 154, '#b86f50');
  G.notes.forEach((n, i) => text(n, W / 2, 176 + i * 10, '#63c74d', 6, 'center'));
  if (G.clearT > 1 && (G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE WARD', W / 2, 240, '#c0cbdc', 8, 'center');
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
  text('2.0 THE REALM', W / 2 + 128, 92, '#c0cbdc', 8, 'center');
  if ((title.t * 2 | 0) % 2 === 0) text('PRESS ENTER OR TAP TO ENTER THE OUTER WARD', W / 2, 126, '#c0cbdc', 8, 'center');
  text('WASD / ARROWS TO MOVE  -  WEAPONS FIRE ON THEIR OWN  -  M FOR THE MAP', W / 2, 148, '#8b9bb4', 6, 'center');
  text('CASTLE LUMEN STANDS SEALED. CLEAR THE MEADOWS, THEN GO HOME RICH OR RISK IT ALL.', W / 2, 160, '#8b9bb4', 6, 'center');
}


// ------------------------------------------------------------ the Ward's keepers and their menus
// The Outer Ward is part of the world, so there is no separate hub screen any more. Keepers stand
// in front of their doors; walking up and pressing Enter opens the same menus the old hub had,
// drawn over a paused game.
const HUB = { menu: null, near: null, t: 0 };
function openKeeper(t) {
  HUB.menu = { kind: t.menu, t, sel: 0, msg: null };
  if (t.menu === 'hall') HUB.menu.sel = Math.max(0, HERO_ORDER.indexOf(META.hero));
  if (t.menu === 'bestiary') HUB.menu.sel = Math.max(0, ENEMY_ORDER.findIndex(k => beast(k).met));
  t.at = 0; SFX.select();
}
function closeMenu() { if (HUB.menu) { HUB.menu.t.at = 0; HUB.menu = null; SFX.select(); } }
function say(msg, bad) { HUB.menu.msg = { text: msg, bad: !!bad, t: 2.4 }; if (bad) SFX.hit(); else SFX.pickup(); }
function spend(cost) { if (META.acorns < cost) { say('NOT ENOUGH ACORNS. THE MEADOWS ARE FULL OF THEM.', true); return false; } META.acorns -= cost; return true; }
function menuItems(m) {
  const items = [];
  if (m.kind === 'shrine') for (const k of STAT_ORDER) {
    const d = STATS[k], lv = statLv(k), cap = statCap(k), maxed = lv >= d.max, capped = lv >= cap;
    items.push({ key: k, name: d.name, desc: d.desc, lv, max: d.max, cap, maxed, capped, req: d.req || 0, cost: maxed ? 0 : d.cost * (lv + 1), icon: (x, y) => sheets[d.sheet || 'ui_stat'].draw(k, 0, x, y, { scale: 2 }) });
  } else if (m.kind === 'shop') for (const it of SHOPS[m.t.shop]) {
    items.push(Object.assign({}, it, { owned: META.boosts[it.key] || 0, icon: (x, y) => drawIcon(it.icon, x, y) }));
  } else if (m.kind === 'unlocks') for (const u of UNLOCKS) {
    const owned = !!META.unlocks[u.key], gated = (u.req || 0) > clearedRegions();
    items.push(Object.assign({ owned, gated, icon: (x, y) => { const s = sheets[u.weapon]; s.drawFrame(iconFrame(u.weapon), x, y, { alpha: owned ? 1 : 0.5 }); } }, u));
  } else if (m.kind === 'setout') for (const s of spawnPoints()) {
    items.push({ key: s.key, name: s.name, desc: s.desc, open: s.open, cost: 0,
      icon: (x, y) => (s.key === 'ward' ? sheets.town_gate.drawFrame(0, x, y, { scale: 0.35 }) : s.key === 'camp' ? sheets.beacon.draw('lit', HUB.t * 1000, x, y) : sheets.waystone.draw('glow', HUB.t * 1000, x, y)) });
  }
  return items;
}
function menuCols(n) { return n > 6 ? 2 : 1; }
function menuRect() { return { x: 32, y: 16, w: 416, h: 196 }; }
function rowRect(i, n) {
  const r = menuRect(), cols = menuCols(n), rows = Math.ceil(n / cols), colW = (r.w - 16) / cols, col = Math.floor(i / rows), row = i % rows, step = rows > 6 ? 22 : 26;
  return { x: r.x + 8 + col * colW, y: r.y + 26 + row * step, w: colW - 4, h: step - 2 };
}
function heroCard(i) { const cx = 240 + (i - 1.5) * 104; return { x: cx - 50, y: 34, w: 100, h: 150, cx }; }
function menuConfirm() {
  const m = HUB.menu, items = menuItems(m), it = items[m.sel];
  if (m.kind === 'shrine') {
    if (it.maxed) return say(`${it.name.toUpperCase()} IS ALREADY AT ITS PEAK.`, true);
    if (it.capped) return say(it.cap === 0 ? `CHART ${it.req} REGION${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CHART ANOTHER REGION TO DEEPEN ${it.name.toUpperCase()}.`, true);
    if (!spend(it.cost)) return;
    META.stats[it.key] = it.lv + 1; saveMeta(); say(`THE MEADOW ANSWERS. ${it.name.toUpperCase()} IS NOW LV ${it.lv + 1}.`);
    if (it.key === 'reroll') G.rerolls = statLv('reroll');
    if (it.key === 'armor') { G.player.maxHp += 2; G.player.hp += 2; }
  } else if (m.kind === 'shop') {
    if (it.owned >= 3) return say('YOU CAN ONLY CARRY THREE OF THOSE.', true);
    if (!spend(it.cost)) return;
    META.boosts[it.key] = it.owned + 1; saveMeta(); say(`${it.name.toUpperCase()} PACKED. IT IS SPENT WHEN YOU LEAVE THE WARD.`);
  } else if (m.kind === 'unlocks') {
    if (it.owned) return say('YOU HAVE READ THAT ONE ALREADY.', true);
    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} REGIONS ARE CHARTED.`, true);
    if (!spend(it.cost)) return;
    META.unlocks[it.key] = true; saveMeta(); say(`${it.name.toUpperCase()} JOINS THE POWER POOL.`);
  } else if (m.kind === 'setout') {
    if (!it.open) return say(it.key === 'camp' ? 'LIGHT THE FORD CAMP OUT IN THE FIELD FIRST.' : 'CLEAR KINGSHILL AND CARRY IT HOME FIRST.', true);
    HUB.menu = null; startRun(it.key);
  } else if (m.kind === 'hall') {
    const k = HERO_ORDER[m.sel];
    if (!k) return say(`${FUTURE_HERO.blurb}. ${FUTURE_HERO.hint}.`, true);
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);
    META.hero = k; saveMeta(); say(`${HEROES[k].name.toUpperCase()} STEPS FORWARD. GOOD CHOICE.`);
    const keep = { x: G.player.x, y: G.player.y };
    newGame('ward'); G.player.x = keep.x; G.player.y = keep.y;
    HUB.menu = null;
  }
  else closeMenu();
}
function menuMove(d, axis) {
  const m = HUB.menu;
  if (m.kind === 'hall') { if (axis === 'x') { m.sel = (m.sel + d + 4) % 4; SFX.select(); } return; }
  if (m.kind === 'bestiary') { const n = ENEMY_ORDER.length, c = BEAST_COLS; m.sel = axis === 'x' ? (m.sel + d + n) % n : clamp(m.sel + d * c, 0, n - 1); SFX.select(); return; }
  if (!['shrine', 'shop', 'unlocks', 'setout'].includes(m.kind)) return;
  const n = menuItems(m).length, rows = Math.ceil(n / menuCols(n));
  if (axis === 'x') { if (menuCols(n) === 1) return; m.sel = (m.sel + d * rows + n) % n; } else m.sel = (m.sel + d + n) % n;
  SFX.select();
}
function hubPress(k) {
  const m = HUB.menu;
  if (k === 'Escape' || k === 'Backspace' || k === 'q' || k === 'Q') return closeMenu();
  if (k === 'ArrowUp' || k === 'w' || k === 'W') menuMove(-1, 'y');
  else if (k === 'ArrowDown' || k === 's' || k === 'S') menuMove(1, 'y');
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') menuMove(-1, 'x');
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') menuMove(1, 'x');
  else if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') menuConfirm();
}
function menuClick(p) {
  const m = HUB.menu, r = menuRect(), inside = q => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h;
  if (!inside(r) && !(p.y >= 216 && p.y < 264)) return closeMenu();
  if (m.kind === 'hall') { for (let i = 0; i < 4; i++) if (inside(heroCard(i))) { if (m.sel === i) menuConfirm(); else { m.sel = i; SFX.select(); } return; } return; }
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
function canAffordAt(t) {
  if (t.menu === 'shrine') return STAT_ORDER.some(k => statLv(k) < statCap(k) && META.acorns >= STATS[k].cost * (statLv(k) + 1));
  if (t.menu === 'shop') return SHOPS[t.shop].some(it => (META.boosts[it.key] || 0) < 3 && META.acorns >= it.cost);
  if (t.menu === 'unlocks') return UNLOCKS.some(u => !META.unlocks[u.key] && (u.req || 0) <= clearedRegions() && META.acorns >= u.cost);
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
  else if (m.kind === 'bestiary') { drawBestiary(m); help = 'ARROWS: BEAST  ESC: LEAVE'; }
  else if (m.kind === 'setout') { drawList(m); help = 'ARROWS  ENTER: SET OUT  ESC: STAY'; }
  else if (m.kind === 'talk') { help = 'ENTER / ESC: LEAVE'; sheets[t.npc].draw('talk', t.at + HUB.t * 1000, W / 2, 110, { scale: 4 }); }
  else drawList(m);
  text(help, W / 2, r.y + r.h - 12, '#8b9bb4', 6, 'center');
  drawPanel9('ui_panel_gold', 'wood', 32, 216, 416, 48);
  if (t.npc) sheets[t.npc].draw('talk', t.at + HUB.t * 1000, 56, 240, { scale: 2 });
  else if (t.prop) sheets[t.prop.d.s].draw(t.prop.d.a, HUB.t * 1000, 56, 240, { scale: Math.min(2, 64 / sheets[t.prop.d.s].w, 64 / sheets[t.prop.d.s].h) });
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
    text(it.name.toUpperCase(), r.x + 26, r.y + 4, sel ? '#fee761' : it.open === false ? '#8b9bb4' : '#ffffff');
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
    } else if (m.kind === 'setout') {
      if (it.open) { sheets.ui_glyph.draw('arrow_sel', 0, rx - 8, r.y + 12); text('OPEN', rx - 18, r.y + 4, '#63c74d', 6, 'right'); }
      else sheets.ui_lock.draw('locked', 0, rx - 8, r.y + 12);
    } else {
      sheets.ui_lock.draw(it.owned ? 'open' : 'locked', 0, rx - 8, r.y + 12);
      if (it.owned) sheets.ui_glyph.draw('check', 0, rx - 26, r.y + 8);
      else if (it.gated) text(`${it.req} REGIONS`, rx - 18, r.y + 4, '#8b9bb4', 6, 'right');
      else acornTag(rx - 18, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    }
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, r.x - 6, r.y + 12);
  }
}
function drawHall(m) {
  {   // the hero who arrives with a later region
    const c = heroCard(3), sel = m.sel === 3;
    drawPanel(c.x, c.y, c.w, c.h, sel);
    drawPanel9('ui_panel_gold', 'wood', c.cx - 22, c.y + 6, 44, 44);
    sheets.portrait.draw('locked', 0, c.cx, c.y + 28, { scale: 2, alpha: 0.5 });
    text(FUTURE_HERO.name, c.cx, c.y + 54, sel ? '#fee761' : '#8b9bb4', 8, 'center');
    wrap(FUTURE_HERO.blurb, 16).forEach((l, j) => text(l, c.cx, c.y + 72 + j * 9, '#5a6988', 6, 'center'));
    wrap(FUTURE_HERO.hint, 16).forEach((l, j) => text(l, c.cx, c.y + 100 + j * 9, '#5a6988', 5, 'center'));
    text('SOMEDAY', c.cx, c.y + 130, '#5a6988', 6, 'center');
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, c.x - 6, c.y + 60);
  }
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
  text('STARS = REGIONS CLEARED WITH THAT HERO. EACH STAR TEACHES THEM SOMETHING NEW.', W / 2, 188, '#8b9bb4', 5, 'center');
}
function drawRecords() {
  const b = META.best;
  const rows = [['RUNS / DEATHS', `${META.runs} / ${META.deaths}`], ['LONGEST RUN', fmtTime(b.time)], ['MOST KILLS', String(b.kills)],
    ['TOTAL KILLS', String(META.kills)], ['ACORNS EARNED', String(META.earned)], ['ACORNS LOST TO RISK', String(META.lost)],
    ['CAMPS LIT', String(Object.keys(META.camps).length)]];
  rows.forEach((r, i) => { text(r[0], 130, 36 + i * 13, '#c0cbdc', 7); text(r[1], 330, 36 + i * 13, '#fee761', 7, 'right'); });
  REGION_ORDER.forEach((k, i) => {
    const st = META.regions[k], y = 132 + i * 13;
    text(REGION_DEFS[k].name, 130, y, '#ffffff', 6);
    text(st ? `CLEARED x${st.clears}  BEST ${fmtTime(st.best)}` : 'NOT YET CHARTED', 330, y, st ? '#63c74d' : '#8b9bb4', 6, 'right');
  });
  for (const k of ['woods', 'marsh']) {
    const i = REGION_ORDER.length + ['woods', 'marsh'].indexOf(k), y = 132 + i * 13;
    text(REGION_DEFS[k].name, 130, y, '#5a6988', 6); text('BEYOND THE GATE, NOT BUILT', 330, y, '#5a6988', 6, 'right');
  }
  sheets.npc_marta.draw('idle', HUB.t * 1000, 80, 100, { scale: 3 });
  sheets.chicken.draw('idle', HUB.t * 1000, 400, 150, { scale: 2 });
  text(META.runs ? (META.deaths > META.runs / 2 ? 'DYING IS HOW THE REALM LEARNS.' : 'TO THE NEXT ONE!') : 'NO STORIES YET. GO MAKE SOME!', 240, 190, '#8b9bb4', 6, 'center');
}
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
  const name = d.title || k.toUpperCase();
  text(name, 60, y0, '#fee761', 8); if (d.boss) text('BOSS', 60 + name.length * 8 + 8, y0 + 1, '#e43b44', 6);
  text(`HP ${d.hp}  SPEED ${d.speed}  DAMAGE ${d.dmg}  XP ${d.xp}`, 60, y0 + 13, '#c0cbdc', 6);
  wrap(d.about.toUpperCase(), 60).slice(0, 2).forEach((l, j) => text(l, 60, y0 + 25 + j * 8, '#8b9bb4', 6));
  const tag = (label, list, x) => {
    text(label, x, y0 + 50, '#8b9bb4', 6);
    if (!list || !list.length) { text('NOTHING', x + 44, y0 + 50, '#8b9bb4', 6); return; }
    let cx = x + 44;
    for (const el of list) { const known = b.known[el]; text(known ? ELEMENTS[el].name : '???', cx, y0 + 50, known ? ELEMENTS[el].color : '#8b9bb4', 6); cx += (known ? ELEMENTS[el].name.length : 3) * 6 + 8; }
  };
  tag('WEAK', d.weak, 60); tag('SHRUGS', d.resist, 250);
  text(`SLAIN ${b.kills}`, 420, y0, b.kills ? '#63c74d' : '#8b9bb4', 6, 'right');
}

// ------------------------------------------------------------ main loop
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
  ctx.imageSmoothingEnabled = false;
  if (screen === 'title') renderTitle(dt);
  else { if (G.fast) { for (let i = 0; i < 4 && G && screen === 'run'; i++) update(dt); } else update(dt); if (G && screen === 'run') render(); }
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
    if (G.state === 'over' || G.state === 'clear' || G.state === 'choice' || HUB.menu) break;
    update(dt);
  }
  if (G && screen === 'run') render();
  return G ? { t: Math.floor(G.time), state: G.state, hp: G.player.hp, maxHp: G.player.maxHp, lv: G.level, kills: G.kills, enemies: G.enemies.length, weapons: G.weapons, passives: G.passives, night: G.night, bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned,
    begun: G.begun, ward: inWard(G.player.x, G.player.y), cleared: G.cleared, risk: G.risk, rerolls: G.rerolls,
    res: Object.keys(G.res), beacons: curReg().beacons, gates: G.map.gates.filter(g => g.open).length, near: HUB.near && HUB.near.who } : null;
}
function dbgRender() { if (screen === 'run' && G) render(); else renderTitle(0.016); present(); }
function dbgMenu(kind) {
  if (!G) returnToWard();
  const t = G.map.keepers.find(t => t.menu === kind);
  if (t) openKeeper(t); else HUB.menu = { kind, t: { who: kind.toUpperCase(), title: kind.toUpperCase(), line: '', menu: kind }, sel: 0, msg: null };
  dbgRender();
}
if (DBG) window.__MS = {
  tick, render: dbgRender, menu: dbgMenu, get G() { return G; }, META, REGION_DEFS, HEROES, WEAPONS, ETYPES, EVOS, PROPS,
  start: k => startRun(k || 'ward'), ward: () => returnToWard(), save: saveMeta,
  reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); },
  choose: c => { if (G && G.state === 'choice') { if (c === 'home') goHome(); else pressOn(); } },
  warp: (x, y) => { G.player.x = x * TS + 8; G.player.y = y * TS + 8; if (!G.begun && !inWard(G.player.x, G.player.y)) beginRun(); },
  toStone: () => { const st = G.map.stone; G.player.x = st.x; G.player.y = st.y + TS * 3; if (!G.begun) beginRun(); },
  inspect: (x,y) => { if(!G) returnToWard(); HUB.menu=null; G.state='review'; G.player.x=x*TS+8; G.player.y=y*TS+8; G.enemies=[]; },
  inspectStep: (dx,dy) => { if(!G || G.state!=='review') return; const p=G.player; for(let i=0;i<16;i++){if(!footBlocked(p.x+dx,p.y))p.x+=dx;if(!footBlocked(p.x,p.y+dy))p.y+=dy;} },
  obj: k => G.map.objects[k],
  get screen() { return screen; },
  get HUB() { return HUB; },
  press: k => onPress(k),
};
const fontReady = (document.fonts && document.fonts.load) ? document.fonts.load('8px "Press Start 2P"').catch(() => 0) : Promise.resolve();
Promise.all([loadAll(), Promise.race([fontReady, new Promise(r => setTimeout(r, 2500))])]).then(() => {
  document.getElementById('loading').hidden = true; canvas.focus(); requestAnimationFrame(loop);
});
})();
