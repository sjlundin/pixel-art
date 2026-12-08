// tests/golden/lib.cjs - what the goldens are made of. Used by record.cjs (writes them) and by
// tests/runtime/golden_*.cjs (compares the tree against them).
//
// The goldens pin down what the game does today so the refactor (docs/proposals/REFACTOR_PLAN.md) can
// prove it changed nothing:
//   sim.json       seeded autopilot runs in every region and arena kind, a snapshot every 120 ticks
//   art.json       a hash of every exported frame's pixels and of every manifest entry
//   regions/*.json copies of the composed regions
//
// Nothing here knows how the game is bundled: a scenario only uses the debug API object (`ms`) that
// tests/harness.cjs returns, so a new harness can replay the same scenarios against the same files.
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const root = path.resolve(__dirname, '..', '..');
const DIR = __dirname;
const SEED = 'golden', EVERY = 120;

const sha = v => crypto.createHash('sha256').update(v).digest('hex');
const r4 = n => (typeof n === 'number' ? Math.round(n * 1e4) / 1e4 : n);
// Plain data with sorted keys: no functions, no typed arrays, no cycles, numbers rounded to 4 places.
function canon(v, depth = 6, seen = new Set()) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? r4(v) : String(v);
  if (typeof v === 'string' || typeof v === 'boolean') return v;
  if (typeof v !== 'object' || ArrayBuffer.isView(v) || depth === 0 || seen.has(v)) return undefined;
  seen.add(v);
  const out = Array.isArray(v) ? v.map(x => canon(x, depth - 1, seen) ?? null)
    : Object.fromEntries(Object.keys(v).sort().map(k => [k, canon(v[k], depth - 1, seen)]).filter(e => e[1] !== undefined));
  seen.delete(v);
  return out;
}
const digest = v => sha(JSON.stringify(canon(v))).slice(0, 12);

// ------------------------------------------------------------ simulation scenarios
const hero = (ms, hp) => { const p = ms.G.player; p.hp = p.maxHp = hp; };
const bot = ms => { ms.G.bot = { goAt: 1e9 }; };   // the debug autopilot, never heading for the boss stone by itself
// The autopilot alone keeps its distance so well that nothing ever dies. Every other stretch the hero stands and
// fights instead, so hits, kills, drops and pickups are all in the trace.
const stance = (ms, t) => { ms.G.bot = (t / EVERY) % 2 ? null : { goAt: 1e9 }; };
// A build set by hand after the arena has taken its kit: between them the scenarios fire every weapon, three evolved.
const arm = (ms, weapons) => { ms.G.weapons = weapons; ms.G.cds = {}; };
function talk(ms, role) {
  const k = ms.G.map.keepers.find(k => k.role === role);
  if (!k) throw new Error('no keeper with role ' + role);
  ms.warp((k.x - 8) / 16, (k.y - 8) / 16); ms.G.enemies = ms.G.enemies.filter(e => e.pack); ms.tick(1);
  if (ms.HUB.near?.role !== role) throw new Error('not standing at ' + role);
  ms.press('Enter'); ms.press('Enter');
}
function walk(ms, key, until, max = 600) {
  const send = type => ms.events[type]({ key, preventDefault() {} });
  send('keydown'); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } send('keyup');
  if (!until()) throw new Error('walk ' + key + ' never arrived');
}
// name -> { ticks, setup(ms) }. setup leaves the game in state 'play' with the autopilot on; `expect` is
// checked right after it, so a scenario that silently stopped reaching its arena fails loudly. The two field
// scenarios play the kit as it is.
const SCENARIOS = {
  'meadow-field': { ticks: 1800, setup(ms) {
    const d = ms.FIELD_PACKS.meadow.find(d => d.id === 'green_w'); ms.warp(d.x + 5, d.y); hero(ms, 120); bot(ms);
  }, expect: ms => ms.G.regionKey === 'meadow' && ms.G.begun && !ms.G.arena },
  'meadow-ring': { ticks: 3600, setup(ms) {
    Object.assign(ms.META.story, { morrel: true, bossLead: true, rescue: true });
    ms.toStone(); ms.tick(2); hero(ms, 60); bot(ms); arm(ms, { slash: 3, fireball: 4, ice_shard: 3, boomerang: 3 });
  }, expect: ms => ms.G.arena?.kind === 'ring' },
  // the two ways to lose: a fall in an arena costs the attempt, a fall in the field ends the expedition
  'meadow-ring-fall': { ticks: 1200, setup(ms) {
    Object.assign(ms.META.story, { morrel: true, bossLead: true, rescue: true });
    ms.toStone(); ms.tick(2); hero(ms, 2); bot(ms);
  }, expect: ms => ms.G.arena?.kind === 'ring' },
  'meadow-field-death': { ticks: 1200, setup(ms) {
    const d = ms.FIELD_PACKS.meadow.find(d => d.id === 'road_w'); ms.warp(d.x + 2, d.y); hero(ms, 2);
  }, expect: ms => ms.G.regionKey === 'meadow' && ms.G.begun && !ms.G.arena, stand: true },
  'meadow-ritual': { ticks: 2400, setup(ms) {
    ms.META.gatewayLegacy = false; Object.assign(ms.META.story, { morrel: true, violet: true, gatewayLead: true });
    ms.META.hero = 'violet'; ms.ward(); ms.warp(88, 60); ms.tick(1);
    talk(ms, 'grandWizard'); hero(ms, 60); bot(ms); arm(ms, { bomb: 6, orb: 6, star: 3 });
  }, expect: ms => ms.G.arena?.kind === 'ritual' && ms.gatewayActive() },
  'woods-field': { ticks: 1800, setup(ms) {
    ms.META.story.violet = true; ms.META.story.woodsLead = true; ms.start('woodsTrail');
    const d = ms.FIELD_PACKS.woods.find(d => d.id === 'east_road'); ms.warp(d.x + 5, d.y); hero(ms, 120); bot(ms); ms.META.story.emberLantern = true;
  }, expect: ms => ms.G.regionKey === 'woods' && !ms.G.arena },
  'woods-camp': { ticks: 1800, setup(ms) {
    ms.META.camps.lanternrest = 1; ms.start('lanternrest'); ms.G.map.campState = 'idle';
    talk(ms, 'lanternrest'); ms.tick(2); hero(ms, 60); bot(ms); arm(ms, { whip: 3, axe: 3 });
  }, expect: ms => ms.G.map.campState === 'fighting' && ms.G.arena?.kind === 'camp' },
  'woods-lodge': { ticks: 1800, setup(ms) {
    ms.META.camps.lanternrest = 1; ms.start('lanternrest'); ms.G.map.campState = 'restored';
    talk(ms, 'rangerLodge'); ms.tick(2); hero(ms, 60); bot(ms); arm(ms, { hammer: 3, lightning: 3 });
  }, expect: ms => ms.G.map.lodgeState === 'fighting' && ms.G.arena?.kind === 'lodge' },
  'woods-ring': { ticks: 3600, setup(ms) {
    ms.META.camps.lanternrest = 1; ms.start('lanternrest'); ms.G.map.campState = 'restored';
    ms.toStone(); ms.tick(2); hero(ms, 60); bot(ms); arm(ms, { whip: 5, hammer: 4, lightning: 4, axe: 4 });
  }, expect: ms => ms.G.regionKey === 'woods' && ms.G.arena?.kind === 'ring' },
  'crypt-hall': { ticks: 3600, setup(ms) {
    const g = ms.G, p = g.player; g.reg.meadow.state = 'cleared';
    const gate = g.map.gates.find(q => q.to === 'crypt');
    ms.warp(gate.tx, gate.ty + 3); ms.tick(2); walk(ms, 'ArrowUp', () => ms.G.regionKey === 'crypt');
    hero(ms, 60); p.x = 45 * 16; walk(ms, 'ArrowUp', () => ms.G.roomShift, 400);
    for (let i = 0; i < 600 && ms.G.roomShift; i++) ms.tick(1);
    bot(ms); arm(ms, { slash: 6, fireball: 6, holy_book: 4 }); ms.META.story.emberLantern = true;
  }, expect: ms => ms.G.regionKey === 'crypt' && ms.G.arena?.kind === 'crypt' && ms.G.map.room?.id === 'hall' },
};

function snapshot(ms, tick) {
  const g = ms.G, p = g.player, M = g.map, m = ms.META;
  return {
    tick, rng: ms.rngCalls, time: r4(g.time), state: g.state, region: g.regionKey,
    arena: g.arena ? g.arena.kind + ':' + (g.arena.phase || '') : null,
    hero: [r4(p.x), r4(p.y), r4(p.hp), p.maxHp], level: g.level, xp: r4(g.xp), kills: g.kills, acorns: g.acorns,
    counts: [g.enemies.length, g.projectiles.length, g.pickups.length, (g.hazards || []).length, (g.embers || []).length],
    enemies: digest(g.enemies.map(e => [e.type, e.x, e.y, e.hp])),
    shots: digest([g.projectiles.map(q => [q.type, q.x, q.y, q.dmg]), (g.embers || []).map(q => [q.x, q.y])]),
    pickups: digest(g.pickups.map(q => [q.kind, q.x, q.y])),
    build: digest({ weapons: g.weapons, passives: g.passives, mods: g.mods }),
    world: digest({ reg: g.reg, solid: sha(Buffer.from(M.solid)), room: M.room?.id, floor: M.floor,
      doors: (M.doors || []).map(d => [d.id, d.state, !!d.shut]), camp: M.campState, lodge: M.lodgeState, ritual: M.ritual?.state }),
    meta: digest({ story: m.story, unlocks: m.unlocks, camps: m.camps, waypoints: m.waypoints, acorns: m.acorns, deaths: m.deaths }),
  };
}

// Play one scenario and return its trace. `load` is tests/harness.cjs (or whatever replaces it).
async function runScenario(name, load) {
  const sc = SCENARIOS[name], ms = await load({ seed: SEED });
  sc.setup(ms);
  if (ms.G.state !== 'play' || !sc.expect(ms)) throw new Error(name + ': setup did not reach its scenario (state ' + ms.G.state + ')');
  const checkpoints = [snapshot(ms, 0)];
  for (let t = EVERY; t <= sc.ticks; t += EVERY) {
    if (ms.G.state === 'play' && !sc.stand) {   // every two seconds: change stance, roll, throw an ember at the nearest beast if the lantern is carried
      stance(ms, t); ms.tryRoll();
      const p = ms.G.player, e = ms.META.story.emberLantern && ms.G.enemies.reduce((b, q) => (!b || Math.hypot(q.x - p.x, q.y - p.y) < Math.hypot(b.x - p.x, b.y - p.y) ? q : b), null);
      if (e) { const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; p.face = { x: (e.x - p.x) / d, y: (e.y - p.y) / d }; ms.throwEmber(); }
    }
    ms.tick(EVERY);
    // the screens that hold the simulation are answered the same way every time
    if (ms.G.state === 'choice') ms.press('Escape'); else if (ms.G.state === 'itemget' && ms.G.itemGet.t > 1) ms.press('Enter');
    checkpoints.push(snapshot(ms, t));
  }
  const g = ms.G;
  return { ticks: sc.ticks, checkpoints, final: canon({ weapons: g.weapons, passives: g.passives, reg: g.reg, arenaFalls: g.arenaFalls || 0 }) };
}
function compareTrace(name, want, got) {
  const out = [];
  if (want.checkpoints.length !== got.checkpoints.length) out.push(`${name}: ${got.checkpoints.length} checkpoints, golden has ${want.checkpoints.length}`);
  for (let i = 0; i < Math.min(want.checkpoints.length, got.checkpoints.length) && !out.length; i++) {
    const a = want.checkpoints[i], b = got.checkpoints[i];
    const keys = Object.keys(a).filter(k => JSON.stringify(a[k]) !== JSON.stringify(b[k]));
    if (keys.length) out.push(`${name}: first difference at tick ${a.tick}: ` + keys.map(k => `${k} ${JSON.stringify(b[k])} (golden ${JSON.stringify(a[k])})`).join(', '));
  }
  if (!out.length && JSON.stringify(want.final) !== JSON.stringify(got.final)) out.push(`${name}: final state differs: ${JSON.stringify(got.final)} (golden ${JSON.stringify(want.final)})`);
  return out;
}

// ------------------------------------------------------------ art: exported frames as pixels
// A small PNG reader (8-bit RGBA / RGB / grey and 1-8 bit palettes, not interlaced): the goldens compare pixels,
// so a sheet that is packed, compressed or laid out differently still matches as long as every frame looks the same.
function readPng(file) {
  const b = fs.readFileSync(file);
  if (b.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG: ' + file);
  let w = 0, h = 0, depth = 0, type = 0, plte = null, trns = null; const idat = [];
  for (let o = 8; o < b.length;) {
    const len = b.readUInt32BE(o), kind = b.toString('latin1', o + 4, o + 8), data = b.subarray(o + 8, o + 8 + len);
    if (kind === 'IHDR') { w = data.readUInt32BE(0); h = data.readUInt32BE(4); depth = data[8]; type = data[9]; if (data[12]) throw new Error('interlaced PNG: ' + file); }
    else if (kind === 'PLTE') plte = data; else if (kind === 'tRNS') trns = data; else if (kind === 'IDAT') idat.push(data);
    o += 12 + len;
  }
  const channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[type];
  if (!channels || (type !== 3 && depth !== 8)) throw new Error(`unsupported PNG (type ${type}, depth ${depth}): ${file}`);
  const bpp = Math.max(1, channels * depth / 8), stride = Math.ceil(w * channels * depth / 8);
  const raw = zlib.inflateSync(Buffer.concat(idat)), px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, dst = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[dst + x - bpp] : 0, up = y ? px[dst + x - stride] : 0, c = x >= bpp && y ? px[dst + x - stride - bpp] : 0;
      let pred = 0;
      if (f === 1) pred = a; else if (f === 2) pred = up; else if (f === 3) pred = (a + up) >> 1;
      else if (f === 4) { const p = a + up - c, pa = Math.abs(p - a), pb = Math.abs(p - up), pc = Math.abs(p - c); pred = pa <= pb && pa <= pc ? a : pb <= pc ? up : c; }
      px[dst + x] = (raw[src + x] + pred) & 255;
    }
  }
  const rgba = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const o = (y * w + x) * 4, i = y * stride;
    let r, g, bl, al = 255;
    if (type === 3) {
      const idx = depth === 8 ? px[i + x] : (px[i + ((x * depth) >> 3)] >> (8 - depth - ((x * depth) & 7))) & ((1 << depth) - 1);
      r = plte[idx * 3]; g = plte[idx * 3 + 1]; bl = plte[idx * 3 + 2]; al = trns && idx < trns.length ? trns[idx] : 255;
    } else if (type === 6) { r = px[i + x * 4]; g = px[i + x * 4 + 1]; bl = px[i + x * 4 + 2]; al = px[i + x * 4 + 3]; }
    else if (type === 2) { r = px[i + x * 3]; g = px[i + x * 3 + 1]; bl = px[i + x * 3 + 2]; }
    else if (type === 4) { r = g = bl = px[i + x * 2]; al = px[i + x * 2 + 1]; }
    else r = g = bl = px[i + x];
    if (al === 0) r = g = bl = 0;   // what colour an invisible pixel has is not part of the picture
    rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = bl; rgba[o + 3] = al;
  }
  return { w, h, rgba };
}
// name -> { w, h, frames: [hash per frame], meta: hash of the manifest entry }
function artFrames() {
  const dir = path.join(root, 'export'), manifest = JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8'));
  const out = {};
  for (const m of manifest) {
    // the game's own rule (src/game/assets.js): frame i is the i-th m.w x m.h cell of a horizontal strip. The
    // Aseprite <name>.json beside a sheet is not read by the game and is stale for sheets built without Aseprite.
    const png = readPng(path.join(dir, m.name + '.png'));
    if (png.w !== m.w * m.frames || png.h !== m.h) throw new Error(`${m.name}: sheet is ${png.w}x${png.h}, the manifest says ${m.frames} frames of ${m.w}x${m.h}`);
    const rects = Array.from({ length: m.frames }, (_, i) => ({ x: i * m.w, y: 0, w: m.w, h: m.h }));
    const frames = rects.map(q => {
      const hash = crypto.createHash('sha256');
      for (let y = 0; y < q.h; y++) hash.update(png.rgba.subarray(((q.y + y) * png.w + q.x) * 4, ((q.y + y) * png.w + q.x + q.w) * 4));
      return hash.digest('hex').slice(0, 10);
    });
    out[m.name] = { w: rects[0].w, h: rects[0].h, frames, meta: digest(m) };
  }
  return out;
}
function compareArt(want, got) {
  const out = [];
  for (const name of new Set([...Object.keys(want), ...Object.keys(got)])) {
    const a = want[name], b = got[name];
    if (!a) out.push(`${name}: not in the golden (a new sprite: record again)`);
    else if (!b) out.push(`${name}: in the golden, missing from export/`);
    else if (a.w !== b.w || a.h !== b.h || a.frames.length !== b.frames.length) out.push(`${name}: ${b.frames.length} frames of ${b.w}x${b.h}, golden ${a.frames.length} of ${a.w}x${a.h}`);
    else {
      const bad = a.frames.map((f, i) => (f === b.frames[i] ? -1 : i)).filter(i => i >= 0);
      if (bad.length) out.push(`${name}: pixels differ in frame ${bad.join(', ')}`);
      else if (a.meta !== b.meta) out.push(`${name}: manifest entry differs (size, kind, animations or timing)`);
    }
  }
  return out;
}

// ------------------------------------------------------------ regions
const regionDir = path.join(root, 'demo', 'regions'), goldenRegionDir = path.join(DIR, 'regions');
const readText = f => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n');
const regionKeys = dir => (fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => f.slice(0, -5)).sort() : []);
function compareRegions() {
  const out = [];
  for (const k of new Set([...regionKeys(regionDir), ...regionKeys(goldenRegionDir)])) {
    const a = path.join(goldenRegionDir, k + '.json'), b = path.join(regionDir, k + '.json');
    if (!fs.existsSync(a)) out.push(`${k}: not in the golden (a new region: record again)`);
    else if (!fs.existsSync(b)) out.push(`${k}: in the golden, missing from demo/regions/`);
    else {
      const x = readText(a).split('\n'), y = readText(b).split('\n'), i = x.findIndex((l, n) => l !== y[n]);
      if (i >= 0 || x.length !== y.length) out.push(`${k}: differs from the golden at line ${(i < 0 ? Math.min(x.length, y.length) : i) + 1}`);
    }
  }
  return out;
}

// one entry per line, so two sessions recording different sprites or scenarios merge without conflict
const lines = obj => '{\n' + Object.keys(obj).sort().map(k => JSON.stringify(k) + ': ' + JSON.stringify(obj[k])).join(',\n') + '\n}\n';
const readJson = name => JSON.parse(fs.readFileSync(path.join(DIR, name), 'utf8'));

module.exports = { root, DIR, SEED, SCENARIOS, runScenario, compareTrace, artFrames, compareArt, regionDir, goldenRegionDir, regionKeys, readText, compareRegions, lines, readJson };
