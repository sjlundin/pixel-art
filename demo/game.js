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
// hover (storm cloud: keeps above you and drops bolts), tank (knockback resist), boss (immune to knockback and to the
// crowd's shoving, walks through terrain). `about` = bestiary line.
const ETYPES = {
  ww_briarling:{hp:9,speed:29,dmg:1,xp:2,r:6,weak:['fire'],about:'A grumpy walking tangle of leaves.'},
  ww_acorn_hopper:{hp:8,speed:25,dmg:1,xp:2,r:6,hop:true,weak:['frost'],about:'A restless acorn that hops through the roots.'},
  ww_briar_captain:{hp:100,speed:40,dmg:1,xp:12,r:11,hop:true,weak:['frost'],about:'The lodge raider. A broad acorn shield and amber crest mark its leader.'},
  ww_lantern_moth:{hp:5,speed:43,dmg:1,xp:3,r:5,fly:true,wobble:true,weak:['shock'],about:'A warm light with restless wings.'},
  ww_hollow_oak_boss:{hp:650,speed:19,dmg:3,xp:110,r:13,boss:true,title:'THE HOLLOW OAK',weak:['fire'],about:'An ancient crowned root-king. Calls briarlings to its side.'},
  shroomp: { hp: 6, speed: 26, dmg: 1, xp: 1, r: 6, weak: ['fire'], about: 'A walking mushroom. Slow, dim and very numerous.' },
  slime: { hp: 5, speed: 20, dmg: 1, xp: 1, r: 6, hop: true, weak: ['frost'], about: 'Hops in bursts. Sticks to your boots.' },
  bat: { hp: 3, speed: 52, dmg: 1, xp: 2, r: 5, fly: true, wobble: true, weak: ['shock'], about: 'Fast and wobbly. Flies over anything.' },
  ghost: { hp: 9, speed: 32, dmg: 1, xp: 3, r: 6, fly: true, alpha: 0.85, weak: ['fire', 'holy'], resist: ['steel'], about: 'Drifts through trees and graves alike.' },
  skeleton: { hp: 18, speed: 30, dmg: 2, xp: 4, r: 6, weak: ['fire', 'holy'], resist: ['frost'], about: 'Old bones that refuse to stay buried.' },
  spiny: { hp: 10, speed: 90, dmg: 2, xp: 4, r: 6, charger: true, weak: ['frost'], about: 'Winds up, then rolls at you. Step off the red line.' },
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
// Weapons. `locked` ones join the pool through shops or quest rewards; `hero` ones are that hero's exclusive
// and join the pool at mastery rank 1 (a stage cleared with that hero). `elem` defaults to steel.
// `melee` weapons knock a beast out of a telegraphed attack when they hit (see interruptEnemy).
const WEAPONS = {
  slash: { name: 'Star Sword', desc: 'Sweep a sword at the nearest foe', upgrades: ['Sweep a sword at the nearest foe', 'Faster cuts leave a bright silver trail', 'A wider sweep with a sharp cyan edge', 'Follow each swing with a returning cut', 'Golden sparks trace your strongest cuts'], icon: 'slash', cd: L(750, 680, 610, 540, 440), dmg: L(4, 5, 6, 8, 10), melee: true },
  fireball: { name: 'Fireball', desc: 'Shoots the nearest enemy', icon: 'fireball', cd: L(1300, 1150, 1000, 900, 700), dmg: L(4, 5, 6, 8, 10), count: L(1, 1, 2, 2, 3), elem: 'fire' },
  // Keep 3 damage: a bat takes one hit and a shroomp takes both passes.
  // Ease only the opening cadence; Lv 3+, piercing and Fern's extra rang stay intact.
  boomerang: { name: 'Boomerang', desc: 'Pierces out and back. Move to steer the return', icon: 'boomerang', cd: L(2150, 1850, 1500, 1300, 1000), dmg: L(3, 4, 5, 6, 8), count: L(1, 1, 2, 2, 3) },
  star: { name: 'Super Star', desc: 'Stars orbit around you', icon: 'star', cd: L(0, 0, 0, 0, 0), dmg: L(2, 2, 3, 3, 4), count: L(1, 2, 3, 4, 5), elem: 'holy' },
  lightning: { name: 'Thunder', desc: 'Strikes random enemies', icon: 'lightning', cd: L(2300, 2100, 1900, 1600, 1200), dmg: L(8, 10, 12, 15, 20), count: L(1, 1, 2, 2, 3), locked: true, elem: 'shock' },
  axe: { name: 'Battle Axe', desc: 'Thrown high, hits hard', icon: 'axe', cd: L(1700, 1500, 1350, 1200, 950), dmg: L(6, 7, 9, 11, 14), count: L(1, 2, 2, 3, 4), locked: true },
  bomb: { name: 'Bob-Bomb', desc: 'Drops a bomb. Stand back!', icon: 'bomb', cd: L(2800, 2500, 2200, 2000, 1600), dmg: L(10, 12, 15, 18, 25), locked: true, elem: 'fire' },
  orb: { name: 'Magic Orb', desc: 'Homing orbs of light', icon: 'orb', cd: L(1200, 1050, 950, 800, 600), dmg: L(2, 3, 3, 4, 5), count: L(1, 1, 2, 2, 3), locked: true, elem: 'holy' },
  holy_book: { name: 'Unholy Book', desc: 'Wide orbit that shoves crowds back', icon: 'holy_book', cd: L(0, 0, 0, 0, 0), dmg: L(3, 4, 5, 6, 8), count: L(1, 1, 2, 2, 3), locked: true, elem: 'holy' },
  hammer: { name: 'Sky Hammer', desc: 'Flies straight, hits like a wall', icon: 'hammer', cd: L(1800, 1600, 1400, 1200, 950), dmg: L(8, 10, 12, 15, 20), count: L(1, 1, 2, 2, 3), hero: 'pip' },
  whip: { name: 'Vine Whip', desc: 'A long lash out to the side', icon: 'whip', cd: L(900, 800, 720, 640, 520), dmg: L(5, 6, 8, 10, 13), hero: 'fern', melee: true },
  ice_shard: { name: 'Ice Bloom', desc: 'A growing snowflake bursts, slowing an area', icon: 'ice_shard', cd: L(2200, 2100, 2000, 1850, 1650), dmg: L(2, 3, 4, 9, 15), count: L(1, 1, 1, 1, 1), radius: L(32, 36, 40, 46, 54), slow: L(2, 2.3, 2.6, 2.8, 3), hero: 'violet', elem: 'frost' },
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
  amount: { name: 'Duplicator', desc: '+1 projectile', stat: 'amount', max: 2, vault: true },   // vault treasure: never on a level-up card, always in the vault chest
  haste: { name: 'Wing Boots', desc: '+8% move speed', stat: 'haste' },
  luck: { name: 'Clover', desc: 'Beasts drop more', stat: 'luck' },
};
const MAX_PASSIVE_LV = 3, MAX_PASSIVES = 4, BASE_WEAPON_SLOTS = 3;   // a 4th weapon slot is the shrine's Arsenal blessing
// Evolutions: a Lv 5 weapon plus its partner passive (any level) offers a legendary card that turns the weapon into
// something much bigger. Numbers are multipliers on the Lv 5 stats; flags are picked up by the weapon code.
// This is the first tier of "combinations that scale hard"; see docs/GAME_DESIGN.md section 6 for the plan.
const EVOS = {
  slash: { name: 'Star Sword', desc: 'Mastered cuts with a golden edge', with: 'might', dmg: 1.6, area: 1.2 },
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
  ice_shard: { name: 'Blizzard', desc: 'Twin ice blooms burst into a wider, lasting chill', with: 'cooldown', dmg: 1.5, count: 1, area: 1.2, slow: 3.5 },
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
  woods: { name:'WHISPERING WOODS', quest:'Wake the Hollow Oak beneath the ancient roots', tier:2, hpMul:1.7,
    limit:8*60, bonus:[90,35], bosses:['ww_hollow_oak_boss'],
    pool:m=>m<1?['ww_briarling','ww_acorn_hopper']:m<3?['ww_briarling','ww_acorn_hopper','ww_lantern_moth']:['ww_briarling','ww_acorn_hopper','ww_lantern_moth','beetle'] },
  hollow:{name:'HAUNTED HOLLOW',tier:3,future:true,hint:'THE MAUSOLEUM LIES BEYOND THE LYCH GATE'},
  marsh: { name: 'REEDMARSH', tier: 2, future: true, hint: 'THE MARSH HAG SINGS AT THE SUNKEN CHAPEL' },
};
const REGION_ORDER = ['meadow','woods'];

// ---------------------------------------------------------------- terrain
const SOLID_CH = new Set('XMhFw#');
const GRASSY = new Set("G,'o"), PATHY = new Set('p'), COBBLE = new Set('cq'), WATERY = new Set('w~=');
const CANOPY = new Set('F'), HEDGE = new Set('h'), CLIFFY = new Set('XM#'), MOUNTAIN = new Set('#'), CROP = new Set('fd');
const FACE_H = 2;            // a raised mass shows two courses of face on its south side
const TSHEETS = ['mw_tiles', 'mw_tiles_village', 'mw_tiles_pond', 'mw_tiles_cliff', 'tiles_canopy', 'mw_tiles_farm', 'mw_tiles_stair', 'mw_tiles_desert', 'mw_water', 'mw_ground', 'zen_gravel', 'zen_path', 'ww_ground', 'ww_stream', 'ww_construction'];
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
  beacon: { s: 'beacon', a: 'unlit', anchor: 'base', scale: 2, shadow: 1.6 },
  campfire: { s: 'beacon', a: 'lit', anchor: 'tile', shadow: 1.2 },
  vault: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  chest: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  runegate: { s: 'mw_vault_arch', a: 'closed', anchor: 'base', shadow: 0, solid: [3, 1] },
  gate: { s: 'mw_trail_gate', a: 'closed', anchor: 'base', shadow: 0, solid: [1, 1] },
  house: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2] },
  barn: { s: 'farm_barn', a: 'open', anchor: 'base', shadow: 0, solid: [5, 2] },
  windmill: { s: 'mw_great_windmill', a: 'spin', anchor: 'base', shadow: 0, solid: [2, 2] },
  hero_hall: { s: 'hero_hall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_greta', who: 'GRETA', menu: 'hall', title: 'HALL OF HEROES', line: 'Pick your champion. Each hero grows on their own: clear a region with one and they learn a new trick.' },
  smithy: { s: 'smithy', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_brann', who: 'BRANN', menu: 'shop', shop: 'smithy', title: 'THE SMITHY', line: 'Tempered steel for your next run. It will not last past one, mind.' },
  tavern: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_marta', who: 'MARTA', menu: 'records', title: 'THE TAVERN', line: 'Sit down, hero. Every death is a story here, and the realm loves a story.' },
  apothecary: { s: 'apothecary', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_morrel', who: 'MORREL', menu: 'shop', shop: 'apothecary', title: 'THE APOTHECARY', line: 'Brews and tonics! One dose lasts one run. Do not drink two.' },
  library: { s: 'library', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_elwin', who: 'ELWIN THE WIZARD', menu: 'unlocks', title: 'MOONLEAF SPELL PAVILION', line: 'Thunder, enchanted orbs and ancient spellbooks. Bring acorns, apprentice, and I will teach you their magic.' },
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
// Keep service IDs and save data stable while giving each place its own architecture.
const GARDEN_BUILDINGS={hero_hall:'dojo',smithy:'forge',tavern:'tea_house',apothecary:'herbs',library:'wizard_house',market_stall:'market'};
for(const [name,art] of Object.entries(GARDEN_BUILDINGS)) Object.assign(PROPS[name],{s:'zen_'+art,a:'idle',solid:[name==='hero_hall'||name==='tavern'?5:3,2]});
for(const d of Object.values(PROPS)) if(d.npc) d.npc=d.npc.replace('npc_','garden_');
Object.assign(PROPS.hero_hall,{menu:'talk',title:'THE GARDEN DOJO',who:'GRETA THE CAPTAIN',line:'Your companions gather in the town square. Talk to the hero you want to play.'});
Object.assign(PROPS.smithy,{who:'BRANN THE SMITH',line:'Blades and supplies for your next run. My axe and bomb blueprints unlock weapons permanently.'});
Object.assign(PROPS.tavern,{title:'MAPLE TEA HOUSE',who:'MARTA THE HOST'});
Object.assign(PROPS.apothecary,{who:'MORREL'});
for(const name of ['lantern','bridge_deck','bridge_rail','torii','pine','maple','cherry','bamboo','stone','koi']) {
  PROPS['zen_'+name]={s:'zen_'+name,a:'idle',anchor:name==='koi'?'tile':'base',shadow:0};
  if(['pine','maple','cherry','bamboo','stone'].includes(name)) PROPS['zen_'+name].solid=[1,1];
  if(name==='bridge_rail') PROPS['zen_'+name].solid=[7,1];
}
PROPS.zen_foot={s:'zen_stone',a:'idle',anchor:'base',shadow:0,solid:[1,1],hidden:true};
const GARDEN_SERVICES={hero_hall:['heroes','HEROES'],smithy:['forge','WEAPONS & SUPPLIES'],tavern:['tea','TEA HOUSE & RECORDS'],apothecary:['herbs','POTIONS'],library:['spells','SPELLS'],shrine:['blessings','BLESSINGS'],market_stall:['market','MARKET']};
for(const [building,[symbol,label]] of Object.entries(GARDEN_SERVICES)) {
  PROPS[building].service=label;
  PROPS['zen_sign_'+symbol]={s:'zen_service_sign',a:symbol,anchor:'base',shadow:0};
}
// Farm art is addressable by sheet or sheet__tag, matching its portable catalog.
// Low crops, supplies and ambient animals remain non-solid. Gate art is decorative.
const FARM_SOLID={farm_barn:[5,2],farm_granary:[2,1],farm_drying_shed:[3,1],farm_grain_wagon:[2,1],
  farm_hayrick:[1,1],farm_cider_press:[1,1],farm_flour_bench:[2,1],farm_tool_rack:[1,1],
  farm_henhouse:[1,1],farm_dovecote:[1,1],farm_grindstone:[1,1],farm_water_pump:[2,1]};
for(const m of A.manifest.filter(m=>m.name.startsWith('farm_'))) {
  for(const a of m.anims) {
    const d={s:m.name,a:a.name,anchor:m.kind==='tileset'?'tile':'base',shadow:0};
    if(FARM_SOLID[m.name])d.solid=FARM_SOLID[m.name];
    PROPS[m.name+'__'+a.name]=d;
    if(a===m.anims[0])PROPS[m.name]=d;
  }
}
for(const m of A.manifest.filter(m=>['life_plants','life_trees'].includes(m.name)))for(const a of m.anims)
  PROPS[m.name+'__'+a.name]={s:m.name,a:a.name,anchor:'base',shadow:m.name==='life_trees'?1.2:0};
const MINI_COL = {
  G: '#63c74d', ',': '#7bd15b', "'": '#3e8948', o: '#8ccd78', p: '#e4a672', c: '#8b9bb4',
  q: '#c0cbdc', S: '#c0cbdc', w: '#124e89', '~': '#0099db', '=': '#b86f50', X: '#5a6988',
  '#': '#3a4466', M: '#c0cbdc', h: '#265c42', f: '#fee761', d: '#743f39', R: '#8b9bb4',
  s: '#f5cba0', F: '#1a3e2e',
};

for(const m of A.manifest.filter(m=>m.name.startsWith('ww_')))for(const a of m.anims){
  const d={s:m.name,a:a.name,anchor:m.kind==='tileset'?'tile':'base',shadow:0};
  const solids={ww_ranger_lodge:[5,2],ww_woodcutter_lodge:[5,2],ww_hollow_oak:[7,2],ww_tall_oak:[1,1],ww_trees:[1,1],ww_mirror_spring:[3,1],ww_log_stack:[2,1],ww_axe_block:[1,1],ww_supply_cart:[2,1],ww_sawhorse:[2,1]};
  if(solids[m.name])d.solid=solids[m.name];PROPS[m.name+'__'+a.name]=d;if(a===m.anims[0])PROPS[m.name]=d;
}
PROPS.ww_bridge_rail={s:'ww_construction',a:'rail_n',anchor:'base',shadow:0,solid:[1,1]};
function woodsGround(ch,get,x,y){
  if(ch==='w'){const mask=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]].reduce((m,[dx,dy,b])=>m|(get(x+dx,y+dy)!=='w'?b:0),0);return [13,tframe('ww_stream','shore_'+String(mask).padStart(2,'0'))];}
  if(ch==='=')return [14,tframe('ww_construction','deck')];
  if(ch==='M')return [14,tframe('ww_construction','stone_face')];
  return [12,tframe('ww_ground',ch==='F'?'root_soil':ch==='p'?'path_fill':ch==='q'||ch==='M'?'old_paving':hash(x,y,321)<.025?'moss':'clearing')];
}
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
    const [s, f] = key==='woods'?woodsGround(ch,get,x,y):groundTile(ch, get, x, y);
    gs[i] = s; gf[i] = f;
    if (SOLID_CH.has(ch)) solid[i] = 1;
    if (ch === "'") deco[i] = tframe('tiles', 'tallgrass');
  }
  M.landscape = new Map();
  for(const [x,y,s,a] of src.landscape||[]) {
    const i=y*tw+x;
    if(!M.landscape.has(i))M.landscape.set(i,[]);
    M.landscape.get(i).push({s,f:tframe(s,a),alpha:s==='ww_ground'?.35:a.startsWith('grass_meadow_')||s==='life_edges'&&a.startsWith('grass_')?.4:1});
    deco[i]=-1;
  }
  // props: resolve art, block what should block, and pull the gameplay ones out into their own lists
  const placed=src.props.slice();
  for (let py=0;py<th;py+=2) for (let px=(py/2)%2;px<tw;px+=2) if(get(px,py)==='F') placed.push([px,py,key==='woods'?'ww_canopy__crown_'+Math.floor(hash(px,py,32)*4):'_canopy']);
  for (let py=0;py<th;py+=2) for(let px=0;px<tw;px++) if(get(px,py)==='f') placed.push([px,py,'_wheat']);
  for (const [px, py, name0] of placed) {
    let name = name0;
    if (name === 'oak' && hash(px, py, 17) < 0.45) name = 'oak2';
    let d = PROPS[name];
    if (!d) throw new Error('Unknown prop: '+name);
    if(key==='woods'){
      const special={beacon:['ww_beacon','unlit'],waystone:['ww_waystone','glow'],chest:['ww_root_chest','closed'],vault:['ww_root_chest','closed'],runegate:['ww_root_barrier','closed'],gate:['ww_root_barrier','closed']};
      if(special[name]){const [s,a]=special[name];d={...d,s,a,anchor:'base',shadow:0,scale:1};if(name==='gate'||name==='runegate')d.solid=[3,1];}
    }
    if (['oak','oak2','blossom','_canopy'].includes(name)) d={...d,s:'mw_canopy',a:name==='blossom'?'blossom':name==='_canopy'&&hash(Math.floor(px/8),Math.floor(py/8),32)<.72?'shade':'oak'};
    if (key==='meadow' && name==='gate' && px===src.objects?.gate_west?.x && py===src.objects?.gate_west?.y) d={...d,s:'mw_fallen_oak_gate'};
    if(name==='_wheat' && px>=24 && px<=52 && py>=49 && py<=67)
      d={...d,s:'farm_crops',a:py>=61&&px<35?'cabbage_ripe':'wheat_ripe',anchor:'base'};
    const homes={house:0};
    if (Object.hasOwn(homes,name)) d={...d,s:'mw_houses',a:'house'+homes[name],solid:[3,2]};
    const p = { x: px * TS + 8, y: py * TS + 8, tx: px, ty: py, name, d, t: rnd(0, 1000) };
    p.sy = d.anchor === 'base' ? py * TS + 16 : py * TS + 10;
    if(name==='ww_bridge_rail'||name==='stone_rail'||name==='timber_rail'||name==='zen_bridge_rail')p.sy-=8; // Sort against the railing foot, so deck-side actors stay in front.
    if(name==='zen_bridge_deck')p.sy-=1000; // The walking surface is always under actors.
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
      const k = Object.assign({}, d, { npc: d.shop==='apothecary'?null:d.npc, x: p.x, y: p.y + TS * 1.5, at: rnd(0, 1000), building: p });
      M.keepers.push(k);
    } else if (d.menu) {
      M.keepers.push(Object.assign({}, d, { x: p.x, y: p.y + 6, at: 0, prop: p }));
    }
  }
  if (key === 'meadow') {
    M.keepers.push({x:85*TS+8,y:40*TS+8,at:0,menu:'errand',role:'gateLead',npc:'npc_tam',who:'TAM',title:'MORREL IS MISSING',line:'Morrel never came back from Windmill Farm. There are creatures on the western road. Please find him.'});
    const spring = M.objects.spring;
    if (spring) {
      M.keepers.push({x:spring.x*TS+8,y:spring.y*TS+8,at:0,field:true,menu:'errand',role:'spring',who:'FAIRY SPRING',title:'THE LIVING SPRING',line:'The farm beacon wakes these waters. A blessing restores your hearts once each run.'});
      M.keepers.push({x:39*TS+8,y:60*TS+8,at:0,field:true,menu:'errand',role:'morrel',npc:'garden_morrel',who:'MORREL',title:'QUEST 1: LIGHT THE BEACONS',line:'Light the three meadow beacons, then come back for me. We can head to town together.'});
    }
    M.keepers.push({x:91*TS+8,y:33*TS+8,at:0,menu:'errand',role:'morrelTown',npc:'garden_morrel',who:'MORREL',title:'A CRY FROM KINGSHILL',line:'Violet held the creatures off so I could escape. She is still at Kingshill. Please bring her home.'});
    M.keepers.push({x:85*TS+8,y:69*TS+8,at:0,field:true,menu:'errand',role:'violetRescue',npc:'garden_violet',who:'VIOLET',title:'QUEST 2: HELP VIOLET',line:'The King has trapped me here. Help me defeat him and I will join you in town!'});
    for(const [hero,x,y] of [['pip',87,36],['violet',91,36],['fern',91,39]]) M.keepers.push({x:x*TS+8,y:y*TS+8,at:0,menu:'hall',hero,role:'townHero',npc:'garden_'+hero,who:hero.toUpperCase(),title:'TOWN SQUARE',line:'Ready for an adventure? Choose me to set out together.'});
  }
  if(key==='woods' && M.camp) {
    M.campState = META.camps.lanternrest ? 'restored' : 'idle';
    M.campKills = 0;
    M.errands={};
    for(const [id,data] of Object.entries(M.objects.woods_errands||{})) {
      const saved=!!META.story['woods_'+id];
      M.errands[id]={started:saved,found:saved?[0,1,2]:[],done:saved,blessed:false};
      const [x,y]=data.giver;
      M.keepers.push({x:x*TS+8,y:y*TS+8,at:0,field:true,menu:'errand',role:'woodsSide',errand:id,node:-1,who:id==='tools'?'ROWAN':'MIRROR SPRING',title:id==='tools'?'THE SCATTERED TOOLKIT':'LANTERNS ON THE WATER',line:id==='tools'?'The woodland creatures scattered my repair kit. My rope, whetstone and pruning knife are still out there. Could you keep an eye out?':'Three little lanterns once guided lost travelers around this pool. Carry their light back to the water, and the spring will remember you.'});
      data.nodes.forEach(([nx,ny],i)=>M.keepers.push({x:nx*TS+8,y:ny*TS+8,at:0,field:true,menu:'errand',role:'woodsSide',errand:id,node:i,who:id==='tools'?['ROPE BUNDLE','WHETSTONE','PRUNING KNIFE'][i]:'SPRING LANTERN',title:id==='tools'?'A WOODCUTTER LOST THIS':'A LIGHT BESIDE THE WATER',line:id==='tools'?'A piece of Rowan\'s toolkit, left beside the trail.':'A tiny flame waits under the weathered glass.'}));
    }
    M.lodgeState = heroOpen('fern') ? 'secured' : 'idle';
    M.lodgeKills = 0;
    const lodge=M.objects.ranger_lodge;
    if(lodge) M.keepers.push({x:lodge.x*TS+8,y:lodge.y*TS+8,at:0,field:true,menu:'errand',role:'rangerLodge',npc:'garden_fern',who:'FERN',title:'THE OLD RANGER LODGE',line:'I came back for the trail journal. Now the briars have followed me here. Help me clear the lodge and I can bring these paths home.'});
    M.camp.d={...M.camp.d,s:'ww_waystone',a:'glow'};
    M.keepers.push({x:M.camp.x,y:M.camp.y+TS,at:0,field:true,menu:'errand',role:'lanternrest',who:'LANTERNREST WAYSTONE',title:'A FOOTHOLD IN THE WOODS',line:'Roots smother the old waystone. Clear the briarlings, restore its light, and carry the route home.'});
  }
  if(key==='woods')syncWoodsErrands(M);
  M.props.sort((a, b) => a.sy - b.sy);
  M.foliage=M.props.filter(p=>['zen_maple','zen_cherry','zen_pine','zen_bamboo','blossom'].includes(p.name));
  // the way out of the ward: the two named gates carry what lies beyond them
  for (const gkey of ['gate_west', 'gate_east', 'gate_south']) {
    const o = M.objects[gkey];
    if (!o) continue;
    const g = M.gates.find(g => Math.abs(g.tx - o.x) <= 1 && Math.abs(g.ty - o.y) <= 1);
    if (g) { g.to = o.to; g.label = o.name; }
  }
  // The arrival road is also the way back; it never requires clearing the zone.
  if(key==='woods'){
    const s=M.objects.start;
    M.gates.push({tx:s.x+2,ty:s.y,x:(s.x+2)*TS+8,y:s.y*TS+8,to:'meadow',label:'FALLEN OAK TRAIL',open:true,d:{}});
  }
  // the minimap, one pixel per tile
  const mc = document.createElement('canvas'); mc.width = tw; mc.height = th;
  const g2 = mc.getContext('2d');
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    g2.fillStyle = key==='woods'?({F:'#204843',G:'#486653',p:'#8e805c',w:'#203f53','=':'#9d7655',M:'#5e7775',q:'#8ba395'}[get(x,y)]||'#35534a'):MINI_COL[get(x,y)]||'#63c74d';
    g2.fillRect(x, y, 1, 1);
  }
  for (const p of M.props) if (p.name === 'oak' || p.name === 'oak2' || p.name === 'pine' || p.name === 'willow') {
    g2.fillStyle = '#1a3e2e'; g2.fillRect(p.tx, p.ty - 1, 1, 2);
  }
  for (const p of M.props) if (p.name === 'blossom') { g2.fillStyle = '#f6757a'; g2.fillRect(p.tx, p.ty - 1, 1, 2); }
  M.mini = mc;
  const w = M.objects.ward;
  M.ward = w ? { x0: w.x0 * TS, y0: w.y0 * TS, x1: (w.x1 + 1) * TS, y1: (w.y1 + 1) * TS } : null;
  M.environment = buildEnvironment(M);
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
  markSolidDirty();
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
// Which walkable tiles connect to which: every non-solid tile carries the id of its 4-connected region, rebuilt on
// demand after solidity changes (a gate opens, the Ward seals). Spawning asks it whether a walker standing somewhere
// could reach the hero at all, so nothing appears in a fenced pocket or on the far bank.
function buildComps(M) {
  const N = M.tw * M.th, comp = M.comp && M.comp.length === N ? M.comp : new Int32Array(N), stack = [];
  comp.fill(-1);
  let id = 0;
  for (let i = 0; i < N; i++) {
    if (M.solid[i] || comp[i] >= 0) continue;
    comp[i] = id; stack.push(i);
    while (stack.length) {
      const j = stack.pop(), x = j % M.tw, y = (j / M.tw) | 0;
      if (x > 0 && !M.solid[j - 1] && comp[j - 1] < 0) { comp[j - 1] = id; stack.push(j - 1); }
      if (x < M.tw - 1 && !M.solid[j + 1] && comp[j + 1] < 0) { comp[j + 1] = id; stack.push(j + 1); }
      if (y > 0 && !M.solid[j - M.tw] && comp[j - M.tw] < 0) { comp[j - M.tw] = id; stack.push(j - M.tw); }
      if (y < M.th - 1 && !M.solid[j + M.tw] && comp[j + M.tw] < 0) { comp[j + M.tw] = id; stack.push(j + M.tw); }
    }
    id++;
  }
  M.comp = comp; M.compDirty = false;
}
function markSolidDirty() { if (G && G.map) G.map.compDirty = true; }
function compAt(px, py) {   // region id of the tile under a point; -1 for solid or off the map
  const M = G.map, tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= M.tw || ty >= M.th) return -1;
  if (M.compDirty || !M.comp) buildComps(M);
  return M.comp[ty * M.tw + tx];
}
function clearWalk(x0, y0, x1, y1) {   // can a straight walker get from a to b without meeting a solid tile? (sampled every 6 px)
  const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy) / 6);
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(x0 + dx * t, y0 + dy * t)) return false; }
  return true;
}
function offScreen(x, y) {   // well outside anything the camera can show, so nothing the hero can see ever teleports
  const p = G.player, M = G.map, cx = clamp(p.x - W / 2, 0, M.pw - W), cy = clamp(p.y - H / 2 + 6, 0, M.ph - H);
  return x < cx - 24 || x > cx + W + 24 || y < cy - 80 || y > cy + H + 30;
}

// ------------------------------------------------------------ meta progression (village hub)
// Acorns are the between-run currency. Progress is gated by regions charted (cleared at least once and carried home),
// not by grinding: shrine levels open up one per region charted, heroes unlock through feats, and each hero's mastery
// (regions cleared with that hero) unlocks their exclusive weapon and perks. Completed objectives offer a return
// home to bank rewards; the press-on option is disabled for now.
// Three save files. Each file is one whole garden (META); the file select after the title picks which one is
// played, `saveMeta` writes only that one. The single save of 1.0 / early 2.0 (`SAVE_KEY`) moves into file 1 once.
const SAVE_KEY = 'meadow_meta_v2', SAVE_FILES = 3, fileKey = n => 'meadow_file_' + n, LAST_FILE_KEY = 'meadow_file_last';
const store = {   // localStorage that never throws (private mode, no storage at all: play without persistence)
  get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* no storage */ } },
  del: k => { try { localStorage.removeItem(k); } catch (e) { /* no storage */ } },
};
const STATS = {   // key = ui_stat anim (or `sheet` override); level n costs cost * n; `req` = regions charted before it can be bought
  might: { name: 'Might', desc: '+8% weapon damage', max: 5, cost: 18 },
  armor: { name: 'Armor', desc: '+1 heart at the start', max: 3, cost: 26 },
  haste: { name: 'Haste', desc: '+5% move speed', max: 5, cost: 14 },
  luck: { name: 'Luck', desc: 'Enemies drop more', max: 5, cost: 14 },
  magnet: { name: 'Magnet', desc: '+8 gem pull range', max: 5, cost: 10 },
  greed: { name: 'Greed', desc: '+15% acorns after a run', max: 5, cost: 16 },
  cooldown: { name: 'Cooldown', desc: '-5% weapon cooldown', max: 5, cost: 18 },
  area: { name: 'Area', desc: '+7% weapon size', max: 5, cost: 18 },
  reroll: { name: 'Reroll', desc: 'One free reroll per unlocked zone. Refills each run; shared by levels and chests.', max: 3, cost: 0, automatic: true, sheet: 'ui_stat2' },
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
    unlock: { text: 'HELP VIOLET DEFEAT THE KING', test: () => !!META.story.violet || regionClears('meadow') > 0 } },
  fern: { name: 'Fern', sheet: 'hero_ranger', portrait: 'fern', hp: 4, speed: 86, weapon: 'boomerang', dmgMul: 1, amount: 1, magnet: 20, blurb: 'FAST. MAGNETIC',
    traitName: 'QUIVER', trait: '+1 PROJECTILE',
    passive: 'quickstep', passiveName: 'QUICKSTEP', passiveDesc: 'Getting hit makes her fast for 2s', exclusive: 'whip', perk: '+10 SPEED', perk2: 'QUICKSTEP LASTS 4S',
    unlock: { text: 'RESCUE FERN AND RETURN HOME', test: () => !!META.story.fern || regionClears('hollow') > 0 } },
};
const HERO_ORDER = ['pip', 'violet', 'fern'];
for(const k of HERO_ORDER) HEROES[k].sheet='garden_'+k;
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
  { key: 'axe', name: 'Battle Axe', desc: 'Permanently unlocks the Battle Axe', cost: 40, weapon: 'axe', vendor: 'smithy' },
  { key: 'bomb', name: 'Bob-Bomb', desc: 'Permanently unlocks Bombs', cost: 55, weapon: 'bomb', vendor: 'smithy' },
  { key: 'orb', name: 'Magic Orb', desc: 'Adds Orbs to the power pool', cost: 55, weapon: 'orb' },
];
// Stable formula IDs match weapon keys; later pages can grant the remaining formulas.
const BOOK_FORMULAS = ['slash','fireball','boomerang','axe','bomb','orb','lightning','holy_book'];
const codexOpen = () => !!META.story.bookHandedIn || META.book.legacy;
const formulaKnown = k => !!EVOS[k] && (META.book.legacy || !!META.story.bookHandedIn && META.book.formulas.includes(k));
function openCodex() {
  if(!codexOpen())return;
  HUB.menu={kind:'codex',t:{menu:'codex',who:'THE RECOVERED CODEX',title:'THE CODEX',line:'Some leaves are missing. Their stories lie beyond the Woods.'},sel:0,msg:null};
  SFX.select();
}
function bookQuestItem() {
  if(META.story.bookHandedIn)return null;
  if(META.story.bookRecovered)return {key:'book',action:'book',name:'Return the lost book',desc:'The book is safe. Place it on Elwin\'s desk.',iconName:'holy_book'};
  if(!META.story.bookLead && !regionClears('woods'))return null;
  return {key:'book',action:'book',name:META.story.bookLead?'The book beneath the roots':'A book lost in the Woods',desc:'Find the Root Archive in the northwest Woods. Its three beacon flames guard a forgotten book. Bring it safely home.',iconName:'holy_book'};
}
function defaultMeta() {
  return { acorns: 0, stats: {}, unlocks: {}, boosts: {}, hero: 'pip', start: 'meadow', runs: 0, deaths: 0, earned: 0, kills: 0, lost: 0, deepest: 0,
    best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, regions: {}, heroClears: {}, bestiary: {}, camps: {}, waypoints: {}, waypointTutorialSeen: false, story: {}, book: {version:1,legacy:false,formulas:[],pages:[]} };
}
function parseMeta(raw) {   // a stored file (or nothing) -> a complete META shape; unknown or mistyped keys fall back to defaults
  const d = defaultMeta(); let m = null;
  try { m = JSON.parse(raw); } catch (e) { m = null; }
  if (m && typeof m === 'object') {
    if (m.stages && !m.regions) m.regions = m.stages;   // 1.0 saves called regions "stages"
    if (m.stage && !m.start) m.start = m.stage;
    for (const k in d) if (m[k] != null && typeof m[k] === typeof d[k]) d[k] = m[k];
  }
  // Versionless saves retain the evolutions they could already use, without completing the quest.
  const oldBook=m && typeof m==='object' && !Array.isArray(m) && !Object.hasOwn(m,'book');
  const book=m?.book;
  d.book={version:1,legacy:!!oldBook || book?.legacy===true,
    formulas:Array.isArray(book?.formulas)?[...new Set(book.formulas.filter(k=>Object.hasOwn(EVOS,k)))]:[],
    pages:Array.isArray(book?.pages)?[...new Set(book.pages.filter(k=>typeof k==='string'))]:[]};
  if(d.story.bookHandedIn){d.unlocks.holy_book=true;d.book.formulas=[...new Set([...d.book.formulas,...BOOK_FORMULAS])];}
  // Established gardens keep their existing shop access when upgrading.
  if (m && !m.story && (d.runs > 0 || Object.keys(d.boosts).length || Object.keys(d.regions).length)) d.story.morrel = true;
  if (!HEROES[d.hero]) d.hero = 'pip';
  d.waypoints=Object.fromEntries(REGION_ORDER.filter(k=>d.waypoints?.[k]===true).map(k=>[k,true]));
  if (!REGION_DEFS[d.start] || REGION_DEFS[d.start].future) d.start = 'meadow';
  return d;
}
function migrateSaves() {   // the old single save becomes file 1 (unless file 1 already exists), then it is gone
  const legacy = store.get(SAVE_KEY);
  if (legacy == null) return;
  if (store.get(fileKey(1)) == null) { store.set(fileKey(1), legacy); store.set(LAST_FILE_KEY, '1'); }
  store.del(SAVE_KEY);
}
const fileUsed = n => store.get(fileKey(n)) != null;
function fileSummary(n) {   // what the file select shows for file n; null when the file is empty
  const raw = store.get(fileKey(n)); if (raw == null) return null;
  const m = parseMeta(raw), h = HEROES[m.hero];
  return { hero: h.name, sheet: h.sheet, acorns: m.acorns, runs: m.runs, kills: m.kills, best: m.best.time,
    charted: REGION_ORDER.filter(k => m.regions[k] && m.regions[k].clears > 0).length };
}
function lastFile() { const n = +store.get(LAST_FILE_KEY); return n >= 1 && n <= SAVE_FILES ? n : 0; }
let FILE = 0;   // the file being played; 0 = none chosen yet (title screen, debug harness)
const META = defaultMeta();   // one object for the whole game; useFile swaps its contents
function useFile(n) {   // play file n: load it into META (an empty file starts from defaults) and write it once so it shows as used
  const d = parseMeta(store.get(fileKey(n)));
  for (const k of Object.keys(META)) delete META[k];
  Object.assign(META, d);
  FILE = n; store.set(LAST_FILE_KEY, String(n)); saveMeta();
}
function deleteFile(n) {
  store.del(fileKey(n));
  if (FILE === n) { FILE = 0; for (const k of Object.keys(META)) delete META[k]; Object.assign(META, defaultMeta()); }
}
function saveMeta() { if (!FILE) return; if (DBG && new URLSearchParams(location.search).has('review')) return; store.set(fileKey(FILE), JSON.stringify(META)); }
migrateSaves();
const statLv = k => META.stats[k] || 0;
const regionClears = k => (META.regions[k] && META.regions[k].clears) || 0;
const clearedRegions = () => REGION_ORDER.filter(k => regionClears(k) > 0).length;
// Discovering a waypoint unlocks its zone permanently. Recognize older saves and the Woods quest route too.
function rerollLimit() {
  const zones = REGION_ORDER.filter(k => !REGION_DEFS[k].future && (k === 'meadow' || META.waypoints[k] === true || regionClears(k) > 0 ||
    k === 'woods' && (woodsRouteOpen() || !!META.camps.lanternrest))).length;
  const legacy = Number(META.stats.reroll);
  return Math.min(STATS.reroll.max, Math.max(zones, Number.isFinite(legacy) ? Math.floor(legacy) : 0));
}
function syncRerolls() {
  const limit = rerollLimit();
  G.rerolls += Math.max(0, limit - G.rerollCapacity);
  G.rerollCapacity = limit;
}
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
// begins the run (that is when one-run boosts are spent). Killing the boss at Kingshill offers
// a return home to bank everything before the next expedition.
let screen = 'title';   // title | files | run
let G = null;
function newGame(spawnKey) {
  if(regionClears('woods')>0&&!META.camps.lanternrest){META.camps.lanternrest=1;saveMeta();}
  // Older saves may already have Violet selected, with no NPC duplicate to visit.
  if(META.hero==='violet'&&heroOpen('violet')&&!META.story.woodsLead){META.story.woodsLead=true;saveMeta();}
  const hd = HEROES[META.hero] || HEROES.pip, hk = HEROES[META.hero] ? META.hero : 'pip', rank = masteryRank(hk);
  const hp = hd.hp + statLv('armor') * 2 + (hk === 'pip' && rank >= 2 ? 2 : 0);
  G = {
    regionKey: 'meadow', map: null, state: 'play', time: 0, frame: 0, kills: 0, coins: 0, acorns: 0,
    level: 1, xp: 0, xpNext: 8, hero: hd, heroKey: hk, rank, spawnKey: spawnKey || 'ward',
    reg: {}, cleared: [], risk: false, begun: false, night: false, questT: 0, bossesUp: false,
    choice: null, choiceAt: 0, questShow: 0, nearHome: false, nearGate: null, sealedNear: null,
    ended: false, lost: null, rerolls: rerollLimit(), rerollCapacity: rerollLimit(), res: {}, holyKills: 0, vaultRoll: false,
    player: { x: 0, y: 0, hp, maxHp: hp, speed: (hd.speed + (hk === 'fern' && rank >= 2 ? 10 : 0)) * (1 + statLv('haste') * 0.05),
      flip: false, anim: 'idle', at: 0, inv: 0, face: { x: 1, y: 0 },
      magnet: 30 + hd.magnet + statLv('magnet') * 8, xpMul: 1 + statLv('xp') * 0.07, guard: 0, haste: 0 },
    mods: { dmg: (1 + statLv('might') * 0.08) * (hk === 'violet' && rank >= 2 ? 1.35 : hd.dmgMul), cd: (1 - statLv('cooldown') * 0.05) * (hd.cd || 1),
      area: (1 + statLv('area') * 0.07) * (hd.area || 1), amount: statLv('amount') + (hd.amount || 0), kb: hd.kb || 1,
      luck: statLv('luck') * 0.005, greed: 1 + statLv('greed') * 0.15, revives: statLv('revive'),
      guardCd: hk === 'pip' ? (rank >= 4 ? 14 : 20) : 0, quickstep: hk === 'fern' ? (rank >= 4 ? 4 : 2) : 0, hex: hk === 'violet' ? (rank >= 4 ? 0.18 : 0.10) : 0 },
    carriedBook: false, pendingLevels: 0, boosts: [], earned: 0, bonus: 0, notes: [],
    enemies: [], projectiles: [], pickups: [], fx: [], texts: [], weapons: {}, passives: {},
    cds: {}, spawnT: 1.5, choices: null, sel: 0, banner: null, shake: 0, orbitA: 0, nextId: 1,
    starPos: null, bookPos: null, freeze: 0, bolts: [],
  };
  G.map = buildWorld('meadow'); G.maps={meadow:G.map};
  for (const k of REGION_ORDER) G.reg[k] = { state: 'sleep', T: REGION_DEFS[k].limit, night: false, entered: k==='meadow', enterT: 0, bossesLeft: 0, beacons: 0, clearT: 0 };
  if(['woodsTrail','lanternrest'].includes(G.spawnKey)) {
    G.regionKey='woods';G.map=G.maps.woods=buildWorld('woods');G.reg.woods.entered=true;
  }
  const sp = spawnPoint(G.spawnKey);
  G.player.x = sp.x; G.player.y = sp.y;
  openStoryRoutes();
  G.weapons[hd.weapon] = rank >= 3 ? 2 : 1;
  for (const p of G.map.props) if (p.name === 'chest' || p.name === 'vault') p.taken = false;
  recomputeRes();
  unlockWaypoint(G.regionKey);
}
// where a sortie can start. The Ward is always open; a camp opens the moment it is lit, and stays
// open even if that run is lost; a waystone opens once its region has been cleared and carried home.
function spawnPoints() {
  const M = G ? G.map : null, out = [{ key: 'ward', name: 'THE MAPLE GARDEN', desc: 'Safe ground. Full quest clock.', open: true }];
  out.push({ key: 'camp', name: 'THE FORD CAMP', desc: 'East, by the river. Straight into the field.', open: !!META.camps.ford });
  out.push({ key: 'stone', name: 'KINGSHILL WAYSTONE', desc: 'The stones themselves. The boss wakes at once.', open: regionClears('meadow') > 0 });
  out.push({key:'woodsTrail',name:'THE FALLEN OAK TRAIL',desc:'Violet\'s route to the Woods. Find Lanternrest to the west.',open:heroOpen('violet')&&!!META.story.woodsLead});
  out.push({key:'lanternrest',name:'LANTERNREST WAYSTONE',desc:'Begin in the Woods. Seek the Hollow Oak or hunt for treasure.',open:!!META.camps.lanternrest});
  return out;
}
function spawnPoint(key) {
  const M = G.map, o = M.objects;
  if (key === 'lanternrest' && M.camp) return {x:M.camp.x,y:M.camp.y+TS*2};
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
  META.runs++;
  banner(worldObjective(), '#fee761');
  if (used.length) saveMeta();
  recomputeRes();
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
  if(home && G.carriedBook && !META.story.bookRecovered && !META.story.bookHandedIn) {
    META.story.bookRecovered=true;
    G.notes.push('THE LOST BOOK IS SAFE. BRING IT TO ELWIN IN TOWN.');
  }
  if(home) for(const [id,errand] of Object.entries(G.maps.woods?.errands||{})) {
    if(errand.done&&!META.story['woods_'+id]){META.story['woods_'+id]=true;G.notes.push(id==='tools'?'ROWAN\'S TOOLKIT RESTORED.':'MIRROR SPRING REMEMBERS YOUR LIGHT.');}
  }
  if(home && G.maps.woods?.lodgeState==='rescued' && !META.story.fern) {
    META.story.fern=true;
    G.notes.push('FERN JOINS THE TOWN SQUARE. THE RANGER JOURNAL IS SAFE.');
  }
  if(home && G.maps.woods?.campState==='restored' && !META.camps.lanternrest) {
    META.camps.lanternrest=1;
    G.notes.push('LANTERNREST SECURED. START THERE FROM THE TOWN GATE.');
  }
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
function woodsRouteOpen() { return !!META.story.morrel && heroOpen('violet') && !!META.story.woodsLead; }
function openStoryRoutes() {
  syncRerolls();
  for (const g of G.map.gates) if (REGION_DEFS[g.to] && !REGION_DEFS[g.to].future && window.__REGIONS[g.to] && !g.open) openGate(g);
}
const REGION_ENTITY_LISTS=['enemies','projectiles','pickups','fx','texts','bolts'];
function unlockWaypoint(key) {
  if(!REGION_ORDER.includes(key))return;
  if(!META.waypointTutorialSeen)G.waypointTutorial=true;
  if(META.waypoints[key])return;
  META.waypoints[key]=true;
  syncRerolls();
  G.waypointTutorial=!META.waypointTutorialSeen;
  saveMeta();banner('WAYPOINT UNLOCKED / '+REGION_DEFS[key].name+' / M: WORLD MAP','#2ce8f5');
}
function dismissWaypointTutorial() { G.waypointTutorial=false;META.waypointTutorialSeen=true;saveMeta(); }
function waypointPosition(key) {
  const o=G.map.objects;
  const p=key==='meadow'?{x:88,y:48}:o.start;
  return {x:p.x*TS+8,y:p.y*TS+8};
}
function enterRegion(key,arrival) {
  const old=G.regionKey;
  curReg().leftAt=G.time;
  G.map.entities=Object.fromEntries(REGION_ENTITY_LISTS.map(k=>[k,G[k]]));
  G.map.runtime={spawnT:G.spawnT,choiceAt:G.choiceAt,freeze:G.freeze};
  G.map=G.maps[key]||(G.maps[key]=buildWorld(key));G.regionKey=key;
  for(const k of REGION_ENTITY_LISTS)G[k]=G.map.entities?.[k]||[];
  Object.assign(G,{spawnT:2,choiceAt:0,freeze:0},G.map.runtime||{});
  openStoryRoutes();
  const pos=arrival?arrival(G.map,old):waypointPosition(key);
  G.player.x=pos.x;G.player.y=pos.y;G.player.inv=Math.max(G.player.inv,2);
  G.starPos=G.bookPos=null;G.nearGate=null;G.nearHome=false;G.questShow=6;HUB.near=null;HUB.menu=null;
  G.gateCooldown=1;G.state='play';touch=null;
  const r=curReg();
  if(!r.entered){r.entered=true;r.enterT=G.time;}
  else if(r.leftAt!=null){
    const away=G.time-r.leftAt;r.enterT+=away;
    if(G.choiceAt)G.choiceAt+=away;
  }
  G.night=r.night;G.questT=r.T;G.bossesUp=r.state!=='sleep';
  banner(REGION_DEFS[key].name,'#83cec5');markSolidDirty();unlockWaypoint(key);
}
function canFastTravel(key) {
  return !!G && !G.ended && !G.bossIntro && inWard(G.player.x,G.player.y) && META.waypoints[key]===true && REGION_ORDER.includes(key) && !!window.__REGIONS[key];
}
function fastTravel(key) {
  if(!canFastTravel(key))return false;
  if(!G.begun)beginRun();
  enterRegion(key);SFX.levelup();return true;
}
function travelGate(g){
  if(!g||!g.open||G.bossIntro)return false;
  const def=REGION_DEFS[g.to];if(!def||def.future||!window.__REGIONS[g.to])return false;
  enterRegion(g.to,(M,from)=>{
    const back=M.gates.find(q=>q.to===from);
    return back?{x:back.x+(back.tx<M.tw/2?40:-40),y:back.y}:waypointPosition(g.to);
  });return true;
}
function openChoice(atStone) { G.state = 'choice'; G.choice = { sel: 0, atStone: !!atStone }; SFX.select(); }
function startRun(spawnKey) { if(spawnKey && !spawnPoints().some(p=>p.key===spawnKey&&p.open)) spawnKey='ward'; newGame(spawnKey); screen = 'run'; if (spawnKey && spawnKey !== 'ward') beginRun(); SFX.levelup(); }
// back to the Outer Ward: a fresh sortie, standing in town, menus open
function returnToWard() {
  touch = null; HUB.menu = null; HUB.near = null;
  newGame('ward'); screen = 'run';
}

// ------------------------------------------------------------ input
const keys = {};
let touch = null;
let manualSwordAim = false, aimPointer = null, aimCamera = { x: 0, y: 0 };
try { manualSwordAim = localStorage.getItem('meadow-manual-sword-aim') === 'true'; } catch (_) {}
function toggleSwordAim() {
  manualSwordAim = !manualSwordAim; touch = null;
  try { localStorage.setItem('meadow-manual-sword-aim', String(manualSwordAim)); } catch (_) {}
}
function readAimPointer(e) { if (e.pointerType !== 'touch') aimPointer = canvasPos(e); }
addEventListener('keydown', e => {
  if(HUB.menu && ['Enter','Escape','Backspace'].includes(e.key))e.preventDefault();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); const p = canvasPos(e);
  readAimPointer(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (screen === 'files') { menuClick(p); return; }
  if(G.waypointTutorial&&G.state==='play'){dismissWaypointTutorial();openWorldMap();return;}
  if (HUB.menu) { menuClick(p); return; }
  if (G.state === 'map') { atlasClick(p); return; }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } else if (inRect(p, rerollRect())) reroll(); return; }
  if (G.state === 'choice') { const i = choiceBtnAt(p); if (i >= 0) { G.choice.sel = i; onPress('Enter'); } return; }
  if (G.state === 'pause' && p.y >= H / 2 + 52 && p.y <= H / 2 + 80) { toggleSwordAim(); return; }
  if (G.state === 'play' && p.x > W - 30 && p.y < 30) { onPress('m'); return; }
  if (G.state === 'play' && (G.nearHome || HUB.near || G.nearGate) && p.y > H - 40) { onPress('Enter'); return; }
  if (G.state !== 'play') { onPress('Enter'); return; }
  if (manualSwordAim && e.pointerType !== 'touch') return;
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { readAimPointer(e); if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
canvas.addEventListener('pointerleave', () => { aimPointer = null; });
const endTouch = e => { if (!touch || e.pointerId !== touch.id) return; touch = null; };
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

function onPress(k) {
  if(screen==='run'&&G?.waypointTutorial&&G.state==='play') {
    if(['m','tab','enter','escape',' '].includes(k.toLowerCase())){
      dismissWaypointTutorial();
      if(k.toLowerCase()==='m'||k==='Tab')openWorldMap();
    }
    return;
  }
  if (screen === 'title') { if (k === 'Enter' || k === ' ') { SFX.select(); openFiles(); } return; }
  if (screen === 'files') { filesPress(k); return; }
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
    if (k === 'Enter' || k === ' ') goHome();
    return;
  }
  if (G.state === 'map' && atlasPress(k)) return;
  const lk = k.toLowerCase();
  if (lk === 'c' && G.state === 'play' && !G.bossIntro) { openCodex(); return; }
  if (lk === 'v' && (G.state === 'play' || G.state === 'pause')) { toggleSwordAim(); return; }
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play'||G.state==='pause') { openWorldMap(); SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if ((lk === 'e' || k === 'Enter' || k === ' ') && G.state === 'play') {
    if (G.bossIntro) return;
    if (HUB.near) { openKeeper(HUB.near); return; }
    if (G.nearHome) { openChoice(true); return; }
    if (G.nearGate && travelGate(G.nearGate)) return;
  }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') { endRun(false); SFX.select(); returnToWard(); }
  else if (G.state === 'pause' && lk === 't') { endRun(false); SFX.select(); toTitle(); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) { for (let i = 0; i < 3; i++) if (inRect(p, choiceRect(i))) return i; return -1; }
function choiceRect(i) { return { x: 30, y: 53 + i * 58, w: 420, h: 54 }; }
function rerollRect() { return { x: 155, y: 234, w: 170, h: 19 }; }
function choiceBtnRect() { return { x: W / 2 - 95, y: 168, w: 190, h: 40 }; }
function choiceBtnAt(p) { return inRect(p, choiceBtnRect()) ? 0 : -1; }

// ------------------------------------------------------------ level-up choices
function evoReady(k) { return formulaKnown(k) && G.weapons[k] === 5 && EVOS[k] && (G.passives[EVOS[k].with] || 0) > 0; }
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
    if (d.vault) { if (vault && out.length < 3) out.push({ type: 'passive', key: k, lv }); continue; }   // vault treasure: guaranteed there, offered nowhere else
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
  if(c.type==='evo'&&!evoReady(c.key)){G.choices=rollChoices(G.vaultRoll);G.sel=0;return;}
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
  if (!d.fly && !d.boss && solidAt(x, y + 3)) ({ x, y } = freeSpot(x, y));   // a walker never starts inside a tree (the King's spores fly out of him wherever he stands)
  const e = { id: G.nextId++, type, x, y, near: 1e9, noGain: 0, blockAgo: 99, detour: 0, blocked: false, hp: Math.ceil(d.hp * (1 + Math.min(mins, 14) * 0.4) * S.hpMul * (night ? 1.5 : 1)), maxHp: 0,
    speed: d.speed * (1 + Math.min(0.5, mins * 0.06)) * (night ? 1.2 : 1), dmg: d.dmg + (mins > 5 ? 1 : 0) + (night ? 1 : 0), r: d.r,
    region: G.regionKey, at: rnd(0, 1000), flash: 0, kx: 0, ky: 0, flip: false, wob: rnd(0, 6.28), charge: 0, vx: 0, vy: 0,
    hits: {}, slow: 0, burn: 0, burnT: 0, burnDmg: 0, cd1: rnd(2, 5), cd2: rnd(6, 10), tele: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
// Where a beast appears: just off-screen, never in the Ward, and for walkers on ground they can actually come at the
// hero from: the same walkable region, with a straight approach that meets no tree when one can be found in twelve
// tries (otherwise the first reachable spot). `prefer` is a first candidate to try before random sides (relocation).
function spawnSpot(fly, prefer) {
  const p = G.player, pc = compAt(p.x, p.y + 4), m = 24;
  let best = null, last = null;
  for (let t = 0; t < 12; t++) {
    let x, y;
    if (prefer && t === 0) { x = prefer.x; y = prefer.y; }
    else {
      const side = Math.random();
      if (side < 0.25) { x = p.x + rnd(-W / 2, W / 2); y = p.y - H / 2 - m; }
      else if (side < 0.5) { x = p.x + rnd(-W / 2, W / 2); y = p.y + H / 2 + m; }
      else if (side < 0.75) { x = p.x - W / 2 - m; y = p.y + rnd(-H / 2, H / 2); }
      else { x = p.x + W / 2 + m; y = p.y + rnd(-H / 2, H / 2); }
    }
    let f = freeSpot(x, y);
    if (inWard(f.x, f.y)) f = freeSpot(2 * p.x - f.x, 2 * p.y - f.y);      // never inside the Ward
    if (dist(f, p) < 120) { f.x = p.x + (f.x - p.x) * 3; f.y = p.y + (f.y - p.y) * 3; Object.assign(f, freeSpot(f.x, f.y)); }
    last = f;
    if (inWard(f.x, f.y)) continue;
    if (fly) return f;
    if (pc >= 0 && compAt(f.x, f.y + 3) !== pc) continue;      // a pocket or far bank the hero cannot be reached from
    if (clearWalk(f.x, f.y + 3, p.x, p.y + 3)) return f;       // a clear run at the hero
    if (!best) best = f;                                        // reachable, but it will have to work its way round something
  }
  return best || last;
}
function spawnAround(type) { const f = spawnSpot(!!ETYPES[type].fly); return spawnEnemy(type, f.x, f.y); }
// A beast that has fallen far behind or is stuck out of sight comes back into the fight just off-screen: on its own
// side of the hero when that side is reachable, otherwise wherever spawnSpot finds room.
function relocate(e) {
  const p = G.player, dx = e.x - p.x, dy = e.y - p.y, k = Math.min((W / 2 + 24) / (Math.abs(dx) || 1e-9), (H / 2 + 24) / (Math.abs(dy) || 1e-9));
  const f = spawnSpot(!!ETYPES[e.type].fly, k < 1e6 ? { x: p.x + dx * k, y: p.y + dy * k } : null);
  e.x = f.x; e.y = f.y; e.detour = 0; e.near = dist(f, p); e.noGain = 0; e.blockAgo = 99; e.blocked = false;
}
function spawnBoss(type, x, y, enraged) {
  const f = freeSpot(x, y), b = spawnEnemy(type, f.x, f.y), S = REGION_DEFS[G.regionKey], m = Math.min(G.time / 60, 20);
  b.hp = b.maxHp = Math.ceil(ETYPES[type].hp * S.hpMul * (S.bossMul || 1) * (1 + m * 0.06) * (enraged ? 1.4 : 1));
  if (enraged) { b.speed *= 1.3; b.dmg += 1; b.enraged = true; }
  b.boss = true; curReg().bossesLeft++; curReg().state = 'awake';
  b.entering = true;
  if (!G.bossIntro) G.bossIntro = { queue: [], t: 0, impact: false };
  G.bossIntro.queue.push(b);
  HUB.near = null;
  return b;
}
const BOSS_ENTRANCES = {
  king_shroomp: { color: '#fee761', line: 'THE SPORE CROWN STIRS', move: 'stomp' },
  ww_hollow_oak_boss: { color: '#63c74d', line: 'THE ROOTS REMEMBER', move: 'roots' },
  grand_spook: { color: '#b55088', line: 'A CHILL BETWEEN WORLDS', move: 'ghost' },
  bone_knight: { color: '#c0cbdc', line: 'THE LAST OATH IS DRAWN', move: 'salute' }
};
function updateBossIntro(dt) {
  const intro = G.bossIntro;
  intro.t += dt;
  if (!intro.impact && intro.t >= 1.65) {
    intro.impact = true; SFX.boss();
  }
  if (intro.t < 3.8) return;
  intro.queue.shift().entering = false;
  if (intro.queue.length) { intro.t = 0; intro.impact = false; return; }
  G.bossIntro = null;
  G.shake = 0;
  G.player.inv = Math.max(G.player.inv, 1);
  banner('FIGHT!', '#e43b44');
}
function drawBossEntrance(b, t) {
  const def = BOSS_ENTRANCES[b.type] || { color: '#e43b44', move: 'stomp' };
  const reduced = motionPreference?.matches;
  const rise = clamp((t - .65) / 1, 0, 1), burst = clamp((t - 1.65) / .8, 0, 1);
  const x = Math.round(b.x), y = Math.round(b.y);
  ctx.save();
  ctx.fillStyle = def.color;
  // Pixel rings gather under the crown, then spread out on its signature beat.
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI * 2 / 28 + (reduced ? 0 : t * .35);
    const r = t < 1.65 ? 34 - rise * 14 : 20 + burst * 48;
    ctx.globalAlpha = t < 1.65 ? .65 : (1 - burst) * .8;
    ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + 12 + Math.sin(a) * r * .4), 2, 2);
  }
  ctx.globalAlpha = 1;
  if (def.move === 'stomp' && burst > 0 && burst < 1) {
    ctx.globalAlpha = 1 - burst;
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI * 2 / 18;
      const r = reduced ? 25 : 18 + burst * 44;
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .4 - (reduced ? 8 : Math.sin(burst * Math.PI) * 26)), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (def.move === 'roots') for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * 9, h = Math.round((8 + (i % 3) * 6) * rise * (1 - burst * .7));
    ctx.fillStyle = '#743f39'; ctx.fillRect(x + dx, y + 14 - h, 3, h);
    ctx.fillStyle = def.color; ctx.fillRect(x + dx - 2, y + 14 - h, 5, 2);
  }
  let offset = 0, scale = 1, alpha = rise;
  if (!reduced) {
    if (def.move === 'stomp') { offset = -Math.sin(rise * Math.PI) * 42; scale = 1 + Math.sin(burst * Math.PI) * .18; }
    if (def.move === 'roots') offset = (1 - rise) * 24;
    if (def.move === 'ghost') {
      offset = -Math.sin(rise * Math.PI) * 22;
      for (const side of [-1, 1]) sheets[b.type].draw('walk', t * 1000, x + side * (1 - rise) * 48, y - 4 + offset, { alpha: (1 - rise) * .35 });
    }
    if (def.move === 'salute') offset = -Math.sin(rise * Math.PI) * 5;
  }
  sheets[b.type].draw('walk', t * 1000, x, Math.round(y - 4 + offset), { flip: b.flip, scale, alpha: alpha * (ETYPES[b.type].alpha || 1) });
  if (def.move === 'salute' && t > .65 && t < 2.5) {
    const h = Math.round(26 * rise);
    ctx.fillStyle = '#c0cbdc'; ctx.fillRect(x + 18, y - 7 - h, 2, h);
    ctx.fillStyle = '#fee761'; ctx.fillRect(x + 14, y - 9, 10, 2);
  }
  ctx.restore();
}
function wakeBosses(enraged) {
  if (curReg().state !== 'sleep') return;
  if(G.regionKey==='meadow'&&!meadowBossReady()) return;
  if(G.regionKey==='woods'&&(G.map.campState!=='restored'||G.map.lodgeState==='fighting')) return;
  const S = REGION_DEFS[G.regionKey], p = G.player, st = G.map.stone;
  S.bosses.forEach((t, i) => {
    const a = i / S.bosses.length * Math.PI * 2 + 1;
    if (enraged) spawnBoss(t, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 200, true);
    else spawnBoss(t, st.x + Math.cos(a) * 60, st.y + 40 + Math.sin(a) * 30, false);
  });
  G.banner = null; G.shake = 0;
  for (let i = 0; i < 6; i++) spawnAround(pick(S.pool(99)));
}
function updateSpawns(dt) {
  const m = (G.time-curReg().enterT) / 60, S = REGION_DEFS[G.regionKey], R = curReg(), M = G.map, p = G.player;
  if (!G.begun) return;
  G.spawnT -= dt;
  const cap = R.night ? 220 : 160;
  if (G.spawnT <= 0 && G.enemies.length < cap && !(G.regionKey==='woods'&&(M.campState==='fighting'||M.lodgeState==='fighting'))) {
    G.spawnT = Math.max(0.14, 1.2 - m * 0.13) / (R.night ? 2 : 1);
    const n = 1 + Math.floor(m * 0.7);
    for (let i = 0; i < n; i++) spawnAround(pick(S.pool(m)));
  }
  const dm = M.stone ? Math.hypot(p.x - M.stone.x, p.y - M.stone.y) : 9e9;
  if (R.state === 'sleep' && dm < 100) wakeBosses(false);
  if (R.state !== 'cleared' && !R.night && (G.regionKey!=='meadow'||meadowBossReady()) && (G.regionKey!=='woods'||M.campState==='restored'&&M.lodgeState!=='fighting')) {
    R.T -= dt;
    if (R.T <= 0) {
      R.T = 0; R.night = true; banner('NIGHT FALLS. '+S.name+' TURNS ON YOU.', '#b55088'); SFX.night(); G.shake = 0.4;
      if (R.state === 'sleep') wakeBosses(true);
      for (const e of G.enemies) if (!e.boss) { e.hp = e.maxHp = Math.ceil(e.hp * 1.5); e.speed *= 1.2; e.dmg++; }
    }
  }
  // beacons: walk up to light one, all three open the vault
  for (const bc of M.beacons) if (!bc.lit && Math.abs(p.x - bc.x) < 20 && Math.abs(p.y - bc.y) < 22) {
    bc.lit = true; bc.d = Object.assign({}, bc.d, { a: 'lit' }); R.beacons++;
    SFX.pickup(); addFx('levelup', 'burst', bc.x, bc.y - 4);
    if (R.beacons >= M.beacons.length && M.runegate && !M.runegate.open) {
      if(G.regionKey==='meadow'){META.story.beacons=true;saveMeta();}
      openGate(M.runegate); banner('ALL BEACONS LIT. THE VAULT OPENS!', '#2ce8f5'); SFX.clear();
    } else banner(`BEACON ${R.beacons} / ${M.beacons.length} LIT`, '#fee761');
  }
  // the ford camp: lighting it unlocks it as a spawn point for good
  if (G.regionKey==='meadow' && M.camp && !META.camps.ford && Math.abs(p.x - M.camp.x) < 20 && Math.abs(p.y - M.camp.y) < 22) {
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
  if (e.dead || G.bossIntro || e.entering) return;
  const d = ETYPES[e.type], res = e.boss ? 0 : (d.tank ? 0.3 : 1) * G.mods.kb, mul = elemMul(e.type, elem), b = beast(e.type);   // bosses cannot be shoved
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
// A melee hit knocks a beast out of whatever it was about to do: the spiny's wind-up or roll
// (it stands stunned, then winds up again), the storm cloud's bolt telegraph, any wind-up or rush.
// Bosses are too big to stagger. Returns whether an attack was actually cut short.
function interruptEnemy(e) {
  if (e.dead || e.boss) return false;
  const d = ETYPES[e.type];
  let cut = false;
  if (d.charger && (e.aim || e.charge > 0.8)) { e.aim = null; e.vx = e.vy = 0; e.charge = 1.1; cut = true; }
  if (e.tele > 0) { e.tele = 0; e.cd1 = 2.5; cut = true; }
  if (e.wind > 0 || e.rush > 0) { e.wind = e.rush = 0; e.vx = e.vy = 0; cut = true; }
  return cut;
}
function killEnemy(e) {
  if(e.dead)return;
  const d = ETYPES[e.type]; G.kills++; e.dead = true; beast(e.type).kills++;
  if(e.lodgeGuard && G.map.lodgeState==='fighting') {
    G.map.lodgeKills++;
    if(G.map.lodgeKills===5){G.map.lodgeState='cleared';banner('THE LODGE IS SAFE. RETURN TO FERN.','#2ce8f5');}
  }
  if(e.campGuard && G.map.campState==='fighting') {
    G.map.campKills++;
    if(G.map.campKills===6){G.map.campState='cleared';banner('ROOTS CLEARED. RESTORE THE LANTERNREST WAYSTONE.','#2ce8f5');}
  }
  addFx('poof', 'poof', e.x, e.y); SFX.kill();
  if (G.res.holy && ++G.holyKills >= 25) { G.holyKills = 0; const p = G.player; if (p.hp < p.maxHp) { p.hp++; addText('+HP', p.x, p.y - 14, '#ffffff'); } }
  if (e.boss) {
    const R = G.reg[e.region]; R.bossesLeft--; G.shake = 0.5; addFx('explosion', 'boom', e.x, e.y);
    for (let i = 0; i < 6; i++) dropGem(e.x + rnd(-14, 14), e.y + rnd(-10, 10), 'gem_red', 10);
    for (let i = 0; i < 8; i++) G.pickups.push({ kind: 'acorn', x: e.x + rnd(-20, 20), y: e.y + rnd(-14, 14), t: 0 });
    if (R.bossesLeft <= 0) {   // region cleared: dawn breaks there, and the way home opens in a moment
      R.state = 'cleared'; R.night = false; R.clearT = G.time; if (!G.cleared.includes(e.region)) G.cleared.push(e.region);
      if(e.region==='meadow'&&META.story.rescue&&!META.story.violet){META.story.violet=true;saveMeta();G.notes.push('VIOLET IS SAFE! MEET HER IN THE TOWN SQUARE.');}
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
// Short, bounded world-space trails. Sample in simulation time so pausing,
// repeated renders and different refresh rates cannot grow or animate them.
const WEAPON_TRAILS = {
  fireball: ['#a22633', '#f77622', '#fee761'],
  boomerang: ['#743f39', '#feae34', '#fee761'], axe: ['#3a4466', '#8b9bb4', '#c0cbdc'],
  hammer: ['#3a4466', '#8b9bb4', '#ffffff'], orb: ['#68386c', '#c98ee6', '#ffffff'],
};
function shoot(type, x, y, vx, vy, dmg, extra = {}) {
  const pr = Object.assign({ type, x, y, vx, vy, dmg, t: 0, hits: {}, life: 3, elem: (WEAPONS[type] && WEAPONS[type].elem) || 'steel' }, extra);
  if (WEAPON_TRAILS[type]) { pr.trail = [{ x, y }]; pr.trailT = 0; }
  G.projectiles.push(pr); return pr;
}
// One pose drives both the sword and its swept collision. Lock the aim at
// release, but keep the hand attached while walking. Times are in seconds.
const SWORD = { windup: 0.055, end: 0.225, duration: 0.34, halfArc: 1.15, reach: 20 };
function swordAimAngle() {
  const p = G.player;
  const target = manualSwordAim
    ? (aimPointer && { x: aimPointer.x + aimCamera.x, y: aimPointer.y + aimCamera.y })
    : nearestEnemies(1)[0];
  if (!target || Math.hypot(target.x - p.x, target.y - p.y) < 1) return Math.atan2(p.face.y, p.face.x);
  return Math.atan2(target.y - p.y, target.x - p.x);
}
function aimSword(pr) {
  pr.rot = swordAimAngle();
  pr.swingDir = (Math.cos(pr.rot) < 0 ? -1 : 1) * pr.cutDirection;
  pr.follow = { dx: Math.cos(pr.rot) * 5, dy: 3 + Math.sin(pr.rot) * 4 };
}
function swordAngle(pr, t) {
  const u = clamp((t - SWORD.windup) / (SWORD.end - SWORD.windup), 0, 1);
  const sweep = u * u * (3 - 2 * u);
  const wind = t < SWORD.windup ? 0.15 * (1 - t / SWORD.windup) : 0;
  const settle = t > SWORD.end ? 0.12 * clamp((t - SWORD.end) / (SWORD.duration - SWORD.end), 0, 1) : 0;
  return pr.rot + pr.swingDir * (-SWORD.halfArc + 2 * SWORD.halfArc * sweep + wind - settle);
}
function swingSword(angle, dmg, scale, delay = 0, swingDir = 1, rank = 1, speed = 1) {
  const follow = { dx: Math.cos(angle) * 5, dy: 3 + Math.sin(angle) * 4 };
  return shoot('slash', G.player.x + follow.dx, G.player.y + follow.dy, 0, 0, dmg,
    { rot: angle, life: SWORD.duration / speed, scale, delay, swingDir, rank, speed, follow });
}
function swordHits(pr, e, dt) {
  const from = Math.max(SWORD.windup, pr.t - dt), to = Math.min(SWORD.end, pr.t);
  if (to <= from) return false; // Wind-up and recovery never deal damage.
  const dx = e.x - pr.x, dy = e.y - pr.y, d = Math.hypot(dx, dy);
  const reach = SWORD.reach * pr.scale;
  if (d > reach + e.r) return false;
  const a = swordAngle(pr, from), b = swordAngle(pr, to), mid = (a + b) / 2;
  const delta = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - mid), Math.cos(Math.atan2(dy, dx) - mid)));
  if (delta <= Math.abs(b - a) / 2) return true;
  // Circle against each end of this frame's swept sector, including the tip.
  return [a, b].some(angle => {
    const along = clamp(dx * Math.cos(angle) + dy * Math.sin(angle), 0, reach);
    return Math.hypot(dx - along * Math.cos(angle), dy - along * Math.sin(angle)) <= e.r;
  });
}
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
      // Cut at the nearest beast; with nobody close, cut where the hero faces. The sweep always
      // falls top to bottom, so it mirrors when the target is on the left.
      const a = swordAimAngle();
      const dir = Math.cos(a) < 0 ? -1 : 1;
      const scale = (lv >= 4 ? 1.35 : lv >= 2 ? 1.15 : 1) * area, rank = G.weapons[k];
      // Fit the entire combo inside the cooldown, even with haste upgrades.
      // The returning cut starts after the first finishes: one held sword.
      const speed = Math.max(1, SWORD.duration * (lv >= 3 ? 2 : 1) / (G.cds[k] / 1000 * 0.9));
      swingSword(a, dmg, scale, 0, dir, rank, speed).cutDirection = 1;
      if (lv >= 3) swingSword(a, dmg, scale, SWORD.duration / speed, -dir, rank, speed).cutDirection = -1;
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
      for (let i = 0; i < cnt; i++) {
        const e = targets[i % targets.length], a = Math.atan2(e.y - p.y, e.x - p.x);
        const reach = Math.min(150, dist(e, p)), flight = 0.55;
        shoot('ice_shard', p.x, p.y, 0, 0, dmg, { startX: p.x, startY: p.y,
          endX: p.x + Math.cos(a) * reach, endY: p.y + Math.sin(a) * reach,
          flight, bloomAt: 0.8, life: 0.8, aoe: wd.radius[lv] * area, slow: ev ? ev.slow : wd.slow[lv] });
      }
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
    if (pr.type === 'slash' && pr.cutDirection && pr.t < SWORD.windup) aimSword(pr);
    if (pr.delay > 0) { pr.delay -= dt; if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; } continue; }
    pr.t += dt * (pr.type === 'slash' ? pr.speed : 1); pr.life -= dt;
    if (pr.type === 'ice_shard') {
      // Land at the aim point, grow briefly, then hit once. No contact damage.
      const u = clamp(pr.t / pr.flight, 0, 1), travel = 1 - (1 - u) * (1 - u);
      pr.x = pr.startX + (pr.endX - pr.startX) * travel;
      pr.y = pr.startY + (pr.endY - pr.startY) * travel;
      if (pr.life <= 0) {
        for (const e of G.enemies) if (!e.dead && !e.entering && dist(e, pr) < pr.aoe + e.r) {
          e.slow = Math.max(e.slow || 0, pr.slow);
          damageEnemy(e, pr.dmg, 0, 0, pr.elem);
        }
        addFx('ice_bloom', 'burst', pr.x, pr.y, { radius: pr.aoe });
        beep(850, 0.16, 'triangle', 0.035, -550);
      }
      continue;
    }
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
        if (pr.t > pr.out + 0.35 && dist(pr, p) < 12) {
          pr.life = 0;
          addFx('hit', 'hit', p.x, p.y - 3, { scale: 0.5, alpha: 0.65 });
        }
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.trail) {
      pr.trailT += dt;
      if (pr.trailT >= 1 / 30) {
        pr.trailT %= 1 / 30;
        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 6) pr.trail.shift();
      }
    }
    if (pr.fuse) { if (pr.life <= 0) explode(pr.x, pr.y, pr.dmg, pr.aoe, false, pr.elem, pr.cluster); continue; }
    if (pr.type === 'lightning') { if (pr.t < dt * 1.5) { for (const e of G.enemies) if (!e.dead && dist(e, { x: pr.x, y: pr.y + 10 }) < pr.aoe) damageEnemy(e, pr.dmg, 0, 0, pr.elem); } continue; }
    const rr = (pr.type === 'orb' ? 6 : 9) * G.mods.area;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (pr.hits[e.id] != null && (!pr.hitCd || G.time - pr.hits[e.id] < pr.hitCd)) continue;
      if (pr.type === 'slash') { if (!swordHits(pr, e, dt * pr.speed)) continue; }
      else if (pr.box) { if (Math.abs(e.x - pr.x) > pr.box.w / 2 + e.r || Math.abs(e.y - pr.y) > pr.box.h / 2 + e.r) continue; }
      else if (Math.abs(e.x - pr.x) > rr + e.r || Math.abs(e.y - pr.y) > rr + e.r) continue;
      pr.hits[e.id] = G.time;
      const kb = pr.kb || (pr.type === 'slash' || pr.type === 'whip' ? 90 : 40), a = Math.atan2(e.y - p.y, e.x - p.x);
      damageEnemy(e, pr.dmg, Math.cos(a) * kb, Math.sin(a) * kb, pr.elem);
      if (WEAPONS[pr.type] && WEAPONS[pr.type].melee) interruptEnemy(e);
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
  if (G.bossIntro) return;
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
  if(G.state==='review') return; // Review pages own their animation clock and pause control.
  if (HUB.menu) { HUB.t += dt; return; }
  HUB.t += dt;
  if (G.state === 'clear') { G.clearT += dt; return; }
  if (G.state !== 'play') return;
  if (G.waypointTutorial) return;
  if (G.bossIntro) { updateBossIntro(dt); return; }
  updateEnvironment(dt);
  const p = G.player, M = G.map;
  { const R = curReg(); G.night = R.night; G.questT = R.T; G.bossesUp = R.state !== 'sleep'; }
  G.questShow = Math.max(0, G.questShow - dt);
  // stepping out of the Ward is what begins a run
  if (!G.begun && !inWard(p.x, p.y)) beginRun();
  // Enemy strength and wave size use this clock; safe time in town is not run time.
  if (G.begun && !inWard(p.x,p.y)) G.time += dt;
  // the nearest keeper you could talk to, but only while the Ward is quiet
  HUB.near = null;
  {
    let bd = 22;
    for (const k of M.keepers) { if (!keeperVisible(k) || (!k.field && !inWard(p.x,p.y))) continue; const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; HUB.near = k; } }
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
  G.gateCooldown=Math.max(0,(G.gateCooldown||0)-dt);
  if(!G.gateCooldown&&ml>0.01)for(const g of M.gates){
    if(Math.abs(p.x-g.x)<20&&Math.abs(p.y-g.y)<24&&travelGate(g))return;
  }
  if(inWard(p.x,p.y)){
    G.nearGate=null;G.nearHome=false;
    if(G.banner){G.banner.t-=dt;if(G.banner.t<=0)G.banner=null;}
    return;
  }
  updateSpawns(dt);
  if (G.bossIntro) return;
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
    // a walker on a detour steps sideways along whatever blocked it instead of pushing into it
    if (e.detour > 0) { e.detour -= dt; vx = -dy / dd * spd * e.side; vy = dx / dd * spd * e.side; }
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
          if (dd < 220) { e.vx = dx / dd * spd * 2.4; e.vy = dy / dd * spd * 2.4; e.aim = { x: e.x + e.vx * 0.5, y: e.y + e.vy * 0.5 }; e.aimT = 0.5; e.flash = 0.5; e.flip = dx < 0; beep(240, 0.1, 'square', 0.03, 260); }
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
    // separation (a boss is not shoved by the crowd around it)
    const gx = (e.x / 16) | 0, gy = (e.y / 16) | 0; let sx = 0, sy = 0;
    if (!e.boss) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const cell = grid.get((gx + ox) + ',' + (gy + oy)); if (!cell) continue;
      for (const o of cell) { if (o === e) continue; const ddx = e.x - o.x, ddy = e.y - o.y, dl = Math.hypot(ddx, ddy) || 0.01, min = e.r + o.r; if (dl < min) { sx += ddx / dl * (min - dl); sy += ddy / dl * (min - dl); } }
    }
    const ox0 = e.x, oy0 = e.y, nx = e.x + (vx + e.kx) * dt + sx * 0.5, ny = e.y + (vy + e.ky) * dt + sy * 0.5;
    if (d.fly || e.boss) { e.x = nx; e.y = ny; }
    else {   // ground enemies walk around terrain: a blocked axis slides along the free one
      const bx = solidAt(nx, e.y + 3), by = solidAt(e.x, ny + 3);
      if (!bx) e.x = nx; if (!by) e.y = ny;
      // Heading into something and getting nowhere (a lone tree dead ahead, a treeline): step sideways along it until
      // the way ahead is open again (at most four seconds before trying head-on once more); blocked while sidestepping
      // (a corner) means turn round.
      const want = Math.hypot(vx, vy) * dt, got = Math.hypot(e.x - ox0, e.y - oy0);
      e.blocked = (bx || by) && want > 0.15 && got < want * 0.3;
      if (e.blocked) { if (e.detour > 0) e.side = -e.side; e.detour = 4; }
      else if (e.detour > 0 && !solidAt(e.x + dx / dd * 10, e.y + dy / dd * 10 + 3)) e.detour = 0;
    }
    e.x = clamp(e.x, 20, M.pw - 20); e.y = clamp(e.y, 20, M.ph - 20);
    e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt);
    e.flip = vx < -1 ? true : vx > 1 ? false : e.flip;
    if (dd < e.r + 5) hurtPlayer(e.dmg, e.x, e.y);
    // Out of sight, no headway on the hero for three seconds and still running into things: it spawned behind a
    // treeline or wandered into a pocket. Bring it back from a side it can come from rather than let it pile up there.
    if (!d.fly && !e.boss && !d.still) {
      if (dd < e.near - 2) { e.near = dd; e.noGain = 0; } else e.noGain += dt;
      e.blockAgo = e.blocked ? 0 : e.blockAgo + dt;
      if (e.noGain > 3 && e.blockAgo < 1.5 && offScreen(e.x, e.y)) relocate(e);
    }
    if (dd > 560 && !e.boss) relocate(e);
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
    if(q.name==='vault' && G.map.runegate && !G.map.runegate.open)continue;
    q.taken = true; q.d = Object.assign({}, q.d, { a: 'open' });
    const vault = q.name === 'vault';
    if(vault && G.regionKey==='woods' && !META.story.bookRecovered && !META.story.bookHandedIn && !G.carriedBook) {
      G.carriedBook=true;
      banner('A LOST BOOK! CARRY IT HOME TO ELWIN.', '#2ce8f5');
    }
    G.acorns += vault ? 10 : 3;
    addText(vault ? 'VAULT TREASURE!' : 'TREASURE!', p.x, p.y - 14, '#fee761');
    addFx('levelup', 'burst', q.x, q.y); openChest(vault);
    return;
  }
  // fx & texts
  for (const f of G.fx) { f.t += dt * 1000; if (f.follow) { f.x = p.x; f.y = p.y; } }
  G.fx = G.fx.filter(f => f.sheet === 'ice_bloom' ? f.t < 450 : !sheets[f.sheet].done(f.anim, f.t));
  for (const t of G.texts) { t.t += dt; t.y -= 22 * dt; }
  G.texts = G.texts.filter(t => t.t < 0.7);
  if (G.banner) { G.banner.t -= dt; if (G.banner.t <= 0) G.banner = null; }
  G.shake = Math.max(0, G.shake - dt);
}
// Boss signature moves. King: spore bursts of shroomps, faster when hurt. Spook: blinks next to you and calls ghosts.
// Knight: winds up, then charges; calls skeletons.
function bossBrain(e, dt, dx, dy, dd) {
  e.cd1 -= dt; e.cd2 -= dt;
  if(e.type==='ww_hollow_oak_boss' && e.cd1<=0){e.cd1=8;for(let i=0;i<3;i++){const p=freeSpot(e.x+Math.cos(i*2.094)*32,e.y+Math.sin(i*2.094)*32);spawnEnemy('ww_briarling',p.x,p.y);}addText('ROOTS AWAKEN!',e.x,e.y-24,'#c98ee6');}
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
    const f=s===13?M.gf[i]+Math.floor(G.time*2)%2:s===TS_WATER?wf:s===9&&'w~'.includes(ch)?sheets.mw_ground.frame(ch==='w'?'deep':'shallow',G.time*1000):M.gf[i];
    ctx.drawImage(imgs[s], f * 16, 0, 16, 16, px, py, 16, 16);
    if (M.deco[i] >= 0) ctx.drawImage(imgs[0], M.deco[i] * 16, 0, 16, 16, px, py, 16, 16);
    for(const layer of M.landscape.get(i)||[]) {
      ctx.globalAlpha=layer.alpha;
      ctx.drawImage(sheets[layer.s].img,layer.f*16,0,16,16,px,py,16,16);
    }
    ctx.globalAlpha=1;
  }
}
function propShadow(p) {
  const k = p.d.shadow;
  if (!k) return;
  sheets.shadow.draw('idle', 0, p.x, (p.ty + 1) * TS - 4, { scale: k, alpha: 0.85 });
}
const motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
// Local life belongs to each visited map, never to combat, collision or the save file.
function buildEnvironment(M) {
  const creatures = new Set(['farm_hen','farm_rooster','farm_goose','farm_cat','ww_squirrel','ww_hedgehog','zen_koi']);
  const life = { time: 0, animals: [], sources: [], water: [] };
  for (const p of M.props) {
    const seed = hash(p.tx,p.ty,811);
    if (creatures.has(p.d.s)) {
      p.life = { x:p.x, y:p.y, homeX:p.x, homeY:p.y, goalX:p.x, goalY:p.y,
        seed, wait:seed*4, alert:0, moving:false, flip:false, fish:p.d.s==='zen_koi' };
      life.animals.push(p);
    }
    let kind = '';
    if (p.d.s==='life_plants' && /daisies|poppies|cornflowers|lavender|buttercups/.test(p.d.a) && seed<.65) kind='butterfly';
    if (p.d.s==='ww_glowcaps' && p.d.a==='cluster' && seed<.55) kind='spores';
    if (p.d.s==='ww_spring_lantern' || p.d.s==='ww_hanging_lantern' || p.name==='zen_lantern') kind='lantern';
    if (p.name==='ww_hollow_oak') kind='oak';
    if (p.name==='waterfall') kind='spray';
    if (kind) life.sources.push({ p, kind, seed });
  }
  // A sparse, stable selection of real water cells; bridges and banks never shimmer.
  for(let y=1;y<M.th-1;y++) for(let x=1;x<M.tw-1;x++)
    if ('w~'.includes(M.get(x,y)) && hash(x,y,812)<.055)
      life.water.push({x:x*TS+8,y:y*TS+8,seed:hash(x,y,813)});
  return life;
}
function environmentWater(M,x,y) { return 'w~'.includes(M.get(Math.floor(x/TS),Math.floor(y/TS))); }
function animalCanMove(M,a,x,y) {
  if(Math.hypot(x-a.homeX,y-a.homeY)>40) return false;
  const halfWidth=a.fish?6:3;
  for(const dx of [-halfWidth,halfWidth]) for(const dy of [-3,3]) {
    const tx=Math.floor((x+dx)/TS),ty=Math.floor((y+dy)/TS);
    if(tx<0||ty<0||tx>=M.tw||ty>=M.th) return false;
    if(a.fish ? !environmentWater(M,x+dx,y+dy) : M.solid[ty*M.tw+tx]) return false;
  }
  return true;
}
function updateEnvironment(dt) {
  const M=G.map,env=M.environment;
  if(!env || motionPreference?.matches) return;
  dt=clamp(dt,0,.05); env.time+=dt;
  for(const p of env.animals) {
    const a=p.life;
    // Distant creatures rest; cost stays independent of enemy and particle counts.
    if(Math.abs(a.x-G.player.x)>W || Math.abs(a.y-G.player.y)>H+100) {a.moving=false;continue;}
    const dx=a.x-G.player.x,dy=a.y-G.player.y,d=Math.hypot(dx,dy);
    a.alert=Math.max(0,a.alert-dt); a.wait-=dt;
    if(d<38 && a.alert===0) {
      const angle=d>1?Math.atan2(dy,dx):a.seed*Math.PI*2;
      a.goalX=a.homeX+Math.cos(angle)*32; a.goalY=a.homeY+Math.sin(angle)*32;
      a.alert=2.4; a.wait=3;
    } else if(a.wait<=0) {
      const phase=Math.floor(env.time/4)+a.seed*30;
      const angle=phase*2.39996, radius=a.fish?18:12;
      // A wander is followed by a pause at home: a legible forage / rest rhythm.
      const home=Math.floor(phase)%3===0;
      a.goalX=a.homeX+(home?0:Math.cos(angle)*radius);
      a.goalY=a.homeY+(home?0:Math.sin(angle)*radius);
      a.wait=3+a.seed*2;
    }
    const gx=a.goalX-a.x,gy=a.goalY-a.y,len=Math.hypot(gx,gy);
    const speed=a.alert>0?(a.fish?27:34):(a.fish?7:p.d.s==='ww_hedgehog'?5:9);
    const step=Math.min(len,speed*dt),ox=a.x,oy=a.y;
    if(len>.7) {
      const nx=a.x+gx/len*step,ny=a.y+gy/len*step;
      if(animalCanMove(M,a,nx,a.y)) a.x=nx;
      if(animalCanMove(M,a,a.x,ny)) a.y=ny;
    }
    a.moving=Math.hypot(a.x-ox,a.y-oy)>.01;
    if(Math.abs(a.x-ox)>.01) a.flip=a.x<ox;
    if(!a.moving && len>1) {a.goalX=a.homeX;a.goalY=a.homeY;}
  }
}
function environmentPixel(x,y,color,w=1,h=1) {
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function waterRing(M,x,y,r,alpha) {
  ctx.globalAlpha=alpha;
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10,px=Math.round(x+Math.cos(a)*r),py=Math.round(y+Math.sin(a)*r*.4);
    if(environmentWater(M,px,py)) environmentPixel(px,py,'#c0cbdc',2,1);
  }
  ctx.globalAlpha=1;
}
function drawEnvironment(camx,camy,front) {
  const M=G.map,env=M.environment;
  if(!env || motionPreference?.matches) return;
  const t=env.time, visible=(x,y,pad=40)=>x>camx-pad&&x<camx+W+pad&&y>camy-pad&&y<camy+H+pad;
  ctx.save();
  if(!front) {
    for(const w of env.water) if(visible(w.x,w.y,12)) {
      const age=(t*.13+w.seed)%1;
      if(age<.55) waterRing(M,w.x,w.y,2+age*17,Math.sin(age/.55*Math.PI)*.28);
    }
    for(const p of env.animals) if(p.life.fish && visible(p.life.x,p.life.y)) {
      const a=p.life,age=(t*.6+a.seed)%1;
      if(a.moving) waterRing(M,a.x+(a.flip?7:-7),a.y,3+age*8,(1-age)*.28);
    }
  } else {
    let count=0;
    for(const source of env.sources) {
      const {p,kind,seed}=source;
      if(!visible(p.x,p.y,100)) continue;
      if(kind==='lantern' && p.d.s==='ww_spring_lantern' && p.d.a!=='lit') continue;
      const n=kind==='oak'?12:kind==='spray'?6:kind==='butterfly'?1:3;
      for(let i=0;i<n;i++) {
        if(++count>90) break;
        const phase=seed*17+i*2.39996,age=(t*(kind==='spray'?.7:.12)+seed+i/n)%1;
        let x,y;
        if(kind==='butterfly') {
          const perch=(t*.12+seed)%1>.72;
          x=p.x+(perch?0:Math.sin(t*.7+phase)*16);
          y=p.y-9+(perch?0:-6+Math.cos(t+phase)*5);
          const near=Math.hypot(G.player.x-x,G.player.y-y)<30;
          if(near) {x+=Math.sin(phase)*12;y-=12;}
          const wing=perch?1:Math.floor(t*9+phase)%3+1;
          ctx.globalAlpha=.9;
          const color=seed>.5?'#f6757a':'#fee761';
          environmentPixel(x-wing,y-1,color,wing,2);environmentPixel(x+1,y-1,color,wing,2);
          environmentPixel(x,y,'#743f39',1,3);
        } else if(kind==='lantern') {
          const height=p.d.s==='ww_hanging_lantern'?20:p.d.s==='ww_spring_lantern'?15:10;
          x=p.x+Math.sin(t*.8+phase)*17;y=p.y-height+Math.cos(t*1.1+phase)*7;
          ctx.globalAlpha=.4+.35*Math.sin(t*2+phase)**2;
          environmentPixel(x-1,y-1,'#fee761',3,3);environmentPixel(x,y,'#ffffff');
        } else if(kind==='spores') {
          x=p.x+Math.sin(phase+age*4)*13+age*10;y=p.y-5-age*30;
          ctx.globalAlpha=Math.sin(age*Math.PI)*.6;
          environmentPixel(x,y,i%2?'#c98ee6':'#c0cbdc',1,2);
        } else if(kind==='oak') {
          x=p.x-65+seed*20+i*10+age*28+Math.sin(age*10+phase)*5;
          y=p.y-140+age*148;
          ctx.globalAlpha=Math.sin(age*Math.PI)*.7;
          environmentPixel(x,y,i%3?'#b86f50':'#feae34',Math.floor(t*3+i)%2?2:1,2);
        } else {
          x=p.x+Math.sin(phase+age*3)*10;y=p.y+7-age*11;
          ctx.globalAlpha=(1-age)*.45;
          environmentPixel(x,y,'#c0cbdc',2,1);
        }
      }
      if(count>90) break;
    }
  }
  ctx.restore();
}
function breeze(t) { return .55+.3*Math.sin(t*.7)+.15*Math.sin(t*1.9); }
function drawGardenWind(camx,camy,front) {
  if(motionPreference?.matches) return;
  const t=HUB.t;
  let count=0;
  for(const tree of G.map.foliage) {
    if(tree.x<camx-180||tree.x>camx+W+40||tree.y<camy-70||tree.y>camy+H+80) continue;
    const pink=tree.name==='zen_cherry'||tree.name==='blossom';
    for(let i=front?1:0;i<8;i+=2) {
      if(++count>96) {ctx.globalAlpha=1;return;}
      const seed=hash(tree.tx,tree.ty,i+620),age=(t*.12+seed)%1;
      const phase=age*Math.PI*2+seed*20;
      const x=Math.round(tree.x-24+seed*42+age*138+Math.sin(phase*2)*11+Math.sin(t*.7)*age*12);
      const y=Math.round(tree.y-42+age*97+Math.sin(phase*3)*7);
      if(x<camx||x>camx+W||y<camy||y>camy+H)continue;
      ctx.globalAlpha=Math.min(1,age*9,(1-age)*7)*(front?.85:.45);
      ctx.fillStyle=pink?'#f6757a':tree.name==='zen_maple'?'#e47843':'#93a858';
      const turn=Math.floor(t*4+seed*12)%4;
      ctx.fillRect(x,y,turn%2?1:3,turn%2?3:1);
      ctx.fillRect(x+1,y+1,2,1);
      if(!pink){ctx.fillStyle='#cfb27c';ctx.fillRect(x+2,y+2,1,1);}
    }
  }
  ctx.globalAlpha=1;
  if(front && inWard(G.player.x,G.player.y)) {
    // Short, faint gusts travel through the garden in world coordinates.
    ctx.fillStyle='rgba(201,207,170,0.25)';
    for(let i=0;i<5;i++){
      const a=(t*.10+i*.23)%1;if(a>.72)continue;
      const x=Math.round(58*TS+a*62*TS),y=Math.round((25+i*3)*TS+Math.sin(a*6.28)*7);
      ctx.fillRect(x,y,8+Math.floor(breeze(t)*14),1);ctx.fillRect(x+6,y+2,6,1);
    }
  }
  ctx.globalAlpha=1;
}
function drawProp(p) {
  if(G.map.key==='woods'&&p===G.map.camp) {
    const restored=G.map.campState==='restored';
    sheets.ww_waystone.draw('glow',restored?G.time*1000:0,p.x,p.y,{alpha:restored?1:.45});
    if(!restored)sheets.ww_understory.draw('bramble',0,p.x,p.y+5);
    return;
  }
  if(p.d.hidden) return;
  if(G.regionKey==='woods' && p.name==='vault' && !p.taken && !META.story.bookRecovered && !META.story.bookHandedIn) sheets.holy_book.draw('idle',HUB.t*1000,p.x,p.y-20);
  const s = sheets[p.d.s], t = p.t + HUB.t * 1000;
  if(p.life) {
    const a=p.life,reduced=motionPreference?.matches,x=reduced?p.x:a.x,y=reduced?p.y:a.y;
    const moving=!reduced&&a.moving,clock=reduced?0:G.map.environment.time*1000+p.t;
    if(!a.fish) sheets.shadow.draw('idle',0,x,y+6,{alpha:.35,scale:.65});
    s.draw(moving&&!a.fish?'walk':'idle',clock,x,y,{flip:!reduced&&a.flip});
    return;
  }
  if(p.d.s==='ww_owl') {
    s.draw('idle',motionPreference?.matches?0:t,p.x,p.y,{flip:G.player.x<p.x-8});return;
  }
  if(p.d.s==='life_plants' || p.d.s==='ww_understory') {
    const reduced=motionPreference?.matches,clock=reduced?0:t;
    const dx=p.x-G.player.x,dy=p.y-G.player.y;
    const bend=reduced?0:Math.round(clamp(1-Math.hypot(dx,dy)/21,0,1)*3)*(dx<0?-1:1);
    const f=s.frame(p.d.a,clock),x=Math.round(p.x-s.w/2),y=(p.ty+1)*TS-s.h;
    // Brush past the leaves while their last four root pixels remain planted.
    ctx.drawImage(s.img,f*s.w,s.h-4,s.w,4,x,y+s.h-4,s.w,4);
    ctx.drawImage(s.img,f*s.w,0,s.w,s.h-4,x+bend,y,s.w,s.h-4);return;
  }
  if(p.d.s==='ww_root_barrier'){
    for(let dx=-16;dx<=16;dx+=16)s.draw(p.d.a,t,p.x+dx,(p.ty+1)*TS-8);return;
  }
  if(p.name==='farm_beehive'&&!motionPreference?.matches) {
    for(let i=0;i<3;i++){const a=HUB.t*2+i*2;ctx.fillStyle='#fee761';ctx.fillRect(Math.round(p.x+Math.cos(a)*14),Math.round(p.y-15+Math.sin(a*1.7)*6),2,1);}
  }
  if(!motionPreference?.matches && ['zen_maple','zen_cherry','zen_pine','zen_bamboo'].includes(p.name)) {
    // Shift only foliage; roots stay planted. Integer offsets keep the pixel edges sharp.
    const top=s.h-20,dx=Math.round(Math.sin(HUB.t*1.6+p.tx)*breeze(HUB.t)*1.5),x=Math.round(p.x-s.w/2),y=(p.ty+1)*TS-s.h;
    ctx.drawImage(s.img,0,top,s.w,s.h-top,x,y+top,s.w,s.h-top);
    ctx.drawImage(s.img,0,0,s.w,top,x+dx,y,s.w,top);return;
  }
  const scale = p.d.scale || 1;
  if (p.d.anchor === 'base') s.draw(p.d.a, t, p.x, (p.ty + 1) * TS - s.h * scale / 2+(p.visualY||0), { scale });
  else s.draw(p.d.a, t, p.x, p.y, { scale });
  // Tiny local pixel accents give the restored water and flames a visible pulse.
  if(p.name==='beacon'&&p.lit || p.name==='fountain'&&p.tx===17&&p.ty===62&&farmBeaconLit()) {
    const water=p.name==='fountain', clock=motionPreference?.matches?0:HUB.t;
    ctx.save();ctx.globalAlpha=.7;
    for(let i=0;i<6;i++) {const a=clock*1.4+i*Math.PI/3,r=water?22:10;ctx.fillStyle=water?'#2ce8f5':'#fee761';ctx.fillRect(Math.round(p.x+Math.cos(a)*r),Math.round(p.y-14+Math.sin(a)*6-(clock*8+i*3)%16),1,2);}
    ctx.restore();
  }
  if(p.name==='apothecary') {
    sheets.ui_bubble.draw(META.story.morrel?'coin':'dots',t,p.x,p.y-14);
    if(META.story.morrel) {sheets.potion.draw('idle',t,p.x-18,p.y+5);sheets.farm_supplies.draw('honey_pot',t,p.x+19,p.y+5);}
  }
  if(!motionPreference?.matches && (p.name==='smithy'||p.name==='tavern'||p.name==='library')) {
    const left=Math.round(p.x-s.w/2),top=(p.ty+1)*TS-s.h;
    // Small local details stay attached to their source and never enter gameplay state.
    if(p.name==='smithy') {
      ctx.fillStyle=Math.sin(HUB.t*9)>.2?'#fee761':'#f77622';ctx.fillRect(left+55,top+54,3,5);
      for(let i=0;i<3;i++) {const age=(HUB.t*.35+i/3)%1;ctx.globalAlpha=(1-age)*.4;ctx.fillStyle='#c0cbdc';ctx.fillRect(left+57+Math.round(age*8+Math.sin(age*5)),top+4-Math.round(age*14),3+Math.floor(age*3),2);}
    } else if(p.name==='tavern') {
      // Warm paper lanterns flicker softly, without a screen-wide light effect.
      ctx.globalAlpha=.25+.12*Math.sin(HUB.t*3);ctx.fillStyle='#fee761';
      for(const x of [16,74])ctx.fillRect(left+x+2,top+37,3,6);
    } else {
      for(let i=0;i<3;i++){const a=HUB.t*1.3+i*2.094;ctx.fillStyle=i%2?'#fee761':'#75c6bd';ctx.globalAlpha=.55;ctx.fillRect(left+38+Math.round(Math.cos(a)*11),top+73+Math.round(Math.sin(a)*4),1,2);}
    }
    ctx.globalAlpha=1;
  }
}
function drawServiceLabel() {
  if(HUB.menu||!inWard(G.player.x,G.player.y)||!['play','review'].includes(G.state))return;
  let near=null,distance=64;
  for(const k of G.map.keepers)if(k.service){const d=dist(k,G.player);if(d<distance){distance=d;near=k;}}
  if(!near)return;
  const label=(HUB.near===near?'ENTER: ':'')+near.service,width=label.length*5+10;
  const building=near.building,art=building&&sheets[building.d.s];
  // Keep the prompt above the roof, clear of the hero and keeper at the doorway.
  const x=Math.round(near.x-width/2),y=Math.round(art?(building.ty+1)*TS-art.h*(building.d.scale||1)-16:near.y-35);
  ctx.fillStyle='rgba(24,20,37,.88)';ctx.fillRect(x,y,width,12);
  ctx.fillStyle=HUB.near===near?'#fee761':'#cfb27c';ctx.fillRect(x,y+11,width,1);
  text(label,near.x,y+3,HUB.near===near?'#fee761':'#eee6d5',5,'center',false);
}
function drawSword(pr) {
  const angle = swordAngle(pr, pr.t), scale = pr.scale;
  const tip = SWORD.reach * scale;
  // Rasterize the tapered trail on the world pixel grid, like the sprite art.
  // It follows the leading blade instead of flashing a complete crescent.
  if (pr.t > SWORD.windup && pr.t < SWORD.end + 0.065) {
    const head = swordAngle(pr, Math.min(pr.t, SWORD.end));
    const tail = swordAngle(pr, Math.max(SWORD.windup, pr.t - (pr.rank >= 3 ? 0.065 : 0.045)));
    const span = Math.abs(head - tail), mid = (head + tail) / 2, bound = Math.ceil(tip);
    for (let y = -bound; y <= bound; y++) for (let x = -bound; x <= bound; x++) {
      const r = Math.hypot(x, y);
      if (r > tip || r < tip * 0.65) continue;
      const a = Math.atan2(y, x), offset = Math.atan2(Math.sin(a - mid), Math.cos(a - mid));
      if (Math.abs(offset) > span / 2) continue;
      const lead = span > 0 ? clamp(0.5 + offset * pr.swingDir / span, 0, 1) : 1;
      if (r < tip - (1 + lead * 4) * scale) continue;
      ctx.fillStyle = r > tip - scale && lead > 0.35 ? '#ffffff' : pr.rank >= 6 ? (lead > 0.2 ? '#fee761' : '#feae34') : pr.rank === 2 ? '#c0cbdc' : lead > 0.2 ? '#2ce8f5' : '#0099db';
      ctx.fillRect(Math.round(pr.x) + x, Math.round(pr.y) + y, 1, 1);
    }
  }
  sheets.slash.draw('blade', 0, pr.x + Math.cos(angle) * 8 * scale, pr.y + Math.sin(angle) * 8 * scale, { rot: angle, scale });
  if (pr.rank >= 5 && pr.t > 0.12 && pr.t < 0.27) {
    for (let i = 0; i < 3; i++) {
      const a = angle - pr.swingDir * (0.25 + i * 0.25), r = tip + 2 + i * 2;
      ctx.fillStyle = i === 0 ? '#ffffff' : '#fee761';
      ctx.fillRect(Math.round(pr.x + Math.cos(a) * r), Math.round(pr.y + Math.sin(a) * r), i === 0 ? 2 : 1, 1);
    }
  }
  // The gripping hand sits over the hilt, tying the weapon to the hero.
  ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(pr.x) - 2, Math.round(pr.y) - 2, 4, 4);
  ctx.fillStyle = '#f5cba0'; ctx.fillRect(Math.round(pr.x) - 1, Math.round(pr.y) - 1, 2, 2);
}
// All accents use integer world pixels and the existing sprite palette.
// No full-screen flashes or extra combat particles: dense loadouts stay legible.
function weaponPixel(x, y, color, size = 1) {
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), size, size);
}
function weaponRing(x, y, radius, color, phase = 0, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count + phase;
    weaponPixel(x + Math.cos(a) * radius, y + Math.sin(a) * radius, color);
  }
}
function drawWeaponTrail(pr) {
  if (!pr.trail || pr.trail.length < 2) return;
  const colors = pr.type === 'boomerang' && pr.ret ? ['#124e89', '#0099db', '#2ce8f5'] : WEAPON_TRAILS[pr.type];
  for (let i = 1; i < pr.trail.length; i++) {
    const a = pr.trail[i - 1], b = pr.trail[i], dx = b.x - a.x, dy = b.y - a.y;
    const steps = Math.ceil(Math.hypot(dx, dy));
    if (steps > 32) continue; // Never streak across a debug warp or a long frame.
    const color = colors[i < 2 ? 0 : i < 4 ? 1 : 2];
    for (let j = 0; j <= steps; j++) {
      const u = steps ? j / steps : 0;
      if (i === 1 && j % 2) continue;
      weaponPixel(a.x + dx * u, a.y + dy * u, color, i > 3 ? 2 : 1);
    }
  }
}
function drawWeaponAccent(pr) {
  if (pr.type === 'boomerang') {
    // Gold outbound, cyan return: read the catch path even in a crowd.
    const color = pr.ret ? '#2ce8f5' : '#fee761';
    for (let i = 0; i < 5; i++) {
      const a = pr.t * 24 - i * 0.3;
      weaponPixel(pr.x + Math.cos(a) * 10, pr.y + Math.sin(a) * 10, i === 0 ? '#ffffff' : color);
    }
  } else if (pr.type === 'bomb') {
    // The fuse ring shows the actual blast radius, with a shrinking countdown.
    const progress = clamp(pr.t / (pr.t + Math.max(0, pr.life)), 0, 1);
    weaponRing(pr.x, pr.y, pr.aoe, '#b86f50', 0, 24);
    for (let i = 0; i < Math.ceil(24 * (1 - progress)); i++) {
      const a = -Math.PI / 2 + i * Math.PI / 12;
      weaponPixel(pr.x + Math.cos(a) * pr.aoe, pr.y + Math.sin(a) * pr.aoe, '#fee761');
    }
    const flicker = Math.floor(pr.t * 24) % 3;
    weaponPixel(pr.x + 3 + flicker, pr.y - 10 - flicker, '#fee761');
    weaponPixel(pr.x + 6 - flicker, pr.y - 12, '#f77622');
  } else if (pr.type === 'lightning') {
    const radius = pr.aoe * clamp(pr.t / 0.12, 0, 1);
    weaponRing(pr.x, pr.y + 10, radius, pr.t < 0.09 ? '#ffffff' : '#fee761', 0, 20);
    // Two small forked branches make a strike feel connected to its impact.
    if (pr.t < 0.14) for (const dir of [-1, 1]) for (let i = 0; i < 9; i++)
      weaponPixel(pr.x + dir * (4 + Math.floor(i / 2)), pr.y - 8 + i, i < 4 ? '#ffffff' : '#fee761');
  } else if (pr.type === 'orb') {
    for (let i = 0; i < 2; i++) {
      const a = pr.t * 6 + i * Math.PI;
      weaponPixel(pr.x + Math.cos(a) * 6, pr.y + Math.sin(a) * 6, '#c98ee6');
    }
  }
}
function drawOrbitWeapons(key, positions, radius, speed, anim) {
  if (!positions) return;
  const ev = wEvo(key), rr = radius * G.mods.area * (ev && ev.radius || 1), sp = speed * (ev && ev.spin || 1);
  for (let i = 0; i < positions.length; i++) {
    const a = G.orbitA * sp + i * Math.PI * 2 / positions.length;
    for (let j = 5; j > 0; j--) {
      const tail = a - j * 0.085;
      weaponPixel(G.player.x + Math.cos(tail) * rr, G.player.y + Math.sin(tail) * rr,
        j > 3 ? '#8b9bb4' : key === 'star' ? '#fee761' : '#2ce8f5', j < 3 ? 2 : 1);
    }
    sheets[key].draw(anim, G.orbitA * 1000 + i * 100, positions[i].x, positions[i].y);
  }
}
function render() {
  if(!HUB.menu)hideKeeperMenu();
  const p = G.player, M = G.map;
  let lift = inWard(p.x, p.y) ? 46 : 0;
  if(M.key==='woods')for(const landmark of M.props)if(landmark.name==='ww_hollow_oak'){
    const dy=p.y-landmark.y;
    if(dy>=16&&dy<176)lift=Math.max(lift,112*clamp(1-Math.abs(p.x-landmark.x)/144,0,1)*clamp((176-dy)/112,0,1));
  }
  // Give tall approach landmarks headroom, fading smoothly back to the normal combat camera.
  if(!lift) for(const landmark of M.props) if(landmark.name==='windmill'||landmark.name==='town_gate'||landmark.name==='ww_ranger_lodge') {
    const dy=p.y-landmark.y;
    if(dy>=0 && dy<160) lift=Math.max(lift,52*clamp(1-Math.abs(p.x-landmark.x)/112,0,1)*clamp((160-dy)/96,0,1)*clamp(dy/24,0,1));
  }
  let camx = Math.round(clamp(p.x - W / 2, 0, M.pw - W)), camy = Math.round(clamp(p.y - H / 2 + 6 - lift, 0, M.ph - H));
  if (G.bossIntro) {
    const { queue, t, impact } = G.bossIntro, b = queue[0];
    let blend = Math.min(clamp(t / .65, 0, 1), clamp((3.8 - t) / .7, 0, 1));
    blend = blend * blend * (3 - 2 * blend);
    if (motionPreference?.matches) blend = 1;
    camx = Math.round(camx + (clamp(b.x - W / 2, 0, M.pw - W) - camx) * blend);
    camy = Math.round(camy + (clamp(b.y - H / 2 + 18, 0, M.ph - H) - camy) * blend);
    if (impact && t < 1.95 && !motionPreference?.matches) camy += Math.round(Math.sin(t * 90) * 3 * (1.95 - t) / .3);
  }
  if (G.shake > 0) { camx += irnd(-2, 2); camy += irnd(-2, 2); }
  aimCamera = { x: camx, y: camy };
  ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, H);
  drawMap(camx, camy);
  ctx.save(); ctx.translate(-camx, -camy);
  drawEnvironment(camx,camy,false);
  drawGardenWind(camx,camy,false);
  if(G.regionKey==='woods'&&M.errands?.tools.done) {
    for(const [i,a] of ['rope','stone','knife'].entries())sheets.ww_lost_tools.draw(a,0,(153+i)*TS+8,49*TS+8);
  }
  const sh = sheets.shadow;
  const vis = it => {
    const art=it.d && sheets[it.d.s], half=art ? art.w/2 : 90, tall=art ? art.h : 150;
    return it.x+half>camx && it.x-half<camx+W && it.y+24>camy && it.y-tall<camy+H;
  };
  const list = [];
  for (const q of M.props) if (vis(q.life ? {...q,x:q.life.x,y:q.life.y} : q)) {
    propShadow(q);
    list.push({ sy: q.sy+(q.life&&!motionPreference?.matches?q.life.y-q.y:0), prop: q });
  }
  for (const k of M.keepers) if (k.npc && keeperVisible(k) && !(k.shop==='apothecary'&&!META.story.morrel) && vis(k)) { sh.draw('idle', 0, k.x, k.y + 7); list.push({ sy: k.y + 8, keeper: k }); }
  for (const e of G.enemies) { const d = ETYPES[e.type]; if (e.boss) sh.draw('idle', 0, e.x, e.y + 14, { scale: 2 }); else sh.draw('idle', 0, e.x, e.y + (d.fly ? 10 : 7), { alpha: d.fly ? 0.5 : 1 }); list.push({ sy: e.y, e }); }
  // Match the hero's planted feet to base-anchored props and keepers, even for taller hero art.
  if (G.state !== 'over') { sh.draw('idle', 0, p.x, p.y + 7); list.push({ sy: p.y + 8, player: true }); }
  for (const pk of G.pickups) list.push({ sy: pk.kind === 'chest' ? pk.y + 6 : pk.y - 1000, pk });
  list.sort((a, b) => a.sy - b.sy);
  for (const it of list) {
    if (it.prop) drawProp(it.prop);
    else if (it.keeper) {
      const k=it.keeper;
      if(k.role==='morrel') {sheets.farm_supplies.draw('flour_sack',0,k.x-18,k.y+3);sheets.potion.draw('idle',HUB.t*1000,k.x-18,k.y-6);}
      sheets[k.npc].draw(HUB.menu && HUB.menu.t === k ? 'talk' : 'idle', k.at + HUB.t * 1000, k.x, k.y-(sheets[k.npc].h-16)/2, { flip: p.x < k.x - 2 });
    }
    else if (it.e) {
      const e = it.e, d = ETYPES[e.type], s = sheets[e.type];
      if (e.entering) {
        if (G.bossIntro?.queue[0] === e) drawBossEntrance(e, G.bossIntro.t);
        continue;
      }
      const bob = d.fly ? Math.sin(e.at / 150) * 2 : 0, frozen = G.freeze > 0 && !e.boss;
      if(e.lodgeCaptain) {
        ctx.fillStyle='#181425';ctx.fillRect(Math.round(e.x)-13,Math.round(e.y)-17,26,5);
        ctx.fillStyle='#feae34';ctx.fillRect(Math.round(e.x)-12,Math.round(e.y)-16,Math.ceil(24*e.hp/e.maxHp),3);
        sheets.ui_glyph.draw('star',0,e.x,e.y-23);
      }
      if (e.tele > 0) s.drawFrame(s.anim('walk').to, e.x, e.y + bob, { flip: e.flip, alpha: d.alpha });
      else s.draw('walk', frozen ? 0 : e.at, e.x, e.y - (e.boss ? 4 : 0) + bob, { flip: e.flip, white: e.flash > 0, alpha: frozen ? 0.7 : d.alpha });
      if (e.slow > 0 || frozen) { ctx.fillStyle = 'rgba(44,232,245,0.35)'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 6, 12, 12); }
      if (e.burn > 0) { ctx.fillStyle = 'rgba(247,118,34,0.35)'; ctx.fillRect(Math.round(e.x) - 5, Math.round(e.y) - 7 + Math.round(Math.sin(G.time * 20)), 10, 12); }
      if (e.boss) { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(e.x) - 17, Math.round(e.y) + 14, 34, 4); ctx.fillStyle = e.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(Math.round(e.x) - 16, Math.round(e.y) + 15, Math.max(0, Math.round(32 * e.hp / e.maxHp)), 2); }
    } else if (it.player) {
      const shown = p.inv <= 0 || (G.frame % 6) < 3;
      const swings = G.projectiles.filter(pr => pr.type === 'slash' && !(pr.delay > 0));
      for (const pr of swings) if (Math.sin(swordAngle(pr, pr.t)) < 0) drawSword(pr);
      if (shown) sheets[G.hero.sheet].draw(p.anim, p.at, p.x, p.y-(sheets[G.hero.sheet].h-16)/2, { flip: p.flip });
      for (const pr of swings) if (Math.sin(swordAngle(pr, pr.t)) >= 0) drawSword(pr);
      if (G.mods.guardCd && p.guard <= 0) sheets.ui_glyph.draw('star', 0, p.x + 7, p.y - 9);
    } else if (it.pk) {
      const pk = it.pk, s = sheets[pk.kind];
      const by = pk.kind === 'chest' ? 0 : Math.sin(pk.t * 5) * 1.5;
      s.draw(pk.kind === 'chest' ? 'closed' : s.first.name, pk.t * 1000, pk.x, pk.y + by);
    }
  }
  for (const pr of G.projectiles) {
    if (pr.delay > 0 || pr.type === 'slash') continue;
    const s = sheets[pr.type];
    drawWeaponTrail(pr);
    drawWeaponAccent(pr);
    if (pr.type === 'whip') s.draw('swing', pr.t * 1000, pr.x, pr.y, { flip: pr.flip, scale: pr.scale });
    else if (pr.type === 'ice_shard') drawSnowflake(pr.x, pr.y, 5 + 7 * clamp(pr.t / pr.bloomAt, 0, 1), pr.t * 2);
    else if (pr.type === 'fireball') s.draw('fly', pr.t * 1000, pr.x, pr.y, { rot: pr.rot });
    else if (pr.type === 'lightning') s.draw('strike', pr.t * 1000, pr.x, pr.y);
    else s.draw(s.first.name, pr.t * 1000, pr.x, pr.y, { white: pr.type === 'bomb' && pr.life < 0.3 && Math.floor(pr.t * 20) % 2 === 0 });
  }
  drawOrbitWeapons('star', G.starPos, 32, 3.2, 'fly');
  drawOrbitWeapons('holy_book', G.bookPos, 54, 2.1, 'idle');
  for (const e of G.enemies) if (e.tele > 0) { ctx.strokeStyle = 'rgba(254,231,52,0.8)'; ctx.beginPath(); ctx.arc(e.bolt.x, e.bolt.y, 10 + Math.sin(G.time * 30) * 2, 0, 6.283); ctx.stroke(); }
  for (const e of G.enemies) if (e.aim) {
    const k = 1 - e.aimT / 0.4, ax = Math.round(e.aim.x), ay = Math.round(e.aim.y);
    ctx.strokeStyle = 'rgba(228,59,68,' + (0.7 + k * 0.3) + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(Math.round(e.x), Math.round(e.y) + 3); ctx.lineTo(ax, ay + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax, ay + 3, 12 - k * 5, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(228,59,68,' + (0.3 + k * 0.5) + ')'; ctx.beginPath(); ctx.arc(ax, ay + 3, 3, 0, 6.283); ctx.fill();
  }
  // a cleared waystone glows: it is the way home
  if(META.waypoints[G.regionKey]){
    const wp=waypointPosition(G.regionKey);
    sheets.waystone.draw('glow',G.frame*16,wp.x,wp.y);
    text('WAYPOINT',wp.x,wp.y-22,'#2ce8f5',6,'center');
  }
  if (curReg().state === 'cleared' && M.stone) {
    ctx.strokeStyle = `rgba(44,232,245,${0.4 + Math.sin(G.time * 4) * 0.3})`;
    ctx.beginPath(); ctx.arc(M.stone.x, M.stone.y + 4, 16 + Math.sin(G.time * 4) * 2, 0, 6.283); ctx.stroke();
  }
  for (const f of G.fx) {
    if (f.sheet === 'ice_bloom') {
      const u = clamp(f.t / 450, 0, 1), r = f.radius * (0.3 + 0.7 * Math.min(1, u * 3));
      ctx.save(); ctx.globalAlpha = (1 - u) * 0.7;
      ctx.fillStyle = '#2ce8f5'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        drawSnowflake(f.x + Math.cos(a) * r * 0.75, f.y + Math.sin(a) * r * 0.75, 4 * (1 - u) + 2, a);
      }
      ctx.restore();
    } else sheets[f.sheet].draw(f.anim, f.t, f.x, f.y, { scale: f.scale, alpha: f.alpha });
  }
  drawGardenWind(camx,camy,true);
  drawEnvironment(camx,camy,true);
  drawServiceLabel();
  // Draw above foliage so an important conversation cannot disappear behind a tree.
  if(!HUB.menu)for(const k of M.keepers)if(vis(k)) {
    const marker=keeperQuestMarker(k);if(!marker)continue;
    const x=Math.round(k.x),y=Math.round(k.y-(k.npc?Math.max(24,sheets[k.npc].h+4):28));
    ctx.fillStyle='#181425';ctx.fillRect(x-8,y-10,16,19);
    ctx.fillStyle=marker==='!'?'#fee761':'#a2e89a';ctx.fillRect(x-6,y-8,12,14);ctx.fillRect(x-2,y+6,4,2);
    text(marker,x,y-6,'#181425',10,'center');
  }
  for (const t of G.texts) text(t.str, Math.round(t.x), Math.round(t.y), t.color, 8, 'center');
  ctx.restore();
  if (curReg().night) { ctx.fillStyle = 'rgba(20,16,70,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (G.begun && curReg().state !== 'cleared' && curReg().T < 60) { ctx.fillStyle = `rgba(60,20,80,${(60 - curReg().T) / 60 * 0.3})`; ctx.fillRect(0, 0, W, H); }
  if (G.bossIntro) {
    const { queue, t } = G.bossIntro, b = queue[0], def = BOSS_ENTRANCES[b.type] || { color: '#e43b44', line: 'A CROWN AWAKENS' };
    ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 48, W, 48);
    text(def.line, W / 2, 14, def.color, 6, 'center');
    text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, H - 36, def.color, 12, 'center');
    text(t < 3.1 ? 'AWAKENING' : 'READY YOURSELF', W / 2, H - 16, '#c0cbdc', 6, 'center');
  } else drawHud();
  if (HUB.menu) drawMenu(HUB.menu, 1 / 60);
  else if (G.state === 'levelup') drawLevelUp();
  else if (G.state === 'choice') drawChoice();
  else if (G.state === 'map') drawMapOverlay();
  else if (G.state === 'pause') { dim(); text('V / CLICK: SWORD AIM ' + (manualSwordAim ? 'MANUAL' : 'AUTO'), W / 2, H / 2 + 58, '#fee761', 7, 'center'); text('MANUAL: MOUSE TO AIM, WASD / ARROWS TO MOVE', W / 2, H / 2 + 72, '#c0cbdc', 6, 'center'); text('PAUSED', W / 2, H / 2 - 12, '#fee761', 16, 'center'); text('P TO RESUME   M FOR THE MAP', W / 2, H / 2 + 14, '#c0cbdc', 8, 'center'); text(G.risk ? 'Q TO GIVE UP. EVERYTHING AT STAKE IS LOST.' : 'Q TO GIVE UP AND WALK BACK TO THE WARD', W / 2, H / 2 + 30, G.risk ? '#e43b44' : '#8b9bb4', 6, 'center'); text(G.begun ? 'T TO GIVE UP AND RETURN TO THE TITLE AND YOUR FILES' : 'T FOR THE TITLE AND YOUR FILES', W / 2, H / 2 + 40, '#8b9bb4', 6, 'center'); }
  else if (G.state === 'over') drawOver();
  else if (G.state === 'clear') drawClear();
  if(G.waypointTutorial&&G.state==='play'){
    dim(.8);drawPanel(32,56,416,164,true);
    text('WAYPOINT UNLOCKED',W/2,72,'#2ce8f5',14,'center');
    text('YOUR JOURNEY IS NOW ON THE WORLD MAP.',W/2,102,'#fee761',8,'center');
    text('ENTER A ZONE TO UNLOCK ITS WAYPOINT FOR GOOD.',W/2,122,'#c0cbdc',8,'center');
    text('IN MAPLE GARDEN, PRESS M AND SELECT A WAYPOINT.',W/2,142,'#c0cbdc',8,'center');
    text('CHOOSE FAST TRAVEL TO VISIT IT AGAIN.',W/2,158,'#c0cbdc',8,'center');
    text('OUTSIDE TOWN, FOLLOW THE CONNECTING TRAILS.',W/2,174,'#c0cbdc',8,'center');
    text('M: OPEN WORLD MAP     ENTER: CONTINUE',W/2,198,'#fee761',8,'center');
  }
  if (touch && G.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 24, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(d, 24);
    ctx.beginPath(); ctx.arc(touch.ox + dx / d * l, touch.oy + dy / d * l, 8, 0, 6.283); ctx.fill();
  }
}
function iconFrame(name) { return name === 'lightning' ? 1 : 0; }
function drawSnowflake(x, y, radius, rotation = 0) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  // Snapped pixels keep the six branching arms crisp as the flake grows.
  for (const [color, size] of [['#124e89', 3], ['#2ce8f5', 2], ['#ffffff', 1]]) {
    ctx.fillStyle = color;
    const dot = (px, py) => ctx.fillRect(Math.round(px) - Math.floor(size / 2), Math.round(py) - Math.floor(size / 2), size, size);
    for (let i = 0; i < 6; i++) {
      const a = rotation + i * Math.PI / 3, dx = Math.cos(a), dy = Math.sin(a);
      for (let n = 0; n <= radius; n++) dot(dx * n, dy * n);
      for (const side of [-1, 1]) for (let n = 0; n <= radius * 0.3; n++) {
        const b = a + side * Math.PI / 3;
        dot(dx * radius * 0.55 + Math.cos(b) * n, dy * radius * 0.55 + Math.sin(b) * n);
      }
    }
  }
  ctx.restore();
}
function drawIcon(name, x, y, scale) {
  if (name === 'ice_shard') { drawSnowflake(x, y, 7 * (scale || 1)); return; }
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
  // before the run begins the counter is the bank the keepers spend (META); once out it is this run's pickups
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 36); text(String(G.begun ? G.acorns : META.acorns), W - 52, 32, '#b86f50');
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
  const objective=worldObjective(),notice=G.banner&&G.banner.msg!==objective;
  if (notice) { ctx.save(); ctx.globalAlpha = Math.min(1, G.banner.t * 2); text(G.banner.msg, W / 2, 72, G.banner.color, Math.min(10, Math.floor((W-20)/G.banner.msg.length)), 'center'); ctx.restore(); }
  if (!bosses.length && G.state==='play'&&!HUB.menu) text(objective, W/2, notice?88:72, G.questShow>0?'#fee761':'#c0cbdc', Math.min(6,Math.floor((W-20)/objective.length)), 'center');
  // the prompt line at the foot of the screen
  let prompt = null, pc = '#fee761';
  if (ward && !G.begun) prompt = 'MAPLE GARDEN. VISIT THE KEEPERS OR LEAVE THROUGH THE SOUTH GATE.';
  if (HUB.near) prompt = keeperInteractionPrompt(HUB.near);
  else if (G.nearHome) { prompt = 'ENTER: STEP INTO THE WAYSTONE AND GO HOME'; pc = (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff'; }
  else if (G.nearGate) {
    const g = G.nearGate, r = REGION_DEFS[g.to];
    prompt = g.open && r && !r.future ? `FOLLOW THE TRAIL TO ${r.name}` : g.open ? `${g.label || 'THE GATE'} STANDS OPEN` : `${g.label || 'THE GATE'}: ${r ? r.name : 'BEYOND'} LIES BEYOND`;
    pc = '#8b9bb4';
    if (r && r.future) text('(NOT BUILT YET: ' + r.hint + ')', W / 2, H - 40, '#5a6988', 5, 'center');
  }
  if (prompt && G.state === 'play' && !HUB.menu) text(prompt, W / 2, H - 30, pc, Math.min(6,Math.floor((W-12)/prompt.length)), 'center');
  if(codexOpen() && G.state==='play' && !HUB.menu) text('C: CODEX',W-6,52,'#c0cbdc',6,'right');
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (manualSwordAim && aimPointer && G.state === 'play' && !HUB.menu) {
    const x = Math.round(aimPointer.x), y = Math.round(aimPointer.y);
    ctx.fillStyle = '#fee761';
    ctx.fillRect(x - 5, y, 3, 1); ctx.fillRect(x + 3, y, 3, 1);
    ctx.fillRect(x, y - 5, 1, 3); ctx.fillRect(x, y + 3, 1, 3);
  }
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
}
// The full-resolution field atlas is isolated from combat and balance code.
function drawMapOverlay() { renderPixelMap(); }
function drawLevelUp() { renderPixelLevelUp(); }
function drawChoice() {
  dim(0.8);
  const c = G.choice, st = runStake(), before = clearedRegions();
  text(c.atStone ? 'THE WAYSTONE HUMS. GO HOME?' : 'THE WAY HOME OPENS', W / 2, 22, '#2ce8f5', 14, 'center');
  drawPanel9('ui_panel_gold', 'gold', W / 2 - 200, 44, 400, 100);
  text('WHAT THIS RUN IS WORTH RIGHT NOW', W / 2, 52, '#fee761', 8, 'center');
  sheets.acorn.draw('idle', G.frame * 16, W / 2 - 96, 70); text(`${st.total} ACORNS  (QUEST BONUS ${st.bonus}, GREED x${G.mods.greed.toFixed(2)})`, W / 2 - 86, 66, '#ffffff', 6);
  const lines = [];
  if(G.carriedBook&&!META.story.bookRecovered)lines.push('LOST BOOK: BRING IT SAFELY HOME TO ELWIN');
  if(G.maps.woods?.campState==='restored'&&!META.camps.lanternrest)lines.push('LANTERNREST: NEW STARTING POINT IF YOU GO HOME');
  if(G.maps.woods?.lodgeState==='rescued'&&!META.story.fern)lines.push('GO HOME TO RECRUIT FERN');
  for (const k of G.cleared) lines.push(`${REGION_DEFS[k].name} CLEARED${regionClears(k) ? '' : ' (FIRST TIME: CHARTED)'}`);
  const newLands = REGION_ORDER.filter(k => !regionClears(k) && G.cleared.includes(k)).length;
  if (newLands) lines.push(`SHRINE BLESSINGS WOULD REACH LV ${Math.min(5, 1 + before + newLands)}`);
  const hc = Object.assign({}, META.heroClears[G.heroKey] || {}); let gain = 0;
  for (const k of G.cleared) if (!hc[k]) { hc[k] = 1; gain++; }
  if (gain) lines.push(`${G.hero.name.toUpperCase()} MASTERY +${gain}`);
  if (G.cleared.includes('meadow') && !heroOpen('violet')) lines.push('VIOLET WOULD JOIN THE HALL OF HEROES');
  lines.slice(0, 5).forEach((l, i) => text(l, W / 2 - 96, 80 + i * 10, '#63c74d', 6));
  text('RETURN TO THE WARD TO SECURE YOUR REWARDS AND DISCOVERIES.', W / 2, 152, '#c0cbdc', 6, 'center');
  const b = choiceBtnRect();
  drawPanel(b.x, b.y, b.w, b.h, true);
  text('GO HOME', b.x + b.w / 2, b.y + 8, '#fee761', 10, 'center');
  text('KEEP EVERYTHING', b.x + b.w / 2, b.y + 26, '#63c74d', 6, 'center');
  sheets.ui_cursor.draw('bounce', G.frame * 16, b.x - 8, b.y + 20);
  text('ENTER: GO HOME', W / 2, H - 14, '#8b9bb4', 6, 'center');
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
    const tips = ['THE SHRINE MAKES EVERY RUN A LITTLE STRONGER.', 'FARM THE MEADOWS, THEN GO FOR KINGSHILL.', 'PRESS M FOR THE MAP. PLAN THE ROUTE BEFORE NIGHT.', 'LIGHT THE THREE BEACONS AND THE VAULT OPENS.', 'LIGHT THE FORD CAMP AND YOU CAN SET OUT FROM IT.', 'BEASTS FEAR DIFFERENT THINGS. THE NOTICE BOARD REMEMBERS.'];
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
// back to the title (and from there the file select). Leaving a run this way is giving up, like Q on the pause screen.
function toTitle() { touch = null; HUB.menu = null; HUB.near = null; hideKeeperMenu(); G = null; screen = 'title'; }
// file select: three files, pick one to enter the garden; X deletes one after a second question
const FILES = { sel: 0, confirm: -1, yes: false };
function openFiles() {
  let n = lastFile(); for (let i = 1; !n && i <= SAVE_FILES; i++) if (fileUsed(i)) n = i;
  FILES.sel = Math.max(0, n - 1); FILES.confirm = -1; FILES.yes = false; screen = 'files';
}
function pickFile(n) { useFile(n); hideKeeperMenu(); SFX.levelup(); returnToWard(); }
function askDelete(i) { if (!fileUsed(i + 1)) return; FILES.sel = i; FILES.confirm = i; FILES.yes = false; SFX.select(); }
function answerDelete(yes) { if (yes) { deleteFile(FILES.confirm + 1); SFX.hit(); } else SFX.select(); FILES.confirm = -1; }
function filesPress(k) {
  if (FILES.confirm >= 0) {
    if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D', 'ArrowUp', 'ArrowDown', 'w', 's', 'W', 'S', 'Tab'].includes(k)) { FILES.yes = !FILES.yes; SFX.select(); }
    else if (k === 'Enter' || k === ' ') answerDelete(FILES.yes);
    else if (k === 'Escape' || k === 'Backspace') answerDelete(false);
    return;
  }
  if (k === 'ArrowUp' || k === 'w' || k === 'W') { FILES.sel = (FILES.sel + SAVE_FILES - 1) % SAVE_FILES; SFX.select(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { FILES.sel = (FILES.sel + 1) % SAVE_FILES; SFX.select(); }
  else if (k === 'Enter' || k === ' ') pickFile(FILES.sel + 1);
  else if (k === 'Delete' || k === 'x' || k === 'X') askDelete(FILES.sel);
  else if (k === 'Escape' || k === 'Backspace') { hideKeeperMenu(); screen = 'title'; SFX.select(); }
}
function renderFiles(dt) { title.t += dt; drawTitleWorld(Math.round(title.t * 20), 0); dim(0.5); renderFileSelect(dt); }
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
  sheets[HEROES[META.hero].sheet].draw('walk', title.t * 1000, 120, 192, { scale: 2 });
  sheets.king_shroomp.draw('walk', title.t * 1000, W - 60, 190, { flip: true });
  sheets.ui_logo.draw('logo', 0, W / 2, 62, { scale: 3 });
  sheets.star.draw('fly', title.t * 1000, W / 2 - 160, 62); sheets.star.draw('fly', title.t * 1000 + 100, W / 2 + 160, 62);
  text('2.0 THE REALM', W / 2 + 128, 92, '#c0cbdc', 8, 'center');
  if ((title.t * 2 | 0) % 2 === 0) text('PRESS ENTER OR TAP TO ENTER THE MAPLE GARDEN', W / 2, 126, '#c0cbdc', 8, 'center');
  text('WASD / ARROWS TO MOVE  -  AUTO ATTACK  -  V: SWORD AIM  -  M: MAP', W / 2, 148, '#8b9bb4', 6, 'center');
  text('CASTLE LUMEN STANDS SEALED. CLEAR THE MEADOWS, THEN GO HOME RICH OR RISK IT ALL.', W / 2, 160, '#8b9bb4', 6, 'center');
}


// ------------------------------------------------------------ the Ward's keepers and their menus
// The Outer Ward is part of the world, so there is no separate hub screen any more. Keepers stand
// in front of their doors; walking up and pressing Enter opens the same menus the old hub had,
// drawn over a paused game.
const HUB = { menu: null, near: null, t: 0 };
function keeperVisible(k) {
  if(k.role==='woodsSide'&&k.node>=0) return !!G.map.errands?.[k.errand]?.started&&!G.map.errands[k.errand].found.includes(k.node);
  if(k.role==='rangerLodge') return G.map.campState==='restored' && G.map.lodgeState!=='secured';
  if(k.role==='gateLead') return !META.story.morrel;
  if(k.role==='morrel') return !META.story.morrel;
  if(k.role==='morrelTown') return !!META.story.morrel;
  if(k.role==='violetRescue') return !!META.story.morrel&&!!META.story.bossLead&&!heroOpen('violet');
  if(k.role==='townHero') return (k.hero!=='violet'||!!META.story.morrel)&&heroOpen(k.hero)&&META.hero!==k.hero;
  return true;
}
function syncWoodsErrands(M) {
  const errands=M.errands;if(!errands)return;
  const data=M.objects.woods_errands;
  M.props=M.props.filter(p=>!p.name.startsWith('ww_lost_tools')||!data.tools.nodes.some(([x,y],i)=>p.tx===x&&p.ty===y&&errands.tools.found.includes(i)));
  for(const p of M.props)if(p.name==='ww_spring_lantern') {
    const i=data.lanterns.nodes.findIndex(([x,y])=>p.tx===x&&p.ty===y);
    p.d={...p.d,a:errands.lanterns.found.includes(i)?'lit':'unlit'};
  }
  if(typeof atlas!=='undefined')atlas.map=null;
}
function meadowBossReady() { return !!META.story.morrel && ((!!META.story.bossLead && !!META.story.rescue) || heroOpen('violet')); }
function hallHeroes(m) { return m.t.hero ? [m.t.hero] : [...HERO_ORDER,null]; }
function farmBeaconLit() { return !!G.maps.meadow?.beacons.find(b=>b.tx===43&&b.ty===60)?.lit; }
function worldObjective() {
  if(G.carriedBook&&!META.story.bookRecovered)return 'LOST BOOK RECOVERED - RETURN HOME AT LANTERNREST';
  if(G.regionKey==='meadow'&&!G.begun&&META.story.bookRecovered&&!META.story.bookHandedIn)return 'BRING THE LOST BOOK TO ELWIN AT THE SPELL PAVILION';
  if(HUB.near?.role==='woodsSide') {
    const k=HUB.near,e=G.map.errands[k.errand];
    if(!e.done)return `OPTIONAL: ${k.errand==='tools'?'ROWAN\'S TOOLKIT':'SPRING LANTERNS'} ${e.found.length}/3 - ENTER`;
  }
  if(G.regionKey==='woods') {
    const state=G.map.campState;
    if(state==='idle')return HUB.near?.role==='lanternrest'?'EXAMINE THE OVERGROWN WAYSTONE':'FIND LANTERNREST - WEST OF THE FALLEN OAK - M: MAP';
    if(state==='fighting')return `CLEAR LANTERNREST: ${G.map.campKills}/6 BRIARLINGS`;
    if(state==='cleared')return 'RETURN TO LANTERNREST AND RESTORE THE WAYSTONE';
    if(!META.camps.lanternrest)return 'LANTERNREST RESTORED - RETURN HOME TO SECURE THE ROUTE';
    if(G.map.lodgeState==='idle')return 'FIND FERN - CROSS THE WEST BRIDGE TO THE RANGER LODGE';
    if(G.map.lodgeState==='fighting')return `DEFEND THE LODGE: ${G.map.lodgeKills}/5 - DEFEAT THE BRIAR CAPTAIN`;
    if(G.map.lodgeState==='cleared')return 'THE LODGE IS SAFE - TALK TO FERN';
    if(G.map.lodgeState==='rescued')return 'BRING FERN HOME - RETURN TO LANTERNREST';
    if(META.story.bookLead&&!META.story.bookRecovered&&!META.story.bookHandedIn)return G.map.runegate?.open?'THE ROOT ARCHIVE IS OPEN - FIND THE LOST BOOK - M: MAP':'FIND THE LOST BOOK - LIGHT THE THREE WOODS BEACONS - M: MAP';
    if(curReg().state==='cleared')return 'WOODS CLEARED - RETURN HOME AT EITHER WAYSTONE';
    return 'SEEK THE HOLLOW OAK - OPTIONAL: BEACONS AND SPORE GARDEN';
  }
  if(G.regionKey==='meadow') {
    const s=META.story;
    if(!s.morrel&&!s.errand&&!s.beacons)return !G.begun&&!s.gateLead?'TALK TO TAM BESIDE THE SOUTH GATE':'FIND MORREL AT WINDMILL FARM - M: MAP';
    if(!s.morrel) return s.beacons?'QUEST 1: RETURN TO MORREL AT WINDMILL FARM':`QUEST 1: LIGHT THE BEACONS ${curReg().beacons}/${G.map.beacons.length} - M: MAP`;
    if(!heroOpen('violet')) return !s.bossLead?'TALK TO MORREL BY THE TOWN FOUNTAIN':!s.rescue?'QUEST 2: FIND VIOLET AT KINGSHILL - M: MAP':'QUEST 2: HELP VIOLET DEFEAT THE KING';
  }
  if(G.regionKey==='meadow'&&!G.begun&&regionClears('woods')&&!META.story.bookLead&&!META.story.bookHandedIn)return 'ELWIN HAS NEWS OF A LOST BOOK - VISIT THE SPELL PAVILION';
  if(G.regionKey==='meadow'&&heroOpen('violet'))return !META.story.woodsLead?'TALK TO VIOLET IN THE TOWN SQUARE':!G.begun?'FOLLOW THE WESTERN TRAIL TO THE WOODS - M: WORLD MAP':'TAKE THE WESTERN GATE TO THE WOODS - M: MAP';
  const M=G.map, vault=M.props.find(p=>p.name==='vault');
  return vault?.taken?'VAULT CLAIMED - SEEK THE GUARDIAN - M: MAP':M.runegate?.open?'VAULT OPEN - CLAIM YOUR TREASURE - M: MAP':`BEACONS ${curReg().beacons}/${M.beacons.length} - LIGHT ALL TO OPEN THE VAULT`;
}
function openKeeper(t) {
  if(!keeperVisible(t)) return;
  if(t.menu==='setout'){HUB.menu=null;openWorldMap();return;}
  if(t.role==='morrelTown'&&heroOpen('violet'))t={...t,title:'OUR GROWING TOWN',line:'Violet is home! Our friends are gathering in the town square.'};
  if(t.menu==='unlocks')t={...t,line:META.story.bookHandedIn?'The book is yours now. Keep it close on your travels.':META.story.bookRecovered?'You found it! Set it here, where the roots cannot reach.':bookQuestItem()?'A book vanished into the roots long ago. If you find it, bring it home.':'Thunder and enchanted orbs. There is old magic in these woods.'};
  if(t.role==='woodsSide'&&t.node<0) {
    const e=G.map.errands[t.errand];
    t={...t,npc:t.errand==='tools'?'ww_woodcutter':undefined,line:e.done?(t.errand==='tools'?'There they are! Now I can mend our camp. Thank you for looking in the quiet corners of the Woods.':'The water remembers every little light. Rest here whenever the trail has been hard on you.'):t.line};
  }
  if(t.role==='rangerLodge') {
    const state=G.map.lodgeState;
    t={...t,line:state==='fighting'?'The Briar Captain is guarding the journal. Keep moving in the clearing; the moths can cross the trees.':state==='cleared'?'You came back for me. The journal names an old sanctuary beyond the Root Archive. Let us get it safely to town first.':state==='rescued'?'I can follow the trail from here. Return to the Lanternrest waystone and choose home. I will meet you in the town square.':t.line};
  }
  if(t.role==='lanternrest'&&G.map.campState==='restored')t={...t,line:META.camps.lanternrest?'Lanternrest shines again. Its path is known to the town. Rest here before choosing your next expedition.':'The light has returned. Carry this discovery home to secure the route, or explore deeper with it at stake.'};
  if(t.hero==='violet'&&!META.story.woodsLead)t={...t,menu:'errand',role:'woodsLead',title:'BEYOND THE FALLEN OAK',line:'Those creatures came from the Woods. I know an old trail to Lanternrest. Restore its waystone and we can explore from there.'};
  if(t.shop==='apothecary'&&!META.story.morrel) t={...t,npc:null,menu:'note',who:'MORREL\'S NOTE',line:'Gone to Windmill Farm to tend the beacons. Find me beside the farm beacon, southwest of town. - Morrel'};
  HUB.menu = { kind: t.menu, t, sel: 0, msg: null };
  if (t.menu === 'hall') HUB.menu.sel = Math.max(0, hallHeroes(HUB.menu).indexOf(META.hero));
  if (t.menu === 'bestiary') HUB.menu.sel = Math.max(0, ENEMY_ORDER.findIndex(k => beast(k).met));
  t.at = 0; SFX.select();
}
function closeMenu() { if (HUB.menu) { HUB.menu.t.at = 0; HUB.menu = null; hideKeeperMenu(); SFX.select(); } }
// One source of truth for dialogue actions and important world markers.
// Opening a conversation never accepts it; existing story/run flags own its state.
function questDialogueState(m, it) {
  const s=META.story, k=m.t;
  const state=(status,label,mode,marker=null)=>({allowed:true,status,action:'ENTER: '+label,mode,marker,
    hint:mode==='accept'?'Accept to start. ESC: Later leaves this available.':mode==='close'?status==='ACTIVE'?'Already active. Follow the objective; ENTER or ESC closes.':'Nothing more to accept. ENTER or ESC closes.':mode==='turnin'?'Ready to finish. Confirm to continue your journey.':'Confirm this action, or ESC to leave.'});
  const offer=(label='ACCEPT QUEST')=>state('NEW',label,'accept','!');
  const active=()=>state('ACTIVE','CLOSE','close');
  const ready=label=>state('READY',label,'turnin','?');
  const done=()=>state('DONE','CLOSE','close');
  if(it?.action==='book')return s.bookRecovered?ready('RETURN BOOK'):s.bookLead?active():offer();
  if(m.kind!=='errand')return null;
  if(k.role==='gateLead')return s.errand||s.beacons?done():s.gateLead?active():offer('ACCEPT LEAD');
  if(k.role==='woodsLead')return s.woodsLead?done():offer('ACCEPT & CHOOSE');
  if(k.role==='morrelTown')return heroOpen('violet')?done():s.bossLead?active():offer();
  if(k.role==='violetRescue')return s.rescue?active():offer('HELP VIOLET');
  if(k.role==='morrel')return s.beacons?ready('BRING MORREL HOME'):s.errand?active():offer();
  if(k.role==='woodsSide') {
    const e=G.map.errands[k.errand];
    if(k.node>=0)return state('OBJECTIVE',k.errand==='tools'?'COLLECT TOOL':'LIGHT LANTERN','action');
    if(!e.started)return offer();
    if(!e.done)return e.found.length===3?ready(k.errand==='tools'?'RETURN TOOLKIT':'RESTORE SPRING'):active();
    return k.errand==='tools'?done():state('SERVICE','USE SPRING','action');
  }
  if(k.role==='lanternrest')return G.map.campState==='idle'?offer('CLEAR THE ROOTS'):G.map.campState==='fighting'?active():G.map.campState==='cleared'?ready('RESTORE WAYSTONE'):state('WAYSTONE','HOME OR EXPLORE','action');
  if(k.role==='rangerLodge')return G.map.lodgeState==='idle'?offer('DEFEND THE LODGE'):G.map.lodgeState==='fighting'||G.map.lodgeState==='rescued'?active():ready('RECOVER JOURNAL');
  if(k.role==='spring')return state('SERVICE','USE SPRING','action');
  return null;
}
function keeperQuestMarker(k) {
  if(!keeperVisible(k))return null;
  const t=k.hero==='violet'&&!META.story.woodsLead?{...k,menu:'errand',role:'woodsLead'}:k;
  return questDialogueState({kind:t.menu,t},t.menu==='unlocks'?bookQuestItem():null)?.marker||null;
}
function keeperInteractionPrompt(k) {
  const marker=keeperQuestMarker(k);
  if(marker)return `ENTER: ${marker==='!'?'! NEW QUEST':'? READY TO FINISH'} - ${k.who}`;
  return `ENTER: ${k.role==='lanternrest'?'EXAMINE LANTERNREST WAYSTONE':k.role==='spring'?'VISIT THE FAIRY SPRING':k.shop==='apothecary'&&!META.story.morrel?'READ MORREL\'S NOTE':k.who==='NOTICE BOARD'?'READ THE BESTIARY':'TALK TO '+k.who}`;
}
function finishDialogue(msg, bad=false) {
  closeMenu();
  if(msg)banner(msg,bad?'#ffb4a3':'#a2e89a');
}
function say(msg, bad) { HUB.menu.msg = { text: msg, bad: !!bad, t: 6 }; if (bad) SFX.hit(); else SFX.pickup(); }
function spend(cost) { if (META.acorns < cost) { say('NOT ENOUGH ACORNS. THE MEADOWS ARE FULL OF THEM.', true); return false; } META.acorns -= cost; return true; }
function menuItems(m) {
  const items = [];
  if(m.kind==='codex')return codexOpen()?Object.keys(EVOS).filter(formulaKnown).map(k=>({key:k,name:EVOS[k].name,weapon:k})):[];
  if(m.kind==='errand') {
    const role=m.t.role, s=META.story;
    if(role==='woodsSide') {
      const e=G.map.errands[m.t.errand],tools=m.t.errand==='tools';
      const name=m.t.node>=0?(tools?'Collect the tool':'Light the lantern'):e.done?(tools?'The toolkit is restored':'Receive a spring blessing'):!e.started?(tools?'Look for the toolkit':'Restore the three lights'):e.found.length===3?(tools?'Return the toolkit':'Wake Mirror Spring'):`${e.found.length}/3 ${tools?'tools found':'lanterns lit'}`;
      const desc=m.t.node>=0?(tools?'Carry this back to Rowan at Lanternrest.':'Kindle this light, then find the others around Mirror Spring.'):e.done?(tools?'Rowan can repair the camp again. Thank you for bringing his tools home.':'The spring restores all hearts once each expedition. Its blessing waits until you need it.'):!e.started?(tools?'Search beside the ranger lodge, south of the Root Archive and on the eastern side of the Spore Garden. Return all three for 12 carried acorns.':'Find the three lanterns around the spring. Return here for a full heal and 8 carried acorns.'):e.found.length===3?'All three are ready. Finish the errand here, then return home to preserve the discovery.':(tools?'The field atlas marks the missing tools. Return to Rowan when you have all three.':'The field atlas marks the unlit lanterns. Each waits on the walkable shore.');
      return [{key:'errand',name,desc,icon:tools?'hammer':'potion',cost:0}];
    }
    if(role==='gateLead')return [{key:'errand',name:'Find Morrel',desc:'Follow the western road to Windmill Farm. Speak to Morrel beside the beacon to learn how to bring him home.',icon:'potion',cost:0}];
    if(role==='woodsLead')return [{key:'errand',name:'Find Lanternrest',desc:'Follow the western Fallen Oak trail into the Woods. Entering unlocks its waypoint; from town, press M to travel there again. Clear Lanternrest to open a way home.',icon:'fireball',cost:0}];
    if(role==='lanternrest') {
      const state=G.map.campState;
      if(state==='restored')return [{key:'errand',name:'Return home or explore',desc:META.camps.lanternrest?'The route is secured. Bank your rewards here, or seek the Hollow Oak. Three beacons open the Root Archive; the Spore Garden holds another chest.':'Return home to secure Lanternrest as a starting point. Continuing puts this discovery and your carried rewards at risk.',icon:'waystone',cost:0}];
      return [{key:'errand',name:state==='idle'?'Clear the roots':state==='fighting'?`Briarlings defeated: ${G.map.campKills}/6`:'Restore the waystone',desc:state==='idle'?'Disturb the roots to draw out six briarlings. Defeat them, then return to this stone.':state==='fighting'?'Defeat the remaining briarlings. Your weapons attack automatically; keep moving through the clearing.':'The roots have loosened. Restore the light to open a way home. The Woods guardian remains undefeated.',icon:'waystone',cost:0}];
    }
    if(role==='rangerLodge') {
      const state=G.map.lodgeState;
      return [{key:'errand',name:state==='idle'?'Defend the lodge':state==='fighting'?`Lodge defenders: ${G.map.lodgeKills}/5`:state==='cleared'?'Recover the trail journal':'Return to Lanternrest',desc:state==='idle'?'Face the Briar Captain and four woodland creatures. Use the open clearing south of the lodge to dodge.':state==='fighting'?'Defeat all five attackers, then speak to Fern. The captain has an amber health bar.':state==='cleared'?'Bring Fern and her journal safely home to unlock her as a playable companion. Defeat loses this discovery.':'Take the road east across the bridge. Use the Lanternrest waystone and choose home to secure the rescue.',icon:'boomerang',cost:0}];
    }
    if(role==='spring') return [{key:'errand',name:'Receive a blessing',desc:'Light the farm beacon for an optional full heal, once per run.',icon:'potion',cost:0}];
    if(role==='morrelTown') return [{key:'errand',name:heroOpen('violet')?'Our growing town':'Someone needs help',desc:heroOpen('violet')?'Violet is safe! Talk to your companions in the square to play as them.':'Violet held the creatures back while I escaped. Find her at Kingshill and help her defeat the King.',icon:'potion',cost:0}];
    if(role==='violetRescue') return [{key:'errand',name:s.rescue?'Defeat the King':'Help Violet',desc:'Help me defeat the King. Then I will move to the town square and you can play as me.',icon:'fireball',cost:0}];
    return [{key:'errand',name:s.beacons?'Return to town together':'Light the meadow beacons',desc:s.beacons?'The beacons are lit! Bring Morrel home. A free tonic awaits, and he has news to share by the fountain.':(s.errand?`Beacons lit: ${curReg().beacons}/${G.map.beacons.length}. `:'')+'Light all three meadow beacons, then return to Morrel at Windmill Farm.',icon:'potion',cost:0}];
  }
  const unlockItem=u=>Object.assign({permanent:true,owned:!!META.unlocks[u.key],gated:(u.req||0)>clearedRegions(),icon:(x,y)=>{const s=sheets[u.weapon];s.drawFrame(iconFrame(u.weapon),x,y,{alpha:META.unlocks[u.key]?1:.5});}},u);
  if (m.kind === 'shrine') for (const k of STAT_ORDER) {
    const d = STATS[k], lv = d.automatic ? rerollLimit() : statLv(k), cap = d.automatic ? rerollLimit() : statCap(k), maxed = lv >= d.max, capped = lv >= cap;
    items.push({ key: k, name: d.name, desc: d.desc, automatic: !!d.automatic, lv, max: d.max, cap, maxed, capped, req: d.req || 0, cost: maxed ? 0 : d.cost * (lv + 1), icon: (x, y) => sheets[d.sheet || 'ui_stat'].draw(k, 0, x, y, { scale: 2 }) });
  } else if (m.kind === 'shop') {
    for (const it of SHOPS[m.t.shop]) items.push(Object.assign({}, it, { owned: META.boosts[it.key] || 0, icon: (x, y) => drawIcon(it.icon, x, y) }));
    for(const u of UNLOCKS.filter(u=>u.vendor===m.t.shop)) items.push(unlockItem(u));
  } else if (m.kind === 'unlocks') {
    const quest=bookQuestItem();if(quest)items.push(quest);
    if(codexOpen())items.push({key:'codex',action:'codex',name:'Open the Codex',desc:'Read the formulas preserved in your book.',iconName:'holy_book'});
    for (const u of UNLOCKS.filter(u=>!u.vendor))items.push(unlockItem(u));
  } else if (m.kind === 'setout') for (const s of spawnPoints()) {
    items.push({ key: s.key, name: s.name, desc: s.desc, open: s.open, cost: 0,
      icon: (x, y) => (s.key === 'ward' ? sheets.town_gate.drawFrame(0, x, y, { scale: 0.35 }) : s.key === 'camp' ? sheets.beacon.draw('lit', HUB.t * 1000, x, y) : sheets.waystone.draw('glow', HUB.t * 1000, x, y)) });
  }
  return items;
}
function menuConfirm() {
  const m = HUB.menu, items = menuItems(m), it = items[m.sel];
  if(!keeperVisible(m.t)){closeMenu();HUB.near=null;return;}
  if(questDialogueState(m,it)?.mode==='close')return closeMenu();
  if(m.kind==='codex'){if(!codexOpen())closeMenu();return;}
  if(it?.action==='codex'){openCodex();return;}
  if(it?.action==='book') {
    if(META.story.bookRecovered&&!META.story.bookHandedIn){
      META.story.bookHandedIn=true;META.unlocks.holy_book=true;
      META.book.formulas=[...new Set([...META.book.formulas,...BOOK_FORMULAS])];
      saveMeta();closeMenu();
      banner('UNHOLY BOOK AND CODEX DISCOVERED! C: CODEX','#2ce8f5');return;
    }
    if(!META.story.bookLead){META.story.bookLead=true;saveMeta();}
    return finishDialogue('QUEST ACCEPTED: FIND THE LOST BOOK IN THE ROOT ARCHIVE.');
  }
  if(m.kind==='errand') {
    const s=META.story;
    if(m.t.role==='woodsSide') {
      const id=m.t.errand,e=G.map.errands[id];
      if(m.t.node>=0){
        if(!e.started||e.done||e.found.includes(m.t.node))return;
        e.found.push(m.t.node);syncWoodsErrands(G.map);addFx('levelup','burst',m.t.x,m.t.y);closeMenu();
        return banner(`${e.found.length}/3 ${id==='tools'?'TOOLS FOUND':'LANTERNS LIT'}`,'#fee761');
      }
      if(!e.started){e.started=true;return finishDialogue(id==='tools'?'QUEST ACCEPTED: THREE LOST TOOLS MARKED ON YOUR MAP.':'QUEST ACCEPTED: THREE SHORE LANTERNS MARKED ON YOUR MAP.');}
      if(!e.done&&e.found.length<3)return closeMenu();
      if(!e.done){e.done=true;G.acorns+=id==='tools'?12:8;syncWoodsErrands(G.map);}
      if(id==='lanterns'&&!e.blessed&&G.player.hp<G.player.maxHp){e.blessed=true;G.player.hp=G.player.maxHp;addFx('levelup','burst',G.player.x,G.player.y);}
      return finishDialogue(id==='tools'?'TOOLKIT RESTORED! RETURN HOME TO KEEP THIS DISCOVERY.':e.blessed?'THE SPRING RESTORES YOUR HEARTS. RETURN HOME TO KEEP ITS LIGHT.':'YOUR HEARTS ARE FULL. THE SPRING WILL WAIT.');
    }
    if(m.t.role==='rangerLodge') {
      const M=G.map;
      if(M.lodgeState==='idle') {
        M.lodgeState='fighting';M.lodgeKills=0;closeMenu();
        for(const [type,x,y,captain] of [['ww_briar_captain',112,52,true],['ww_briarling',105,48],['ww_briarling',119,48],['ww_lantern_moth',106,52],['ww_lantern_moth',118,52]]) {
          const e=spawnEnemy(type,x*TS+8,y*TS+8);e.lodgeGuard=true;
          if(captain){e.lodgeCaptain=true;e.hp=e.maxHp=100;e.speed=40;e.dmg=1;}
        }
        banner('THE BRIAR CAPTAIN - DEFEND THE LODGE','#feae34');return;
      }
      if(M.lodgeState==='fighting')return say('THE CLEARING IS NOT SAFE YET. DEFEAT ALL FIVE ATTACKERS.',true);
      if(M.lodgeState==='cleared'){M.lodgeState='rescued';addFx('levelup','burst',m.t.x,m.t.y);}
      closeMenu();return banner('JOURNAL RECOVERED. BRING FERN HOME FROM LANTERNREST.','#2ce8f5');
    }
    if(m.t.role==='gateLead'){s.gateLead=true;saveMeta();return finishDialogue('LEAD ACCEPTED: FIND MORREL AT WINDMILL FARM.');}
    if(m.t.role==='woodsLead'){s.woodsLead=true;saveMeta();openStoryRoutes();openKeeper({...m.t,menu:'hall',role:'townHero',title:'CHOOSE YOUR COMPANION',line:'Follow the western Fallen Oak trail into the Woods. My fire works well against the woodland roots.'});return;}
    if(m.t.role==='lanternrest') {
      const M=G.map;
      if(M.campState==='idle') {
        M.campState='fighting';M.campKills=0;closeMenu();
        for(let i=0;i<6;i++) {const e=spawnAround('ww_briarling');e.campGuard=true;}
        banner('CLEAR THE ROOTS - DEFEAT SIX BRIARLINGS','#fee761');return;
      }
      if(M.campState==='fighting')return say('THE ROOTS STILL HOLD. DEFEAT THE REMAINING BRIARLINGS.',true);
      if(M.campState==='cleared'){M.campState='restored';addFx('levelup','burst',M.camp.x,M.camp.y);}
      closeMenu();openChoice(true);G.choice.atCamp=true;return;
    }
    if(m.t.role==='spring') {
      if(!farmBeaconLit()) return finishDialogue('LIGHT THE WINDMILL FARM BEACON TO WAKE THE SPRING.',true);
      let healed=false;
      if(!G.map.springUsed&&G.player.hp<G.player.maxHp){G.player.hp=G.player.maxHp;G.map.springUsed=true;healed=true;addFx('levelup','burst',G.player.x,G.player.y);}
      return finishDialogue(healed?'HEARTS RESTORED. THE SPRING WILL BLESS YOU AGAIN NEXT RUN.':G.map.springUsed?'YOU HAVE RECEIVED THIS RUN\'S BLESSING.':'YOUR HEARTS ARE FULL. THE BLESSING WILL WAIT.');
    }
    if(m.t.role==='morrelTown') {
      if(heroOpen('violet')) return closeMenu();
      s.bossLead=true;saveMeta();return finishDialogue('QUEST ACCEPTED: FIND VIOLET AT KINGSHILL. M: MAP');
    }
    if(m.t.role==='violetRescue') {
      s.rescue=true;saveMeta();closeMenu();
      if(curReg().state==='sleep') wakeBosses(false);
      return;
    }
    if(s.beacons&&!s.morrel){s.morrel=true;META.boosts.tonic=(META.boosts.tonic||0)+1;saveMeta();closeMenu();HUB.near=null;G.notes.push('MORREL JOINS TOWN. TALK TO HIM BY THE FOUNTAIN.');goHome();return;}
    s.errand=true;saveMeta();return finishDialogue('QUEST ACCEPTED: LIGHT THREE BEACONS, THEN RETURN TO MORREL.');
  }
  if (m.kind === 'shrine') {
    if (it.automatic) return say(`REROLLS ARE GRANTED BY UNLOCKED ZONES: ${rerollLimit()} PER RUN, UP TO ${STATS.reroll.max}.`);
    if (it.maxed) return say(`${it.name.toUpperCase()} IS ALREADY AT ITS PEAK.`, true);
    if (it.capped) return say(it.cap === 0 ? `CHART ${it.req} REGION${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CHART ANOTHER REGION TO DEEPEN ${it.name.toUpperCase()}.`, true);
    if (!spend(it.cost)) return;
    META.stats[it.key] = it.lv + 1; saveMeta(); say(`THE MEADOW ANSWERS. ${it.name.toUpperCase()} IS NOW LV ${it.lv + 1}.`);
    if (it.key === 'armor') { G.player.maxHp += 2; G.player.hp += 2; }
  } else if (m.kind === 'shop' && !it.permanent) {
    if (it.owned >= 3) return say('YOU CAN ONLY CARRY THREE OF THOSE.', true);
    if (!spend(it.cost)) return;
    META.boosts[it.key] = it.owned + 1; saveMeta(); say(`${it.name.toUpperCase()} PACKED. IT IS SPENT WHEN YOU LEAVE THE WARD.`);
  } else if (m.kind === 'unlocks' || it?.permanent) {
    if (it.owned) return say('YOU HAVE ALREADY LEARNED THIS.', true);
    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} REGIONS ARE CHARTED.`, true);
    if (!spend(it.cost)) return;
    META.unlocks[it.key] = true; saveMeta(); say(`${it.name.toUpperCase()} JOINS THE POWER POOL.`);
  } else if (m.kind === 'setout') {
    if (!it.open) return say(it.key==='lanternrest'?'RESTORE LANTERNREST AND RETURN HOME SAFELY.':it.key==='woodsTrail'?'RESCUE VIOLET AND ASK HER ABOUT THE WOODS.':it.key === 'camp' ? 'LIGHT THE FORD CAMP OUT IN THE FIELD FIRST.' : 'CLEAR KINGSHILL AND CARRY IT HOME FIRST.', true);
    HUB.menu = null; startRun(it.key);
  } else if (m.kind === 'hall') {
    const k = hallHeroes(m)[m.sel];
    if (!k) return say(`${FUTURE_HERO.blurb}. ${FUTURE_HERO.hint}.`, true);
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);
    META.hero = k; saveMeta(); say(`${HEROES[k].name.toUpperCase()} STEPS FORWARD. GOOD CHOICE.`);
    const keep = { x: G.player.x, y: G.player.y };
    if(G.begun)endRun(true);
    newGame('ward'); G.player.x = keep.x; G.player.y = keep.y;
    HUB.menu = null;
  }
  else closeMenu();
}
function menuMove(d, axis) {
  const m = HUB.menu, n = keeperCount(m);
  if (!n) return;
  if (axis === 'x' && n > MENU_PAGE_SIZE) return keeperPageMove(d);
  m.sel = (m.sel + d + n) % n; m.msg=null; SFX.select();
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
  keeperCanvasClick(p);
}
function acornTag(x, y, n, color = '#fee761', align = 'left') {
  const str = String(n), tw = str.length * 8 + 12;
  const x0 = align === 'right' ? x - tw : x;
  sheets.acorn.draw('idle', HUB.t * 1000, x0 + 4, y + 4); text(str, x0 + 12, y, color);
}
function canAffordAt(t) {
  if (t.menu === 'shrine') return STAT_ORDER.some(k => !STATS[k].automatic && statLv(k) < statCap(k) && META.acorns >= STATS[k].cost * (statLv(k) + 1));
  if (t.menu === 'shop') return SHOPS[t.shop].some(it => (META.boosts[it.key] || 0) < 3 && META.acorns >= it.cost) || UNLOCKS.some(u=>u.vendor===t.shop&&!META.unlocks[u.key]&&(u.req||0)<=clearedRegions()&&META.acorns>=u.cost);
  if (t.menu === 'unlocks') return UNLOCKS.some(u => !u.vendor && !META.unlocks[u.key] && (u.req || 0) <= clearedRegions() && META.acorns >= u.cost);
  return false;
}
function drawMenu(m, dt) { renderKeeperMenu(m, dt); }
/* MENU_UI */
/* MAP_UI */

// ------------------------------------------------------------ main loop
let last = 0;
function loop(ts) {
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
  ctx.imageSmoothingEnabled = false;
  if (screen === 'title') renderTitle(dt);
  else if (screen === 'files') renderFiles(dt);
  else { if (G.fast && !G.bossIntro) { for (let i = 0; i < 4 && G && screen === 'run'; i++) { update(dt); if (G.bossIntro) break; } } else update(dt); if (G && screen === 'run') render(); }
  present();
  requestAnimationFrame(loop);
}
// Fullscreen fit: the visible canvas fills the viewport (letterboxed only for aspect), CSS-scaled from an integer
// upscale of the 480x270 backbuffer. Integer fit -> pixelated; fractional fit -> smooth-scale the integer upscale
// ("sharp bilinear"), which keeps pixels crisp without the shimmer of pixelated fractional scaling.
let scaleK = 1;
function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H) || 1;
  const k = Math.min(8, Math.max(2, 2 * Math.ceil((s * (devicePixelRatio || 1) - 0.02) / 2))); // integer upscale for both world and 2x menu layer
  if (k !== scaleK || canvas.width !== W * k) { scaleK = k; canvas.width = W * k; canvas.height = H * k; }
  const integer = Math.abs(s - Math.round(s)) < 0.02;
  canvas.style.imageRendering = integer ? 'pixelated' : 'auto';
  canvas.style.width = Math.floor(W * s) + 'px'; canvas.style.height = Math.floor(H * s) + 'px';
  present();
}
function present() {
  cctx.imageSmoothingEnabled = false; cctx.drawImage(back, 0, 0, W * scaleK, H * scaleK);
  if (menuReady && (screen === 'files' || HUB.menu || G?.state === 'levelup' || G?.state === 'map')) cctx.drawImage(menuCanvas, 0, 0, W * scaleK, H * scaleK);
}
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
function dbgRender() { if (screen === 'run' && G) render(); else if (screen === 'files') renderFiles(0.016); else renderTitle(0.016); present(); }
function dbgMenu(kind, shop) {
  if (!G) returnToWard();
  if(kind==='levelup'){HUB.menu=null;openChest(false);dbgRender();return;}
  const t = G.map.keepers.find(t => t.menu === kind && (!shop || t.shop === shop));
  if (t) openKeeper(t); else HUB.menu = { kind, t: { who: kind.toUpperCase(), title: kind.toUpperCase(), line: '', menu: kind }, sel: 0, msg: null };
  dbgRender();
}
if (DBG) window.__MS = {
  questDialogueState, keeperQuestMarker, keeperInteractionPrompt,
  updateEnvironment, animalCanMove,
  codexOpen, formulaKnown, evoReady, rollChoices, parseMeta, worldObjective, spawnPoints, buildWorld, travelGate, openGate, fastTravel, canFastTravel, waypointPosition, worldAtlas, tick, render: dbgRender, menu: dbgMenu, menuItems, menuItemState, get G() { return G; }, META, REGION_DEFS, HEROES, WEAPONS, ETYPES, EVOS, PROPS,
  start: k => { if (!FILE) useFile(lastFile() || 1); startRun(k || 'ward'); }, ward: () => { if (!FILE) useFile(lastFile() || 1); returnToWard(); }, save: saveMeta,
  reset: () => { store.del(fileKey(FILE || lastFile() || 1)); location.reload(); },
  title: () => toTitle(), files: () => { openFiles(); dbgRender(); }, useFile, deleteFile, fileSummary, fileUsed, get file() { return FILE; }, FILES,
  spawnSpot, relocate, compAt, clearWalk, offScreen, spawnEnemy, spawnBoss, damageEnemy, hurtPlayer, markSolidDirty,
  choose: c => { if (G && G.state === 'choice' && c === 'home') goHome(); },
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
