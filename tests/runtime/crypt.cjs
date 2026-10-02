// The Sunken Crypt (src/game/crypt.js, tools/regions/crypt.py) through the real simulation: the stair from the
// meadow, the room-locked camera and its slide, shutter trials (seal, sigil tells, waves, the last beast, the
// reward), keys and both locks, the big chest's item-get, the Warden's Heart Container (saved at once, +1 heart on
// later expeditions, no region clear or mastery), pots, the way out, and a fresh crypt on the next expedition.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load(), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  const room = id => g.map.rooms.find(r => r.id === id);
  const meadow = g.map, gate = meadow.gates.find(q => q.to === 'crypt');
  assert(gate && gate.open, 'the crypt stair is an open passage in the meadow');
  assert(!ms.atlasEntries().some(e => e.region === 'crypt') || ms.worldAtlas.mode === 'local', 'an interior is not a world-map region');
  ms.warp(gate.tx, gate.ty + 3); g.spawnT = 1e9; ms.tick(1);
  const meadowT = g.reg.meadow.T;
  walk('ArrowUp', () => g.regionKey === 'crypt');
  assert.equal(g.regionKey, 'crypt'); assert.equal(g.map.room.id, 'entry', 'arrive in the stair hall');
  assert(!ms.META.waypoints.crypt, 'no waypoint for an interior');
  // the entry is quiet: no roaming spawns, no clock
  const cryptT = g.reg.crypt.T; ms.tick(600);
  assert.equal(g.enemies.length, 0, 'nothing roams the crypt'); assert.equal(g.reg.crypt.T, cryptT); assert.equal(g.reg.meadow.T, meadowT);
  const cam = ms.cryptCamera(), entry = room('entry');
  assert(cam.x === entry.x && cam.y >= entry.y && cam.y <= entry.y + 2, 'the camera holds the room');

  // into the hall: the camera slides, the shutters drop, the summoning begins with sigils before beasts
  p.hp = p.maxHp = 60; p.x = 45 * 16;
  walk('ArrowUp', () => g.roomShift, 400); assert(g.roomShift, 'crossing a doorway slides the camera');
  const tBefore = g.time; ms.tick(5); assert.equal(g.time, tBefore, 'the world holds still during the slide');
  while (g.roomShift) ms.tick(1);
  const hall = room('hall'); assert.equal(g.map.room, hall); assert.equal(hall.trial.state, 'sealing');
  for (const d of g.map.doors.filter(d => d.rooms.includes('hall'))) {
    assert(d.shut, d.id + ' shut');
    const c = d.dir === 'v' ? [d.x, d.y + 1] : [d.x, d.y]; assert.equal(g.map.solid[c[1] * g.map.tw + c[0]], 1, d.id + ' blocks');
  }
  let sawSigil = false, firstSpawn = null;
  for (let i = 0; i < 400 && !firstSpawn; i++) { ms.tick(1); if (g.map.sigils.length) sawSigil = true; if (g.enemies.length) firstSpawn = g.enemies[0]; }
  assert(sawSigil && firstSpawn, 'a sigil burns before the first beast stands');
  // beasts stay in the room, even fliers
  g.weapons = { slash: 6, lightning: 6, holy_book: 5 }; g.bot = { goAt: 1e9 };
  for (let i = 0; i < 40 * 60 && hall.trial.state === 'waves'; i += 10) { ms.tick(10); for (const e of g.enemies) assert(e.x >= hall.x + 20 && e.x <= hall.x + hall.w - 20 && e.y >= hall.y + 30 && e.y <= hall.y + hall.h - 18, 'confined ' + e.type); }
  assert.notEqual(hall.trial.state, 'waves', 'the summoning ends');
  for (let i = 0; i < 60 * 60 && hall.trial.state !== 'done'; i += 10) ms.tick(10);
  g.bot = null;
  assert.equal(hall.trial.state, 'done', 'the last beast falls and the trial is solved');
  assert(g.map.doors.filter(d => d.rooms.includes('hall')).every(d => !d.shut), 'the shutters rise');
  const smallKey = g.pickups.find(k => k.kind === 'key'); assert(smallKey, 'the hall rewards a small key');
  p.x = smallKey.x; p.y = smallKey.y + 6; ms.tick(5); assert.equal(g.map.keys, 1, 'key collected');

  // the big lock refuses a small key; the ossuary's lock takes it
  const bigDoor = g.map.doors.find(d => d.state === 'bigkey'), small = g.map.doors.find(d => d.id === 'ossuary-hall');
  p.x = (bigDoor.x + 1) * 16; p.y = (bigDoor.y + 3) * 16 + 8; ms.tick(3);
  assert.equal(bigDoor.state, 'bigkey'); assert.equal(g.map.keys, 1, 'the small key is not spent on the great lock');
  p.x = (small.x + 2) * 16 + 8; p.y = (small.y + 1) * 16 - 4; ms.tick(3);
  assert.equal(small.state, 'open', 'a small key opens the ossuary'); assert.equal(g.map.keys, 0, 'and is spent');

  // pots break, free their tile, and are solid until then
  const pot = g.map.furniture.find(f => f.kind === 'pot' && ms.cryptRoomAt(f.x * 16, f.y * 16) === hall);
  const pi = pot.y * g.map.tw + pot.x; assert.equal(g.map.solid[pi], 1); ms.smashPot(pot); assert(pot.broken); assert.equal(g.map.solid[pi], 0);

  // the ossuary's trial raises the big chest; opening it is an item-get that holds until read
  walk('ArrowLeft', () => g.map.room.id === 'ossuary' && !g.roomShift, 600);
  const oss = room('ossuary'); assert.equal(oss.trial.state, 'sealing');
  const chest = g.map.furniture.find(f => f.kind === 'bigchest'); assert(chest.hidden, 'the big chest waits for the trial');
  ms.solveTrial(oss); assert(!chest.hidden); g.enemies = []; g.map.sigils = [];
  p.x = (chest.x + 1) * 16; p.y = (chest.y + 2) * 16 + 12;
  walk('ArrowUp', () => g.state === 'itemget', 60);
  assert.equal(g.state, 'itemget'); assert(g.map.bigKey); assert(chest.open);
  const t0 = g.time; ms.tick(30); assert.equal(g.time, t0, 'the world waits while the prize is held up');
  ms.press('Enter'); assert.equal(g.state, 'itemget', 'a stray key press cannot skip it at once');
  ms.tick(50); ms.press('Enter'); assert.equal(g.state, 'play');

  // the Warden: the great lock opens, the room seals, the boss falls without a region clear
  p.x = (small.x - 3) * 16; p.y = (small.y + 1) * 16 - 2;
  walk('ArrowRight', () => g.map.room.id === 'hall' && !g.roomShift, 600);
  assert.equal(g.map.room.id, 'hall', 'back through the ossuary door');
  p.x = 45 * 16; p.y = 20 * 16;
  walk('ArrowUp', () => g.map.room.id === 'warden' && !g.roomShift, 600);
  assert.equal(bigDoor.state, 'open'); assert.equal(room('warden').trial.state, 'boss');
  for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  const boss = g.enemies.find(e => e.boss); assert.equal(boss.type, 'bone_knight');
  const clears = g.cleared.length; ms.killEnemy(boss);
  assert.equal(g.cleared.length, clears, 'the crypt is not a region clear (no mastery, no bank bonus)');
  assert.equal(g.choiceAt, 0, 'no go-home offer from the crypt');
  assert(g.map.doors.filter(d => d.rooms.includes('warden')).every(d => !d.shut));
  const heart = g.pickups.find(k => k.kind === 'crypt_heart'); assert(heart, 'the Warden leaves a Heart Container');
  const max = p.maxHp; p.x = heart.x; p.y = heart.y + 6; ms.tick(3);
  assert.equal(g.state, 'itemget'); assert.equal(p.maxHp, max + 2); assert.equal(p.hp, p.maxHp);
  assert(ms.META.story.cryptHeart, 'unlocked permanently');
  assert(JSON.parse(ms.storage.get('meadow_file_1')).story.cryptHeart, 'and written to the save at once');
  ms.tick(70); ms.press('Enter');

  // out through the light, back on the river bank
  const w = g.map.warp; assert(w); p.x = w.x; p.y = w.y + 20;
  walk('ArrowUp', () => g.regionKey === 'meadow', 200);
  assert.equal(g.regionKey, 'meadow'); assert(Math.abs(p.x - gate.x) < 24 && p.y > gate.y, 'arrive below the stair');

  // the next expedition: one more heart from the start, and a fresh crypt
  ms.ward(); const g2 = ms.G;
  assert.equal(g2.player.maxHp, ms.HEROES[g2.heroKey].hp + 2, 'the Heart Container lasts');
  assert(!g2.maps.crypt, 'the crypt is rebuilt when next entered');
  console.log('crypt ok: hall trial solved in', Math.round(g.time), 's of play; heart saved');
})().catch(e => { console.error(e); process.exit(1); });
