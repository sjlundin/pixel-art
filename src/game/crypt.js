// ------------------------------------------------------------ the Sunken Crypt: rooms, shutters, trials, keys
// A five-room arena dungeon under Kingshill's east bank (tools/regions/crypt.py). It borrows A Link to the Past's
// grammar and gives each beat a survivors fight: the camera locks to one room and slides to the next through a
// doorway; walking into a trial room drops its shutters, a crowd is summoned through sigils (each one shows where a
// beast will stand before it does), and when the summoning ends and the last beast falls the shutters rise and the
// reward appears. Hall -> small key -> the ossuary's lock -> its trial -> the big chest's big key -> the Warden.
// The armory's trial is optional. Rooms, keys and chests are this expedition; the Warden's Heart Container is
// unlocked permanently the moment it is taken (META.story.cryptHeart, +1 heart on every later expedition).
const CRYPT = {
  shift: 0.5,          // seconds the camera takes to slide between rooms
  sigil: 0.8,          // tell: a sigil burns this long before its beast stands up
  cap: 70,
  names: { entry: 'THE STAIR HALL', hall: 'HALL OF SHUTTERS', ossuary: 'THE OSSUARY', armory: 'THE ARMORY', warden: 'THE WARDEN\'S HALL' },
  waves: {   // pool, burst size [min, max], seconds between bursts at the start (it tightens by a third)
    hall: { pool: ['skeleton', 'skeleton', 'bat', 'shroomp'], burst: [2, 4], every: 2.3 },
    ossuary: { pool: ['ghost', 'ghost', 'bat', 'skeleton', 'imp'], burst: [3, 4], every: 2.1 },
    armory: { pool: ['beetle', 'spiny', 'skeleton', 'skeleton', 'imp'], burst: [2, 4], every: 1.9 },
  },
};
const cryptOn = () => !!G?.map?.rooms;
function setupCrypt(M) {
  const o = M.objects;
  M.rooms = Object.entries(o.rooms).map(([id, [x, y, w, h]]) => {
    const tr = o.trials?.[id];
    return { id, name: CRYPT.names[id] || id.toUpperCase(), tx: x, ty: y, tw: w, th: h, x: x * TS, y: y * TS, w: w * TS, h: h * TS, seen: false,
      trial: tr ? Object.assign({ state: 'idle', t: 0, left: 0, spawnT: 0 }, tr) : null };
  });
  M.doors = o.doors.list.map(d => Object.assign({}, d, { shut: false, bump: 0 }));
  M.furniture = o.furniture.list.map((f, i) => Object.assign({ id: i, broken: false, open: false, hidden: f.kind === 'bigchest' || f.kind === 'chest' }, f));
  M.sigils = []; M.keys = 0; M.bigKey = false; M.room = null; M.warp = null;
  for (const f of M.furniture) for (const [x, y] of furnitureSolid(f)) M.solid[y * M.tw + x] = f.hidden ? 0 : 1;
  for (const d of M.doors) doorSolid(M, d);
  const st = M.furniture.find(f => f.kind === 'stairs');
  M.gates.push({ tx: st.x, ty: st.y + 1, x: (st.x + 1) * TS, y: (st.y + 1) * TS + 4, to: 'meadow', label: 'THE STAIR UP', open: true, d: {}, arrive: { dx: 0, dy: -36 } });
  M.cuts = new Map();
  for (const f of M.furniture) if (f.kind === 'pot') M.cuts.set(f.y * M.tw + f.x, [{ pot: f }]);
}
function furnitureSolid(f) {
  if (f.kind === 'pot' || f.kind === 'chest') return [[f.x, f.y]];
  if (f.kind === 'statue') return [[f.x, f.y]];
  if (f.kind === 'bigchest') return [[f.x, f.y + 1], [f.x + 1, f.y + 1]];
  return [];
}
function doorTiles(d) { const out = []; for (let dy = 0; dy < (d.dir === 'v' ? 3 : 2); dy++) for (let dx = 0; dx < 2; dx++) out.push([d.x + dx, d.y + dy]); return out; }
const doorBlocked = d => d.shut || d.state === 'locked' || d.state === 'bigkey';
function doorSolid(M, d) { for (const [x, y] of doorTiles(d)) M.solid[y * M.tw + x] = doorBlocked(d) ? 1 : 0; markSolidDirty(); }
const doorCenter = d => d.dir === 'v' ? { x: (d.x + 1) * TS, y: (d.y + 1.5) * TS } : { x: (d.x + 1) * TS, y: (d.y + 1) * TS };
function cryptRoomAt(x, y) { for (const r of G.map.rooms) if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return r; return null; }
const roomCam = r => ({ x: Math.round(r.x + (r.w - W) / 2), y: Math.round(r.y + (r.h - H) / 2) });
function cryptCamera() {
  const M = G.map, s = G.roomShift;
  if (s) { const u = clamp(s.t / CRYPT.shift, 0, 1), e = u * u * (3 - 2 * u); return { x: Math.round(s.from.x + (s.to.x - s.from.x) * e), y: Math.round(s.from.y + (s.to.y - s.from.y) * e) }; }
  const r = M.room || cryptRoomAt(G.player.x, G.player.y);
  return r ? roomCam(r) : null;
}
// the slide between rooms: the world holds still, the hero walks through the doorway, the camera follows
function updateCryptShift(dt) {
  const s = G.roomShift; if (!s) return false;
  s.t += dt;
  const p = G.player, k = Math.min(dt, Math.max(0, CRYPT.shift - (s.t - dt))) / CRYPT.shift;
  p.x += s.dx * 34 * k; p.y += s.dy * 34 * k;
  p.at += dt * 1000; p.anim = 'walk';
  if (s.t >= CRYPT.shift) { G.roomShift = null; G.map.room = s.room; p.anim = 'idle'; enterCryptRoom(s.room); }
  return true;
}
function enterCrypt() {
  const M = G.map; M.room = cryptRoomAt(G.player.x, G.player.y); if (M.room) M.room.seen = true;
  G.enemies = []; G.projectiles = []; M.sigils = [];
}
function enterCryptRoom(r) {
  r.seen = true;
  const t = r.trial;
  if (!t || t.state !== 'idle') return;
  if (t.boss) {
    sealRoom(r, true);
    t.state = 'boss';
    spawnBoss(t.boss, r.x + r.w / 2, r.y + r.h / 2 - 8, false);
    return;
  }
  sealRoom(r, true); t.state = 'sealing'; t.t = 1.1;
  banner('THE DOORS SLAM SHUT! SURVIVE ' + fmtTime(t.survive), '#e43b44');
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
  if (here && M.room && here !== M.room && !G.roomShift) {
    const dx = Math.sign(Math.round((here.x - M.room.x) / TS)), dy = Math.sign(Math.round((here.y - M.room.y) / TS));
    G.roomShift = { t: 0, from: roomCam(M.room), to: roomCam(here), room: here, dx, dy };
    G.enemies = G.enemies.filter(e => e.boss); G.projectiles = []; M.sigils = []; G.player.roll = null;
    return;
  }
  if (!M.room) M.room = here;
  G.nearGate = M.gates.find(g => Math.abs(p.x - g.x) < 40 && Math.abs(p.y - g.y) < 34) || null;
  updateTrial(dt);
  // sigils: the tell, then the beast
  for (const s of M.sigils) { s.t += dt; if (s.t >= CRYPT.sigil && !s.done) { s.done = true; const e = spawnEnemy(s.type, s.x, s.y); e.x = s.x; e.y = s.y; e.crypt = true; addFx('poof', 'poof', s.x, s.y); } }
  M.sigils = M.sigils.filter(s => s.t < CRYPT.sigil + 0.25);
  // locked doors open to a key walked into them
  for (const d of M.doors) {
    if (d.shut || d.state === 'open') continue;
    const c = doorCenter(d); if (Math.hypot(p.x - c.x, p.y + 4 - c.y) > 30) continue;
    d.bump -= dt;
    if (d.state === 'locked' && M.keys > 0) { M.keys--; openDoor(d, 'THE LOCK GIVES WAY'); }
    else if (d.state === 'bigkey' && M.bigKey) openDoor(d, 'THE BIG KEY TURNS. THE WARDEN STIRS BEYOND.');
    else if (d.bump <= 0) { d.bump = 3; banner(d.state === 'bigkey' ? 'A GREAT LOCK. IT WANTS THE BIG KEY.' : 'LOCKED. A SMALL KEY WILL OPEN IT.', '#fee761'); SFX.locked(); }
  }
  // chests: walk into them
  for (const f of M.furniture) {
    if (f.hidden || f.open || (f.kind !== 'bigchest' && f.kind !== 'chest')) continue;
    const cx = (f.x + (f.kind === 'bigchest' ? 1 : 0.5)) * TS, cy = (f.y + (f.kind === 'bigchest' ? 2 : 1)) * TS;
    if (Math.abs(p.x - cx) > 18 || p.y < cy - 10 || p.y > cy + 14) continue;
    f.open = true; SFX.chest();
    if (f.kind === 'bigchest') { M.bigKey = true; itemGet({ sheet: 'key', anim: 'idle', scale: 1.6, gold: true, title: 'YOU FOUND THE BIG KEY!', lines: ['ITS GREAT LOCK SEALS THE WARDEN\'S HALL,', 'NORTH OF THE HALL OF SHUTTERS.'], life: 'THIS EXPEDITION' }); }
    else { G.acorns += 6; addText('TREASURE!', p.x, p.y - 14, '#fee761'); addFx('levelup', 'burst', cx, cy - 8); openChest(true); }
    return;
  }
  // the light after the Warden
  if (M.warp && Math.hypot(p.x - M.warp.x, p.y - M.warp.y) < 14 && !G.itemGet) { const g = M.gates.find(q => q.to === 'meadow'); SFX.warp(); travelGate(Object.assign({}, g, { x: M.warp.x, y: M.warp.y })); }
}
function openDoor(d, msg) { d.state = 'open'; doorSolid(G.map, d); SFX.unlock(); banner(msg, '#2ce8f5'); const c = doorCenter(d); for (let i = 0; i < 8; i++) addBit(c.x + rnd(-8, 8), c.y + rnd(-6, 6), rnd(-40, 40), rnd(-70, -20), '#fee761', 0.6, 1); }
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
  else for (const f of M.furniture) if (f.hidden && cryptRoomAt((f.x + 1) * TS, (f.y + 1) * TS) === r) {
    f.hidden = false; for (const [x, y] of furnitureSolid(f)) M.solid[y * M.tw + x] = 1; markSolidDirty();
    for (let i = 0; i < 3; i++) addFx('poof', 'poof', (f.x + 0.5 + i * 0.5) * TS, (f.y + 1) * TS);
    addFx('levelup', 'burst', (f.x + 1) * TS, (f.y + 1) * TS);
  }
}
// combat.js hands the Warden's death here instead of the region-clear path: no mastery or bank bonus, a heart
function cryptBossFell(e) {
  const M = G.map, R = curReg(), r = cryptRoomAt(e.x, e.y) || M.room;
  R.bossesLeft = 0; R.state = 'cleared';
  for (const o of G.enemies) if (!o.dead && o !== e) { o.dead = true; addFx('poof', 'poof', o.x, o.y); }
  M.sigils = [];
  if (r?.trial) r.trial.state = 'done';
  sealRoom(r, false);
  banner('THE WARDEN FALLS!', '#fee761');
  // the prize rises on the warden's circle, clear of the fight's debris; the way out opens just below it
  const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  if (!META.story.cryptHeart) { G.pickups.push({ kind: 'crypt_heart', x: cx, y: cy - 4, t: 0 }); addFx('levelup', 'burst', cx, cy - 4); }
  else { G.acorns += 10; openChest(true); }
  M.warp = { x: cx, y: cy + 52, t: 0 };
}
// update.js hands crypt pickups here: the small key and the Heart Container
function cryptPickup(pk) {
  const M = G.map, p = G.player;
  if (pk.kind === 'key') { M.keys++; addText('SMALL KEY', p.x, p.y - 16, '#fee761'); SFX.key(); return; }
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
  const M = G.map, by = id => M.rooms.find(r => r.id === id), t = id => by(id).trial;
  const r = M.room, tr = r?.trial;
  if (tr && (tr.state === 'sealing' || tr.state === 'waves')) return 'SURVIVE THE SUMMONING - ROLL THROUGH THE CROWD (SHIFT)';
  if (tr && tr.state === 'mop') return 'DEFEAT THE LAST OF THE SUMMONED';
  if (tr?.state === 'boss') return 'DEFEAT THE WARDEN';
  if (t('warden').state === 'done') return M.warp ? 'STEP INTO THE LIGHT TO LEAVE THE CRYPT' : 'THE CRYPT IS QUIET - TAKE THE STAIR HOME';
  if (M.bigKey) return 'THE BIG KEY - THE WARDEN WAITS NORTH OF THE HALL';
  if (t('ossuary').state === 'done') return 'OPEN THE BIG CHEST IN THE OSSUARY';
  if (M.keys > 0) return 'A SMALL KEY - THE OSSUARY DOOR IS WEST OF THE HALL';
  if (t('hall').state === 'idle') return 'THE HALL OF SHUTTERS LIES NORTH';
  return 'FIND A WAY DEEPER INTO THE CRYPT';
}
// ------------------------------------------------------------ item get: the treasure held high
function itemGet(o) { G.itemGet = Object.assign({ t: 0 }, o); G.state = 'itemget'; touch = null; G.projectiles = G.projectiles.filter(pr => pr.type !== 'slash'); G.player.roll = null; SFX.fanfare(); resetHeldInput(); }
function closeItemGet() { if (!G.itemGet || G.itemGet.t < 1) return; G.itemGet = null; G.state = 'play'; SFX.select(); }
