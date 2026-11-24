// The Sunken Crypt's shared systems (src/game/crypt.js, crypt_floors.js, CRYPT_MECH): two floors in one grid, the camera
// that holds a room and scrolls inside a big one, the stair between floors with its fade, the per-floor corner map,
// hits (sword, whip, roll, ember) forwarded to every registered mechanic, secrets that break and stay found, and a
// fall that wakes the hero at the floor's checkpoint with everything solved kept. Real keyboard input drives it.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  const room = id => g.map.rooms.find(r => r.id === id), furn = (kind, extra = () => true) => g.map.furniture.find(f => f.kind === kind && extra(f));
  const at = (tx, ty, dx = 8, dy = 8) => { p.x = tx * 16 + dx; p.y = ty * 16 + dy; g.map.room = ms.cryptRoomAt(p.x, p.y + 4); g.enemies = []; };
  const fall = () => { p.inv = 0; p.roll = null; g.mods.revives = 0; g.mods.guardCd = 0; ms.hurtPlayer(999, null); };
  const solidAt = (x, y) => g.map.solid[y * g.map.tw + x];
  assert(ms.SLICE, 'the default game');

  // ---- into the crypt (the King has fallen): fourteen rooms on two floors in one grid, an arena from the kit
  g.reg.meadow.state = 'cleared'; ms.tick(1);
  ms.travelGate(g.map.gates.find(q => q.to === 'crypt'));
  assert.equal(g.regionKey, 'crypt'); assert.equal(g.arena?.kind, 'crypt'); p.hp = p.maxHp = 60;
  const M = g.map;
  assert.equal(M.rooms.length, 14);
  assert.equal(M.rooms.filter(r => r.floor === 1).length, 7); assert.equal(M.rooms.filter(r => r.floor === 2).length, 7);
  assert(M.rooms.filter(r => r.floor === 2).every(r => r.ty >= 54) && M.rooms.filter(r => r.floor === 1).every(r => r.ty + r.th <= 51), 'the floors never overlap');
  assert.deepEqual([...M.rooms.filter(r => r.secret).map(r => r.id)].sort(), ['reliquary', 'spring'], 'two secret rooms');
  assert.equal(M.floor, 1, 'the crypt is entered on B1'); assert.equal(M.room.id, 'entry');
  assert.equal(M.get(15, 18), 'C', 'a cracked wall is terrain'); assert.equal(solidAt(15, 18), 1, 'and solid');
  assert.equal(M.get(44, 83), 'D', 'the cistern grate sits on its island');
  assert.equal(M.rooms.find(r => r.id === 'warden').th, 34, 'the Warden\'s Hall is two screens tall');
  const wet = [...Array(M.th * M.tw).keys()].filter(i => M.get(i % M.tw, (i / M.tw) | 0) === '~');
  assert(wet.length > 100 && wet.every(i => M.solid[i] === 1), 'deep water is solid until the cistern drains');
  const hall = room('hall');

  // ---- the camera: one fixed screen per ordinary room, following the hero inside the big one
  const entry = room('entry'), cam0 = ms.cryptCamera();
  assert(cam0.x === entry.x && cam0.y >= entry.y && cam0.y <= entry.y + 2, 'an ordinary room is one fixed screen');
  at(35, 40); const cam1 = ms.cryptCamera(); at(55, 47); assert.deepEqual(ms.cryptCamera(), cam1, 'moving inside an ordinary room does not move the camera');
  const warden = room('warden'); M.room = warden;
  p.x = warden.x + 240; p.y = warden.y + 60; assert.equal(ms.cryptCamera().y, warden.y, 'near the top wall the camera stops at it');
  p.y = warden.y + warden.h - 30; assert.equal(ms.cryptCamera().y, warden.y + warden.h - 270, 'near the bottom wall it stops there');
  p.y = warden.y + 300; assert.equal(ms.cryptCamera().y, p.y - 135 + 6, 'between, it follows the hero');
  p.y = warden.y + 360; const c2 = ms.cryptCamera(); p.y += 20; assert.equal(ms.cryptCamera().y, c2.y + 20, 'down the hall it scrolls with them');
  assert.equal(ms.cryptCamera().x, warden.x, 'a room one screen wide never scrolls sideways');
  ms.render();

  // ---- the corner map shows one floor at a time; the Map adds every non-secret room, a found secret adds its room
  const fills = [], c = ms.ctx; c.fillRect = (...a) => fills.push([c.fillStyle, ...a]);
  const dimRooms = () => { fills.length = 0; ms.drawCryptMini(); return fills.filter(f => f[0] === '#262b44' && f[3] >= 10 && f[4] >= 4).length; };
  const seenRooms = () => { fills.length = 0; ms.drawCryptMini(); return fills.filter(f => (f[0] === '#3a4466' || f[0] === '#68386c') && f[3] >= 10 && f[4] >= 4).length; };
  at(45, 45); entry.seen = true; M.floor = 1;
  assert.equal(seenRooms(), 1, 'only the room you have seen'); assert.equal(dimRooms(), 0);
  assert(ms.cryptRoomShown(entry) && !ms.cryptRoomShown(hall) && !ms.cryptRoomShown(room('reliquary')));
  M.hasMap = true;
  assert.equal(dimRooms(), 5, 'the Map reveals the other five non-secret rooms of B1'); assert(!ms.cryptRoomShown(room('reliquary')), 'a secret stays hidden even from the Map');
  M.floor = 2; assert.equal(dimRooms(), 6, 'B2 has six non-secret rooms to show'); assert.equal(seenRooms(), 0, 'and none are visited');
  M.floor = 1; M.hasMap = false; assert.equal(dimRooms(), 0); delete c.fillRect;
  ms.render();

  // ---- M does not open the world atlas underground: it would paint the whole grid (both floors, both secrets) from the first step
  ms.press('m'); assert.equal(g.state, 'play', 'M in the crypt does not open the atlas'); assert(g.banner && /CORNER MAP/.test(g.banner.msg), 'it points at the corner map');
  ms.press('Tab'); assert.equal(g.state, 'play', 'nor does Tab');

  // ---- the stair down: hidden under the altar until the chapel is solved, then a fade, the landing, a banner
  const altar = furn('altar'), down = furn('stairs_down'), up = furn('stairs_up');
  assert(down.hidden && !altar.open); for (const [x, y] of [[44, 3], [45, 3], [44, 4], [45, 4]]) assert.equal(solidAt(x, y), 1, 'the altar blocks its four tiles');
  at(45, 7); walk('ArrowUp', () => false, 90);
  assert(!g.floorFade && g.map.room.id === 'chapel', 'a closed altar is a wall: the stair is not there yet');
  assert(ms.cryptSolve('chapel')); assert(altar.open && !down.hidden); assert.equal(solidAt(44, 3), 0, 'the altar grinds aside');
  walk('ArrowUp', () => g.floorFade, 120); const tf = g.time;
  assert(g.floorFade && g.floorFade.phase === 'out', 'stepping onto the stair starts the fade'); assert.equal(M.floor, 1);
  ms.tick(4); assert.equal(g.time, tf, 'the world holds still in the fade');
  while (g.floorFade?.phase === 'out') ms.tick(1);
  assert.equal(g.floorFade.phase, 'in'); assert.equal(M.room.id, 'landing'); assert.equal(M.floor, 2);
  assert.deepEqual([p.x, p.y], [45 * 16 + 8, 60 * 16 + 8], 'arrive on the landing\'s tile'); assert.match(g.banner.msg, /B2 - THE DROWNED VAULTS/);
  assert(ms.cryptRoomShown(room('landing')) && room('landing').seen);
  while (g.floorFade) ms.tick(1);
  assert.equal(g.enemies.length, 0); assert.equal(g.arena?.kind, 'crypt', 'the arena survives a stair');
  fills.length = 0; c.fillRect = (...a) => fills.push([c.fillStyle, ...a]); ms.drawCryptMini();
  assert.equal(fills.filter(f => (f[0] === '#3a4466' || f[0] === '#68386c') && f[3] >= 10 && f[4] >= 4).length, 1, 'B2\'s map shows B2: the landing, not the chapel'); delete c.fillRect;
  ms.tick(40); assert.equal(M.room.id, 'landing', 'the arrival does not trigger the way back at once');
  walk('ArrowUp', () => g.floorFade, 120); while (g.floorFade) ms.tick(1);
  assert.equal(M.room.id, 'chapel'); assert.equal(M.floor, 1); assert.deepEqual([p.x, p.y], [45 * 16 + 8, 6 * 16 + 8]); assert.match(g.banner.msg, /B1 - THE UPPER CRYPT/);
  ms.render();

  // ---- hand-placed packs wake with their room; a pack left alive is waiting when you come back, a beaten one is not
  const bells = room('bells'), pack = () => g.enemies.filter(e => e.crypt && e.type === 'skeleton');
  at(57, 8); walk('ArrowRight', () => M.room === bells && !g.roomShift, 400);
  assert.equal(M.room, bells); assert.equal(pack().length, 3, 'three skeletons wake as you enter the Bell Hall');
  ms.killEnemy(pack()[0]); ms.tick(1);
  walk('ArrowLeft', () => M.room.id === 'chapel' && !g.roomShift, 400); assert.equal(g.enemies.length, 0, 'leaving the room leaves the pack behind');
  walk('ArrowRight', () => M.room === bells && !g.roomShift, 400); assert.equal(pack().length, 2, 'two come back: the one you beat stays beaten');
  ms.tick(30); at(57, 8); ms.tick(1);

  // ---- hits: a mechanic registered in CRYPT_MECH hears every sword, whip, roll and ember
  const heard = [], spy = { id: 'spy', hit: (x, y, r, by) => heard.push(by) }; ms.CRYPT_MECH.push(spy);
  ms.cutAt(p.x + 20, p.y, 7, 'sword'); ms.cutAt(p.x + 20, p.y, 10, 'whip'); assert.deepEqual(heard, ['sword', 'whip'], 'the blade\'s own funnel forwards to every mechanic');
  heard.length = 0; at(30, 40, 8, 8); ms.tick(2);
  key('keydown', 'ArrowRight'); ms.tick(1); key('keydown', 'Shift'); ms.tick(6); key('keyup', 'Shift'); key('keyup', 'ArrowRight');
  assert(heard.includes('roll'), 'a roll reports itself'); ms.tick(40);
  heard.length = 0; ms.META.story.emberLantern = true; g.emberCd = 0; p.face = { x: 1, y: 0 }; at(33, 40, 8, 8); assert(ms.throwEmber()); ms.tick(10);
  assert(heard.includes('fire'), 'the ember reports itself as it flies'); ms.CRYPT_MECH.splice(ms.CRYPT_MECH.indexOf(spy), 1);
  heard.length = 0; ms.cutAt(p.x, p.y, 7, 'sword'); assert.equal(heard.length, 0, 'a removed mechanic is no longer called');

  // ---- the Bell Hall: a hit on an orb flips the pegs (red raised <-> blue raised), with a cooldown and never under the hero
  const orbs = M.furniture.filter(f => f.kind === 'orb'), pegs = M.furniture.filter(f => f.kind === 'peg'), pegSolid = f => solidAt(f.x, f.y);
  const reds = pegs.filter(f => f.colour === 'red'), blues = pegs.filter(f => f.colour === 'blue');
  assert(orbs.length === 2 && reds.length && blues.length); assert(reds.every(f => pegSolid(f) === 1) && blues.every(f => pegSolid(f) === 0), 'red starts raised, blue lowered');
  const hitOrb = o => ms.cutAt(o.x * 16 + 8, o.y * 16 + 8, 7, 'sword');
  at(orbs[0].x, orbs[0].y + 2); ms.tick(2); hitOrb(orbs[0]);
  assert(reds.every(f => pegSolid(f) === 0) && blues.every(f => pegSolid(f) === 1), 'an orb hit flips every peg of the hall'); hitOrb(orbs[1]);
  assert(blues.every(f => pegSolid(f) === 1), 'a second hit inside the cooldown does not flip it back (a sword sweep is many frames)');
  ms.tick(40); hitOrb(orbs[1]); assert(reds.every(f => pegSolid(f) === 1) && blues.every(f => pegSolid(f) === 0), 'the other orb flips them back');
  at(blues[0].x, blues[0].y, 8, 4); ms.tick(40); hitOrb(orbs[0]);
  assert.equal(pegSolid(blues[0]), 0, 'a peg never rises under the hero'); assert.equal(pegSolid(reds[0]), 1);
  at(orbs[0].x, orbs[0].y + 2); ms.tick(40); hitOrb(orbs[0]); assert.equal(pegSolid(blues[0]), 1, 'once they step off it rises');
  assert(ms.cryptSolve('bells'), 'the debug route'); assert(pegs.every(f => pegSolid(f) === 0), 'cryptSolve(bells) lowers every peg for good');
  ms.tick(40); hitOrb(orbs[0]); assert(pegs.every(f => pegSolid(f) === 0), 'and the orbs no longer move them');
  at(57, 8); ms.tick(1);

  // ---- secrets: a roll into the hairline crack breaks the whole doorway; the ember breaks the other; both stay found
  const door1 = M.doors.find(d => d.id === 'reliquary-ossuary'), recl = room('reliquary');
  assert.equal(door1.state, 'secret'); assert(!recl.found);
  at(15, 19, 0, 8); ms.tick(2);
  key('keydown', 'ArrowUp'); ms.tick(1); key('keydown', 'Shift'); ms.tick(20); key('keyup', 'Shift'); key('keyup', 'ArrowUp');
  assert.equal(door1.state, 'open', 'a roll into the cracked wall opens it'); assert(door1.found && recl.found);
  assert.equal(M.get(14, 18), 'D'); assert.equal(solidAt(14, 17), 0, 'the doorway is walkable'); assert.equal(M.secretsFound, 1); assert.match(g.banner.msg, /A SECRET/);
  assert(ms.cryptRoomShown(recl), 'a found secret shows on the map');
  ms.tick(30); walk('ArrowUp', () => M.room === recl && !g.roomShift, 400); assert.equal(M.room, recl, 'through the broken wall into the reliquary');
  const gal = room('gallery'), door2 = M.doors.find(d => d.id === 'spring-gallery');
  M.floor = 2; at(75, 74); p.face = { x: 0, y: -1 }; g.emberCd = 0; ms.tick(2); assert(ms.throwEmber());
  for (let i = 0; i < 40 && door2.state === 'secret'; i++) ms.tick(1);
  assert.equal(door2.state, 'open', 'the lantern\'s ember breaks the other crack'); assert.equal(M.secretsFound, 2);
  const chest0 = furn('chest', f => f.contents === 'acorns' && f.room === 'reliquary'), acorns = g.acorns;
  at(chest0.x, chest0.y + 2, 8, 0); walk('ArrowUp', () => chest0.open, 60); assert(chest0.open, 'the reliquary chest opens'); assert.equal(g.acorns, acorns + 15, 'with its fifteen acorns');
  ms.render();

  // ---- a fall on B2 wakes at the landing: full health, keys, solved puzzles and found secrets kept, the pit's fight reset
  M.keys = 1; M.bigKey = false;
  // the vault's lever, pulled the way a player does: a roll into it from beside it (real input), which drains the flooded basin
  const lever = furn('lever'); assert(!lever.pulled && !M.drained); assert.equal(solidAt(44, 85), 1, 'the south door is behind deep water');
  M.floor = 2; at(lever.x + 1, lever.y); p.rollCd = 0; p.face = { x: -1, y: 0 }; key('keydown', 'ArrowLeft'); ms.tick(1); key('keydown', 'Shift'); ms.tick(10); key('keyup', 'Shift'); key('keyup', 'ArrowLeft');
  assert(lever.pulled && M.drained, 'a roll into the lever opens the sluice'); assert.equal(solidAt(44, 85), 1, 'the water goes down where the hero can watch it');
  at(45, 75); ms.tick(2); assert(M.lowWater, 'standing in the cistern, the drain runs'); let drainFrames = 0; while (M.drain && drainFrames++ < 600) ms.tick(1);
  assert(!M.drain && drainFrames > 120, 'the water takes a few seconds to fall (' + drainFrames + ' frames)'); assert.equal(solidAt(44, 85), 0);
  assert.equal(M.get(44, 85), 'W', 'the basin is wet floor now'); assert.equal(ms.cryptDrain(), false, 'and it only drains once');
  const pit = room('pit'), pitDoor = M.doors.find(d => d.id === 'cistern-pit');
  at(45, pitDoor.y - 2); walk('ArrowDown', () => M.room === pit && !g.roomShift, 600);
  assert.equal(pit.trial.state, 'boss'); for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  assert(g.enemies.some(e => e.boss), 'the guardian is up'); assert(M.doors.filter(d => d.rooms.includes('pit')).every(d => d.shut));
  M.floor = 2; const kitLevel = g.level; fall();
  assert.equal(g.regionKey, 'crypt', 'a fall stays in the crypt'); assert.equal(g.arena?.kind, 'crypt', 'with the arena\'s clean kit again'); assert.equal(g.level, kitLevel);
  assert.equal(M.room.id, 'landing', 'B2\'s fall checkpoint is the landing'); assert.deepEqual([p.x, p.y], [45 * 16 + 8, 60 * 16 + 8]); assert.equal(p.hp, p.maxHp, 'full health');
  assert.equal(M.keys, 1, 'the key is kept'); assert(M.groups.chapel.solved && M.drained && M.secretsFound === 2, 'solved puzzles, the drained cistern and found secrets stay');
  assert.equal(pit.trial.state, 'idle', 'the room you fell in forgets its fight'); assert.equal(g.enemies.length, 0); assert(M.doors.filter(d => d.rooms.includes('pit')).every(d => !d.shut), 'its shutters are up');
  assert.equal(g.reg.crypt.bossesLeft, 0); assert.notEqual(g.reg.crypt.state, 'awake'); assert.equal(g.state, 'play');
  while (g.banner && g.banner.t < 0.5) ms.tick(1);

  // ---- a fall on B1: the stair hall, the hall's trial back to idle
  walk('ArrowUp', () => g.floorFade, 120); while (g.floorFade) ms.tick(1);
  assert.equal(M.floor, 1); at(45, 14); walk('ArrowDown', () => M.room === hall && !g.roomShift, 400);
  assert.equal(M.room, hall); assert.equal(hall.trial.state, 'sealing'); assert(M.doors.filter(d => d.rooms.includes('hall')).some(d => d.shut), 'the hall is sealed in');
  ms.tick(60 * 4); assert(g.enemies.length || M.sigils.length, 'the summoning has begun');
  fall();
  assert.equal(M.room.id, 'entry', 'B1\'s fall checkpoint is the stair hall'); assert.deepEqual([p.x, p.y], [45 * 16 + 8, 45 * 16 + 8]);
  assert.equal(hall.trial.state, 'idle'); assert(M.doors.filter(d => d.rooms.includes('hall')).every(d => !d.shut), 'the shutters are up');
  assert.equal(g.enemies.length, 0); assert.equal(M.sigils.length, 0); assert.equal(M.keys, 1); assert(door1.found && door2.found);
  assert(g.maps.crypt, 'the crypt is not torn down by a fall');
  ms.render();
  console.log('crypt floors ok: 14 rooms on 2 floors, big-room camera, stairs with fade, per-floor map, hits, secrets, checkpoint falls');
})().catch(e => { console.error(e); process.exit(1); });
