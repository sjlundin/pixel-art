// ------------------------------------------------------------ the Sunken Crypt: rooms, doors, trials, keys, chests
// Two floors of hand-built rooms (tools/regions/crypt.py, docs/features/CRYPT_DEPTHS.md) in one tile grid. It borrows A Link
// to the Past's grammar and gives each beat a survivors fight: the camera holds one room (crypt_floors.js scrolls inside
// the big ones) and slides to the next through a doorway; a trial room drops its shutters, a crowd is summoned through
// sigils (each shows where a beast will stand before it does), and when the summoning ends and the last beast falls the
// shutters rise and the reward appears. Hand-placed packs wake with a room; bosses seal theirs. Keys, chests, solved
// puzzles and secrets are this expedition; the lantern and the Warden's Oath (or the classic Heart Container) are
// permanent. Each room's one mechanic lives in its own fragment (crypt_blocks.js, crypt_fire.js, ...) and registers in
// CRYPT_MECH: { id, setup(M), update(dt), drawFloor(camx, camy), sortables(), light(pool), hit(x, y, r, by), enter(room),
// leave(room), solve(group) }, all optional. A sortable is { sy, crypt: { draw() } }. cryptHit is called every frame a
// sword sweep, whip, roll or ember is live, so a mechanic debounces its own hits. `by` is sword|whip|roll|fire|weapon.
const CRYPT = {
  shift: 0.5,          // seconds the camera takes to slide between rooms
  fade: 0.35,          // each half of the fade between floors
  sigil: 0.8,          // tell: a sigil burns this long before its beast stands up
  cap: 70,
  lightR: 96,          // how close the hero's own light must come to wake a pack that sleeps in the dark
  floorNames: { 1: 'B1 - THE UPPER CRYPT', 2: 'B2 - THE DROWNED VAULTS' },
  waves: {   // pool, burst size [min, max], seconds between bursts at the start (it tightens by a third)
    hall: { pool: ['skeleton', 'skeleton', 'bat', 'shroomp'], burst: [2, 4], every: 2.3 },
  },
};
const CRYPT_MECH = [];
const cryptMech = (hook, ...a) => { for (const m of CRYPT_MECH) m[hook]?.(...a); };
const cryptOn = () => !!G?.map?.rooms;
const isCryptWall = ch => ch === 'B' || ch === 'C';
const CRYPT_FOOT = { stairs: [2, 2], stairs_down: [2, 2], stairs_up: [2, 2], altar: [2, 2], spring: [2, 2], bigchest: [2, 2] };   // everything else is 1x1
const CRYPT_SOLID = new Set(['pot', 'chest', 'bigchest', 'statue', 'brazier', 'orb', 'lever', 'tablet', 'rack', 'pew', 'shelf', 'bell', 'sarcophagus', 'altar', 'peg', 'crystal']);
function setupCrypt(M) {
  const o = M.objects, rows = window.__REGIONS[M.key].terrain.map(r => r.split(''));
  M.cells = rows; M.get = (x, y) => rows[y]?.[x] ?? 'F';   // the grid is live: a cracked wall breaks, the cistern drains
  Object.assign(M, { floor: 1, groups: {}, hasMap: false, hasCompass: false, secretsFound: 0, drained: false, stairCd: 0, sigils: [], keys: 0, bigKey: false, room: null, warp: null });
  M.rooms = Object.entries(o.rooms).map(([id, [x, y, w, h]]) => {
    const tr = o.trials?.[id];
    return { id, name: o.names?.[id] || id.toUpperCase(), floor: o.floors?.[id] || 1, tx: x, ty: y, tw: w, th: h, x: x * TS, y: y * TS, w: w * TS, h: h * TS, seen: false, secret: false, found: false,
      trial: tr ? Object.assign({ state: 'idle', t: 0, left: 0, spawnT: 0 }, tr) : null };
  });
  M.doors = o.doors.list.map(d => Object.assign({}, d, { shut: false, bump: 0, found: false }));
  for (const r of M.rooms) { const ds = M.doors.filter(d => d.rooms.includes(r.id)); r.secret = ds.length > 0 && ds.every(d => d.state === 'secret'); }
  M.furniture = o.furniture.list.map((f, i) => Object.assign({ id: i, broken: false, open: false, hidden: false }, f, f.kind === 'peg' ? { up: f.colour === 'red' } : null));
  M.spawns = (o.spawns?.list || []).map(s => Object.assign({ spawned: false, e: null }, s));
  for (let y = 0; y < M.th; y++) for (let x = 0; x < M.tw; x++) if (rows[y][x] === '~' || rows[y][x] === 'C') M.solid[y * M.tw + x] = 1;   // the shared terrain table knows only walls
  for (const f of M.furniture) cryptSyncSolid(f, M);
  for (const d of M.doors) doorSolid(M, d);
  const st = M.furniture.find(f => f.kind === 'stairs');
  M.gates.push({ tx: st.x, ty: st.y + 1, x: (st.x + 1) * TS, y: (st.y + 1) * TS + 4, to: 'meadow', label: 'THE STAIR UP', open: true, d: {}, arrive: { dx: 0, dy: -36 } });
  M.cuts = new Map();
  for (const f of M.furniture) if (f.kind === 'pot') M.cuts.set(f.y * M.tw + f.x, [{ pot: f }]);
  for (const m of CRYPT_MECH) m.setup?.(M);
}
const cryptFoot = f => { const [w, h] = CRYPT_FOOT[f.kind] || [1, 1], out = []; for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) out.push([f.x + dx, f.y + dy]); return out; };
// the tiles a piece of furniture blocks right now
function furnitureSolid(f) {
  if (f.hidden || f.broken) return [];
  if (f.kind === 'bigchest') return [[f.x, f.y + 1], [f.x + 1, f.y + 1]];
  if (f.kind === 'altar') return f.open ? [] : cryptFoot(f);
  if (f.kind === 'peg') return f.up ? [[f.x, f.y]] : [];
  return CRYPT_SOLID.has(f.kind) ? [[f.x, f.y]] : [];
}
function cryptSyncSolid(f, M = G.map) {
  if (!CRYPT_SOLID.has(f.kind)) return;
  const on = furnitureSolid(f);
  for (const [x, y] of cryptFoot(f)) if (!isCryptWall(M.get(x, y))) M.solid[y * M.tw + x] = on.some(t => t[0] === x && t[1] === y) ? 1 : 0;
  if (M === G.map) markSolidDirty();
}
// change one tile of the live grid: its look, its neighbours' look (faces and shadows read the tile beside them) and its solidity
function cryptSetTile(M, x, y, ch) {
  M.cells[y][x] = ch; M.runes = null;
  M.solid[y * M.tw + x] = isCryptWall(ch) || ch === '~' ? 1 : 0;
  for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) if (xx >= 0 && yy >= 0 && xx < M.tw && yy < M.th) { const [s, f] = cryptGround(M.get(xx, yy), M.get, xx, yy); M.gs[yy * M.tw + xx] = s; M.gf[yy * M.tw + xx] = f; }
  if (M === G.map) markSolidDirty();
}
function doorTiles(d) { const out = []; for (let dy = 0; dy < (d.dir === 'v' ? 3 : 2); dy++) for (let dx = 0; dx < 2; dx++) out.push([d.x + dx, d.y + dy]); return out; }
const doorBlocked = d => d.shut || d.state === 'locked' || d.state === 'bigkey' || d.state === 'secret';
function doorSolid(M, d) { for (const [x, y] of doorTiles(d)) M.solid[y * M.tw + x] = doorBlocked(d) ? 1 : 0; if (M === G.map) markSolidDirty(); }
const doorCenter = d => d.dir === 'v' ? { x: (d.x + 1) * TS, y: (d.y + 1.5) * TS } : { x: (d.x + 1) * TS, y: (d.y + 1) * TS };
function cryptRoomAt(x, y) { for (const r of G.map.rooms) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r; return null; }
const cryptRoomById = id => G.map.rooms.find(r => r.id === id);
// the one place the current room changes: the floor (the corner map, the checkpoint, the objective) always follows it
function cryptSetRoom(r) { const M = G.map; M.room = r; if (r) M.floor = r.floor; return r; }
// the slide between rooms: the world holds still, the hero walks through the doorway, the camera follows
function updateCryptShift(dt) {
  if (G.floorFade) return updateCryptFade(dt);
  if (G.pitFall) return updatePitFall(dt);   // crypt_pits.js
  const s = G.roomShift; if (!s) return false;
  s.t += dt;
  const p = G.player, k = Math.min(dt, Math.max(0, CRYPT.shift - (s.t - dt))) / CRYPT.shift;
  p.x += s.dx * 34 * k; p.y += s.dy * 34 * k;
  p.at += dt * 1000; p.anim = 'walk';
  if (s.t >= CRYPT.shift) { G.roomShift = null; cryptSetRoom(s.room); p.anim = 'idle'; enterCryptRoom(s.room); }
  return true;
}
function cryptStartShift(here) {
  const M = G.map, p = G.player, from = M.room, d = M.doors.find(q => q.rooms.includes(from.id) && q.rooms.includes(here.id));
  let dx = 0, dy = 0;
  if (d) { const fwd = d.rooms[0] === from.id ? 1 : -1; if (d.dir === 'v') dy = fwd; else dx = fwd; }
  else { dx = Math.sign(Math.round((here.x - from.x) / TS)); dy = Math.sign(Math.round((here.y - from.y) / TS)); }
  G.roomShift = { t: 0, from: cryptCamera(), to: roomCam(here, { x: p.x + dx * 34, y: p.y + dy * 34 }), room: here, dx, dy };
  cryptLeaveRoom(from);
  G.enemies = G.enemies.filter(e => e.boss); G.projectiles = []; M.sigils = []; p.roll = null;
}
function enterCrypt() {
  const M = G.map; if (cryptSetRoom(cryptRoomAt(G.player.x, G.player.y))) M.room.seen = true;
  G.enemies = []; G.projectiles = []; M.sigils = [];
  arenaBegin('crypt');   // the slice: the crypt is an arena with its own build (field.js)
}
function enterCryptRoom(r) {
  const M = G.map; r.seen = true; M.floor = r.floor;
  cryptMech('enter', r);
  cryptWake(r, 'enter');
  const t = r.trial;
  if (!t || t.state !== 'idle') return;
  if (t.boss) {
    sealRoom(r, true);
    t.state = 'boss';
    const sp = M.spawns.find(s => s.room === r.id && s.wake === 'trial');
    spawnBoss(cryptBossType(t.boss), sp ? sp.x * TS + 8 : r.x + r.w / 2, sp ? sp.y * TS + 8 : r.y + r.h / 2 - 8, false);
    return;
  }
  sealRoom(r, true); t.state = 'sealing'; t.t = 1.1;
  banner('THE DOORS SLAM SHUT! SURVIVE ' + fmtTime(t.survive), '#e43b44');
}
// the pit's mini-boss is the Gravekeeper (crypt_gravekeeper.js); a build without his sheet lets the Bone Knight stand in
const cryptBossType = type => ETYPES[type] && sheets[type] ? type : 'bone_knight';
function cryptLeaveRoom(r) {
  for (const s of G.map.spawns) if (s.room === r.id && s.spawned && s.e && !s.e.dead) { s.spawned = false; s.e = null; }   // a pack you left behind is waiting when you come back; a beaten one stays beaten
  cryptMech('leave', r);
}
// hand-placed packs: 'enter' wakes with the room, 'light' when the hero's light (or a lit brazier) reaches it
function cryptWake(r, wake) {
  const M = G.map;
  for (const s of M.spawns) {
    if (s.room !== r.id || s.wake !== wake || s.spawned) continue;
    const x = s.x * TS + 8, y = s.y * TS + 8;
    if (wake === 'light' && Math.hypot(G.player.x - x, G.player.y - y) > CRYPT.lightR && !CRYPT_MECH.some(m => m.lit?.(x, y))) continue;
    s.spawned = true; const e = spawnEnemy(s.type, x, y); e.x = x; e.y = y; e.crypt = true; s.e = e; addFx('poof', 'poof', x, y);
    if (wake === 'light') { addText('!', x, y - 14, '#c0cbdc'); beep(520, 0.18, 'triangle', 0.03, -260); }   // heard and seen before it moves
  }
}
function sealRoom(r, shut) {
  const M = G.map;
  for (const d of M.doors) if (d.rooms.includes(r.id)) { d.shut = shut; doorSolid(M, d); }
  if (shut) { G.shake = Math.max(G.shake, 0.3); SFX.slam(); }
}
// called from updateSpawns: the crypt has no roaming spawns or region clock, only its rooms
function updateCrypt(dt) {
  const M = G.map, p = G.player;
  if (!G.begun) return;
  const here = cryptRoomAt(p.x, p.y + 4);
  if (here && M.room && here !== M.room && !G.roomShift) { cryptStartShift(here); return; }
  if (!M.room) cryptSetRoom(here);
  G.nearGate = M.gates.find(g => Math.abs(p.x - g.x) < 40 && Math.abs(p.y - g.y) < 34) || null;
  M.stairCd = Math.max(0, M.stairCd - dt);
  updateTrial(dt);
  // sigils: the tell, then the beast
  for (const s of M.sigils) { s.t += dt; if (s.t >= CRYPT.sigil && !s.done) { s.done = true; const e = spawnEnemy(s.type, s.x, s.y); e.x = s.x; e.y = s.y; e.crypt = true; addFx('poof', 'poof', s.x, s.y); } }
  M.sigils = M.sigils.filter(s => s.t < CRYPT.sigil + 0.25);
  if (M.room) cryptWake(M.room, 'light');
  // locked doors open to a key walked into them
  for (const d of M.doors) {
    if (d.shut || d.state === 'open' || d.state === 'secret') continue;
    const c = doorCenter(d); if (Math.hypot(p.x - c.x, p.y + 4 - c.y) > 30) continue;
    d.bump -= dt;
    if (d.state === 'locked' && M.keys > 0) { M.keys--; openDoor(d, 'THE LOCK GIVES WAY'); }
    else if (d.state === 'bigkey' && M.bigKey) openDoor(d, 'THE BIG KEY TURNS. THE WARDEN STIRS BEYOND.');
    else if (d.bump <= 0) { d.bump = 3; banner(d.state === 'bigkey' ? 'A GREAT LOCK. IT WANTS THE BIG KEY.' : 'LOCKED. A SMALL KEY WILL OPEN IT.', '#fee761'); SFX.locked(); }
  }
  // chests: walk into them
  for (const f of M.furniture) {
    if (f.hidden || f.open || (f.kind !== 'bigchest' && f.kind !== 'chest')) continue;
    const big = f.kind === 'bigchest', cx = (f.x + (big ? 1 : 0.5)) * TS, cy = (f.y + (big ? 1.5 : 0.5)) * TS;
    if (Math.hypot(p.x - cx, p.y + 4 - cy) > (big ? 26 : 22)) continue;
    cryptOpenChest(f, cx, cy); return;
  }
  cryptStairs();
  cryptMech('update', dt);
  // the light after the Warden
  if (M.warp && Math.hypot(p.x - M.warp.x, p.y - M.warp.y) < 14 && !G.itemGet) { const g = M.gates.find(q => q.to === 'meadow'); SFX.warp(); travelGate(Object.assign({}, g, { x: M.warp.x, y: M.warp.y })); }
}
function openDoor(d, msg) { d.state = 'open'; doorSolid(G.map, d); SFX.unlock(); banner(msg, '#2ce8f5'); const c = doorCenter(d); for (let i = 0; i < 8; i++) addBit(c.x + rnd(-8, 8), c.y + rnd(-6, 6), rnd(-40, 40), rnd(-70, -20), '#fee761', 0.6, 1); }
// every chest names what it holds: the dungeon items, the keys, acorns (the lantern's chest pays acorns once you own the lantern)
function cryptOpenChest(f, cx, cy) {
  const M = G.map, p = G.player, c = f.contents;
  f.open = true; SFX.chest(); addFx('levelup', 'burst', cx, cy - 8);
  if (c === 'bigkey') { M.bigKey = true; itemGet({ sheet: 'key', anim: 'idle', scale: 1.6, gold: true, title: 'YOU FOUND THE BIG KEY!', lines: ['ITS GREAT LOCK SEALS THE WARDEN\'S HALL,', 'WEST OF THE GRAVEKEEPER\'S PIT.'], life: 'THIS EXPEDITION' }); }
  else if (c === 'key') { M.keys++; itemGet({ sheet: 'key', anim: 'idle', scale: 1.2, title: 'A SMALL KEY!', lines: ['IT OPENS ANY ONE LOCKED DOOR.'], life: 'THIS EXPEDITION' }); }
  else if (c === 'map') cryptGiveMap();   // crypt_secrets.js
  else if (c === 'compass') cryptGiveCompass();
  else if (c === 'lantern' && SLICE && !META.story.emberLantern) giveLantern();   // the slice's dungeon item
  else if (c === 'lantern') { G.acorns += f.amount || 6; addText('TREASURE!', p.x, p.y - 14, '#fee761'); openChest(true); }
  else { const n = f.amount || 10; G.acorns += n; addText('+' + n + ' ACORNS', p.x, p.y - 14, '#fee761'); }
}
// a puzzle group is solved: its hidden chests rise, its altar grinds aside and the stair beneath shows (CRYPT_MECH solve hooks follow)
function cryptSolve(id, msg) {
  const M = G.map, g = M.groups[id] || (M.groups[id] = {});
  if (g.solved) return false;
  g.solved = true;
  for (const f of M.furniture) {
    if (f.group !== id) continue;
    if (f.hidden && (f.kind === 'chest' || f.kind === 'bigchest')) cryptReveal(f);
    else if (f.kind === 'altar') {
      f.open = true; cryptSyncSolid(f);
      const s = M.furniture.find(q => q.kind === f.opens && q.room === f.room); if (s) s.hidden = false;
      G.shake = Math.max(G.shake, 0.3); addFx('poof', 'poof', (f.x + 1) * TS, (f.y + 1) * TS);
    }
  }
  SFX.solved(); banner(msg || (id === 'chapel' ? 'THE ALTAR GRINDS ASIDE. A STAIR GOES DOWN.' : 'SOLVED!'), '#2ce8f5');
  cryptMech('solve', id);
  return true;
}
function cryptReveal(f) {
  f.hidden = false; cryptSyncSolid(f);
  for (let i = 0; i < 3; i++) addFx('poof', 'poof', (f.x + 0.5 + i * 0.5) * TS, (f.y + 1) * TS);
  addFx('levelup', 'burst', (f.x + 1) * TS, (f.y + 1) * TS);
}
// the dungeon item and the world both call this each time a wall, an orb or a lever might be hit
function cryptHit(x, y, r, by) { if (G.map?.rooms) cryptMech('hit', x, y, r, by); }
const cryptNear = (x, y, r, tx, ty) => Math.hypot(x - Math.max(tx * TS, Math.min(x, tx * TS + TS)), y - Math.max(ty * TS, Math.min(y, ty * TS + TS))) <= r;   // (x, y) within r of a tile's rectangle
function updateTrial(dt) {
  const M = G.map, r = M.room, t = r?.trial;
  if (!t) return;
  if (t.state === 'sealing') { t.t -= dt; if (t.t <= 0) { t.state = 'waves'; t.left = t.survive; t.spawnT = 0; } }
  else if (t.state === 'waves') {
    t.left -= dt; t.spawnT -= dt;
    const w = CRYPT.waves[r.id], prog = 1 - t.left / t.survive;
    if (t.spawnT <= 0 && G.enemies.length + M.sigils.length < CRYPT.cap) {
      t.spawnT = w.every * (1 - prog / 3);
      const n = irnd(w.burst[0], w.burst[1]) + Math.floor(prog * 2.5);
      for (let i = 0; i < n; i++) summon(r, pick(w.pool));
    }
    if (t.left <= 0) { t.left = 0; t.state = 'mop'; banner('THE SUMMONING ENDS. FINISH THEM!', '#fee761'); }
  } else if (t.state === 'mop' && !M.sigils.length && !G.enemies.some(e => !e.dead)) solveTrial(r);
}
// a free floor tile in the room, away from the hero, its sigil burning before anything stands on it
function summon(r, type) {
  const M = G.map, p = G.player;
  for (let tries = 0; tries < 24; tries++) {
    const tx = irnd(r.tx + 2, r.tx + r.tw - 3), ty = irnd(r.ty + 3, r.ty + r.th - 3), x = tx * TS + 8, y = ty * TS + 8;
    if (M.solid[ty * M.tw + tx] || Math.hypot(x - p.x, y - p.y) < 72 || M.sigils.some(s => Math.hypot(s.x - x, s.y - y) < 14)) continue;
    M.sigils.push({ x, y, t: 0, type }); return;
  }
}
function solveTrial(r) {
  const M = G.map, t = r.trial; t.state = 'done';
  sealRoom(r, false); SFX.solved(); banner('THE SHUTTERS RISE', '#2ce8f5');
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (t.reward === 'key') { G.pickups.push({ kind: 'key', x: cx, y: cy, t: 0 }); addFx('levelup', 'burst', cx, cy); }
  else for (const f of M.furniture) if (f.hidden && !f.group && (f.kind === 'chest' || f.kind === 'bigchest') && f.room === r.id) cryptReveal(f);
}
// combat.js hands a crypt boss's death here instead of the region-clear path: no mastery or bank bonus
function cryptBossFell(e) {
  const M = G.map, R = curReg(), r = cryptRoomAt(e.x, e.y) || M.room, t = r?.trial;
  R.bossesLeft = 0;
  for (const o of G.enemies) if (!o.dead && o !== e) { o.dead = true; addFx('poof', 'poof', o.x, o.y); }
  M.sigils = [];
  if (t) t.state = 'done';
  sealRoom(r, false);
  if (t?.reward !== 'heart') {   // a mini-boss: the way on opens and its chest rises
    R.state = 'sleep'; banner((ETYPES[e.type].title || 'THE GUARDIAN') + ' FALLS!', '#fee761'); SFX.solved();
    for (const f of M.furniture) if (f.hidden && !f.group && (f.kind === 'chest' || f.kind === 'bigchest') && f.room === r.id) cryptReveal(f);
    return;
  }
  R.state = 'cleared';
  banner('THE WARDEN FALLS! ' + cryptSecretsLine(), '#fee761');
  // the prize rises on the warden's circle, clear of the fight's debris; the way out opens just below it
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (SLICE && !META.story.wardenOath) { G.pickups.push({ kind: 'warden_oath', x: cx, y: cy - 4, t: 0 }); addFx('levelup', 'burst', cx, cy - 4); }   // the slice's prize
  else if (!SLICE && !META.story.cryptHeart) { G.pickups.push({ kind: 'crypt_heart', x: cx, y: cy - 4, t: 0 }); addFx('levelup', 'burst', cx, cy - 4); }
  else { G.acorns += 10; openChest(true); }
  M.warp = { x: cx, y: cy + 52, t: 0 };
}
// update.js hands crypt pickups here: the small key and the Heart Container
function cryptPickup(pk) {
  const M = G.map, p = G.player;
  if (pk.kind === 'key') { M.keys++; addText('SMALL KEY', p.x, p.y - 16, '#fee761'); SFX.key(); return; }
  if (pk.kind === 'warden_oath') { giveOath(); return; }
  if (pk.kind === 'crypt_heart') {
    META.story.cryptHeart = true; saveMeta();
    p.maxHp += 2; p.hp = p.maxHp;
    itemGet({ sheet: 'crypt_heart', anim: 'idle', scale: 1.4, title: 'A HEART CONTAINER!', lines: ['YOUR LIFE GROWS BY ONE HEART,', 'ON THIS AND EVERY EXPEDITION.'], life: progressUnsaved() ? 'UNLOCKED - NOT YET SAVED' : 'UNLOCKED PERMANENTLY' });
  }
}
// pots shatter under the blade or a roll (cuttables.js finds them): a shard burst and the old games' generosity
function smashPot(f) {
  const M = G.map, x = f.x * TS + 8, y = f.y * TS + 8;
  f.broken = true; M.solid[f.y * M.tw + f.x] = 0; markSolidDirty(); SFX.shatter();
  for (let i = 0; i < 9; i++) addBit(x + rnd(-4, 4), y + rnd(-4, 2), rnd(-60, 60), rnd(-90, -30), i % 3 ? '#b86f50' : i % 2 ? '#743f39' : '#e4a672', rnd(0.4, 0.7), i % 2 ? 2 : 1, 280);
  const r = Math.random(), p = G.player;
  if (r < 0.2 && p.hp < p.maxHp) G.pickups.push({ kind: 'heart', x, y, t: 0 });
  else if (r < 0.32) G.pickups.push({ kind: 'acorn', x, y, t: 0 });
  else if (r < 0.6) dropGem(x, y, 'gem_blue', 2);
}
// keep a summoned flier or a shoved walker inside the room it belongs to
function cryptConfine(e) {
  const r = G.map.room; if (!r) return;
  e.x = clamp(e.x, r.x + 22, r.x + r.w - 22); e.y = clamp(e.y, r.y + 38, r.y + r.h - 20);
}
function cryptObjective() {
  const M = G.map, r = M.room, tr = r?.trial, done = id => M.rooms.find(q => q.id === id).trial?.state === 'done', st = k => M.furniture.find(f => f.kind === k);
  if (tr && (tr.state === 'sealing' || tr.state === 'waves')) return 'SURVIVE THE SUMMONING - ROLL THROUGH THE CROWD (SHIFT)';
  if (tr && tr.state === 'mop') return 'DEFEAT THE LAST OF THE SUMMONED';
  if (tr?.state === 'boss') return r.id === 'warden' ? 'DEFEAT THE WARDEN' : 'DEFEAT THE GRAVEKEEPER';
  if (done('warden')) return M.warp ? 'STEP INTO THE LIGHT TO LEAVE THE CRYPT' : 'THE CRYPT IS QUIET - TAKE THE STAIR HOME';
  if (M.bigKey) return 'THE BIG KEY - THE WARDEN WAITS WEST OF THE PIT';
  if (M.floor === 2) {
    if (done('pit')) return 'OPEN THE BIG CHEST IN THE GRAVEKEEPER\'S PIT';
    if (M.drained) return M.drain ? 'THE SLUICE IS OPEN - WATCH THE CISTERN DRAIN' : 'THE CISTERN IS DRY - THE GRAVEKEEPER WAITS SOUTH';
    return M.keys > 0 ? 'A SMALL KEY - THE LIGHTLESS VAULT IS WEST OF THE CISTERN' : 'THE CISTERN MUST DRAIN - THE BELL HALL ON B1 HOLDS THE VAULT KEY';
  }
  if (!st('stairs_down').hidden) return 'THE STAIR DOWN IS OPEN IN THE CHAPEL OF EMBERS';
  if (!META.story.emberLantern) return M.keys > 0 ? 'A SMALL KEY - THE OSSUARY DOOR IS WEST OF THE HALL' : done('hall') ? 'THE ARMORY HOLDS THE EMBER LANTERN' : 'THE HALL OF SHUTTERS LIES NORTH';
  return 'FIRE WAKES THE CHAPEL OF EMBERS';
}
// ------------------------------------------------------------ item get: the treasure held high
function itemGet(o) { G.itemGet = Object.assign({ t: 0 }, o); G.state = 'itemget'; touch = null; G.projectiles = G.projectiles.filter(pr => pr.type !== 'slash'); G.player.roll = null; SFX.fanfare(); resetHeldInput(); }
function closeItemGet() { if (!G.itemGet || G.itemGet.t < 1) return; G.itemGet = null; G.state = 'play'; SFX.select(); }
