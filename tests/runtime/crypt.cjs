// The Sunken Crypt (src/game/crypt.js, tools/regions/crypt.py) through the real simulation: the stair from the
// meadow once the King has fallen, the room-locked camera and its slide, shutter trials (seal, sigil tells, waves,
// the last beast, the reward), keys and both locks, the map chest, the pit's mini-boss and the big chest's item-get,
// the Warden's Oath (saved at once, no extra heart, still held on later expeditions, no region clear or go-home
// offer), pots, the way out, and a fresh crypt on the next expedition. The crypt is an arena (field.js): the hero is
// armed after walking in, because an arena starts from the clean kit. Floors, stairs, secrets and falls are
// crypt_floors.cjs; the sealed stair is crypt_seal.cjs; the kit, the riposte and the pattern Warden are field_slice.cjs.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load(), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  const room = id => g.map.rooms.find(r => r.id === id);
  const at = (x, y) => { p.x = x; p.y = y; g.map.room = ms.cryptRoomAt(p.x, p.y + 4); };   // a test teleport that keeps the room's camera honest
  const meadow = g.map, gate = meadow.gates.find(q => q.to === 'crypt');
  g.reg.meadow.state = 'cleared'; ms.tick(1);   // the King has fallen: his seal is off the stair (crypt_seal.cjs has the sealed door)
  assert(gate && gate.open, 'the crypt stair is an open passage in the meadow');
  assert(!ms.atlasEntries().some(e => e.region === 'crypt') || ms.worldAtlas.mode === 'local', 'an interior is not a world-map region');
  ms.warp(gate.tx, gate.ty + 3); ms.tick(1);
  walk('ArrowUp', () => g.regionKey === 'crypt');
  assert.equal(g.regionKey, 'crypt'); assert.equal(g.map.room.id, 'entry', 'arrive in the stair hall');
  assert(!ms.META.waypoints.crypt, 'no waypoint for an interior');
  // the entry is quiet: nothing roams
  ms.tick(600);
  assert.equal(g.enemies.length, 0, 'nothing roams the crypt');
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
  // beasts stay in the room, even fliers (the hero is armed here, inside the arena: a build set in the meadow would not have walked in)
  g.weapons = { slash: 6, lightning: 6, holy_book: 5 }; g.bot = { goAt: 1e9 };
  for (let i = 0; i < 40 * 60 && hall.trial.state === 'waves'; i += 10) { ms.tick(10); for (const e of g.enemies) assert(e.x >= hall.x + 20 && e.x <= hall.x + hall.w - 20 && e.y >= hall.y + 30 && e.y <= hall.y + hall.h - 18, 'confined ' + e.type); }
  assert.notEqual(hall.trial.state, 'waves', 'the summoning ends');
  for (let i = 0; i < 60 * 60 && hall.trial.state !== 'done'; i += 10) ms.tick(10);
  g.bot = null;
  assert.equal(hall.trial.state, 'done', 'the last beast falls and the trial is solved');
  assert(g.map.doors.filter(d => d.rooms.includes('hall')).every(d => !d.shut), 'the shutters rise');
  const smallKey = g.pickups.find(k => k.kind === 'key'); assert(smallKey, 'the hall rewards a small key');
  p.x = smallKey.x; p.y = smallKey.y + 6; ms.tick(5); assert.equal(g.map.keys, 1, 'key collected');

  // the ossuary's lock takes the key and spends it; a locked door that wants a key says so and stays shut
  const small = g.map.doors.find(d => d.id === 'ossuary-hall'), vaultDoor = g.map.doors.find(d => d.id === 'vault-cistern');
  assert.equal(small.state, 'locked'); assert.equal(vaultDoor.state, 'locked');
  p.x = (small.x + 2) * 16 + 8; p.y = (small.y + 1) * 16 - 4; ms.tick(3);
  assert.equal(small.state, 'open', 'a small key opens the ossuary'); assert.equal(g.map.keys, 0, 'and is spent');
  assert.equal(g.map.solid[small.y * g.map.tw + small.x], 0, 'an open door lets you through');

  // pots break, free their tile, and are solid until then
  const pot = g.map.furniture.find(f => f.kind === 'pot' && f.room === 'entry');
  const pi = pot.y * g.map.tw + pot.x; assert.equal(g.map.solid[pi], 1); ms.smashPot(pot); assert(pot.broken); assert.equal(g.map.solid[pi], 0);

  // through the open door: the ossuary has no trial now; its chest waits for the push puzzle (solved here by decree)
  walk('ArrowLeft', () => g.map.room.id === 'ossuary' && !g.roomShift, 600);
  const oss = room('ossuary'); assert.equal(g.map.room, oss); assert.equal(oss.trial, null, 'the ossuary is a puzzle room, not a trial');
  const mapChest = g.map.furniture.find(f => f.kind === 'chest' && f.contents === 'map'); assert(mapChest.hidden, 'the map chest waits for the puzzle');
  assert.equal(g.map.solid[mapChest.y * g.map.tw + mapChest.x], 0, 'a hidden chest blocks nothing');
  assert(ms.cryptSolve('ossuary')); assert(!mapChest.hidden); assert.equal(g.map.solid[mapChest.y * g.map.tw + mapChest.x], 1, 'a risen chest is solid'); assert(!ms.cryptSolve('ossuary'), 'a group is solved once');
  g.enemies = []; at((mapChest.x + 1) * 16 + 14, (mapChest.y + 0.5) * 16 - 4);
  walk('ArrowLeft', () => g.state === 'itemget', 60);
  assert.equal(g.state, 'itemget'); assert(g.map.hasMap, 'the map chest gives the Map'); assert(mapChest.open);
  ms.tick(70); ms.press('Enter'); assert.equal(g.state, 'play');
  ms.render();

  // the pit: the cistern drains, its door leads down into a sealed mini-boss room; the boss's fall raises the big chest
  const cistern = room('cistern'), pit = room('pit'), pitDoor = g.map.doors.find(d => d.id === 'cistern-pit');
  const wet = [pitDoor.x * 16 + 16, (pitDoor.y - 2) * 16 + 8];
  assert.equal(g.map.solid[(pitDoor.y - 2) * g.map.tw + pitDoor.x], 1, 'deep water blocks the approach to the pit');
  assert(ms.cryptDrain(true)); assert.equal(g.map.solid[(pitDoor.y - 2) * g.map.tw + pitDoor.x], 0, 'drained: the way south is open');
  at(wet[0], wet[1]); g.enemies = []; ms.tick(1);
  walk('ArrowDown', () => g.map.room === pit && !g.roomShift, 600);
  assert.equal(g.map.room, pit); assert.equal(pit.trial.state, 'boss', 'the pit seals and its guardian wakes');
  assert(g.map.doors.filter(d => d.rooms.includes('pit')).every(d => d.shut), 'the pit is sealed');
  for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  const guard = g.enemies.find(e => e.boss); assert(['gravekeeper', 'bone_knight'].includes(guard.type), 'the pit has a guardian (the Bone Knight stands in until the Gravekeeper is drawn)');
  const bigChest = g.map.furniture.find(f => f.kind === 'bigchest'); assert(bigChest.hidden, 'the big chest waits for the guardian');
  const clears = g.cleared.length; ms.killEnemy(guard);
  assert.equal(g.cleared.length, clears, 'a mini-boss is not a region clear'); assert.notEqual(g.reg.crypt.state, 'cleared');
  assert.equal(pit.trial.state, 'done'); assert(g.map.doors.filter(d => d.rooms.includes('pit')).every(d => !d.shut), 'the pit unseals');
  assert(!bigChest.hidden, 'the big chest rises'); assert(!g.map.warp, 'no light home from the pit');
  g.enemies = []; g.map.sigils = [];
  at((bigChest.x + 1) * 16, (bigChest.y + 2) * 16 + 12);
  walk('ArrowUp', () => g.state === 'itemget', 60);
  assert.equal(g.state, 'itemget'); assert(g.map.bigKey); assert(bigChest.open);
  const t0 = g.time; ms.tick(30); assert.equal(g.time, t0, 'the world waits while the prize is held up');
  ms.press('Enter'); assert.equal(g.state, 'itemget', 'a stray key press cannot skip it at once');
  ms.tick(50); ms.press('Enter'); assert.equal(g.state, 'play');

  // the Warden: the great lock refuses a missing key and opens to the big one; the room seals, the boss falls, no region clear
  const bigDoor = g.map.doors.find(d => d.state === 'bigkey'), warden = room('warden');
  assert.equal(bigDoor.id, 'warden-pit'); g.map.bigKey = false; g.map.keys = 1;
  at((bigDoor.x + 2) * 16 + 8, (bigDoor.y + 1) * 16 - 4); ms.tick(3);
  assert.equal(bigDoor.state, 'bigkey'); assert.equal(g.map.keys, 1, 'the small key is not spent on the great lock');
  g.map.bigKey = true;
  walk('ArrowLeft', () => g.map.room === warden && !g.roomShift, 600);
  assert.equal(bigDoor.state, 'open'); assert.equal(warden.trial.state, 'boss');
  const wcam = ms.cryptCamera(); assert(wcam.y >= warden.y && wcam.y <= warden.y + warden.h - 270, 'the big room scrolls inside its walls');
  for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  const boss = g.enemies.find(e => e.boss); assert.equal(boss.type, 'bone_knight');
  const clears2 = g.cleared.length; ms.killEnemy(boss);
  assert.equal(g.cleared.length, clears2, 'the crypt is not a region clear (no mastery, no bank bonus)');
  assert.equal(g.choiceAt, 0, 'no go-home offer from the crypt');
  assert(g.map.doors.filter(d => d.rooms.includes('warden')).every(d => !d.shut));
  const oath = g.pickups.find(k => k.kind === 'warden_oath'); assert(oath, 'the Warden leaves his Oath');
  assert.match(g.banner.msg, /SECRETS 0\/2/, 'the clear banner counts the secrets');
  assert(!ms.META.story.wardenOath, 'not his until it is picked up');
  const max = p.maxHp; p.x = oath.x; p.y = oath.y + 6; ms.tick(3);
  assert.equal(g.state, 'itemget'); assert.equal(p.maxHp, max, 'the Oath is not a Heart Container');
  assert(ms.META.story.wardenOath, 'unlocked permanently');
  assert(JSON.parse(ms.storage.get('meadow_file_1')).story.wardenOath, 'and written to the save at once');
  ms.tick(70); ms.press('Enter'); assert.equal(g.state, 'play');

  // out through the light, back on the river bank
  const w = g.map.warp; assert(w); p.x = w.x; p.y = w.y + 20;
  walk('ArrowUp', () => g.regionKey === 'meadow', 200);
  assert.equal(g.regionKey, 'meadow'); assert(Math.abs(p.x - gate.x) < 24 && p.y > gate.y, 'arrive below the stair');

  // the next expedition: the Oath is still held (a roll's opening strikes back), no heart came with it, and the crypt is fresh
  ms.ward(); const g2 = ms.G, p2 = g2.player;
  assert(ms.META.story.wardenOath, 'the Oath lasts'); assert.equal(p2.maxHp, ms.HEROES[g2.heroKey].hp, 'and it never was a heart');
  const foe = ms.spawnEnemy('skeleton', p2.x + 20, p2.y); foe.hp = foe.maxHp = 500;
  p2.inv = 0; p2.roll = { t: 0.05, dx: 1, dy: 0, dodged: false, dust: 0 }; ms.hurtPlayer(2, foe.x, foe.y);
  assert(foe.hp < 500 && p2.roll.riposte, 'the riposte still answers on the next expedition'); p2.roll = null; g2.enemies = [];
  assert(!g2.maps.crypt, 'the crypt is rebuilt when next entered');
  console.log('crypt ok: hall trial solved in', Math.round(g.time), 's of play; pit guardian, big key, Warden; Oath saved');
})().catch(e => { console.error(e); process.exit(1); });
