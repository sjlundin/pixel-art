// The Upper Crypt's secrets and information (src/game/crypt_secrets.js, phase 2) and the phase 1 review fixes: a cracked
// wall breaks only to a roll or the ember, with a shake, dust, A SECRET! and a count; the Map (a chest reward) draws every
// non-secret room of both floors dim; the Compass marks shut chests in plain sight and the Warden, never a chest still
// waiting for its puzzle or its boss; the stone tablet is read with E through the sign path; a fall wakes at the floor of the
// room you fell in; the big-key badge is centred on its door; the corner map sits on a dark panel. Real key input where a
// player would use it.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  const room = id => g.map.rooms.find(r => r.id === id), furn = (kind, extra = () => true) => g.map.furniture.find(f => f.kind === kind && extra(f));
  const at = (tx, ty, dx = 8, dy = 8) => { p.x = tx * 16 + dx; p.y = ty * 16 + dy; ms.cryptSetRoom(ms.cryptRoomAt(p.x, p.y + 4)); g.enemies = []; };
  const fall = () => { p.inv = 0; p.roll = null; g.mods.revives = 0; g.mods.guardCd = 0; ms.hurtPlayer(999, null); };
  const solidAt = (x, y) => g.map.solid[y * g.map.tw + x];
  const c = ms.ctx, fills = [], texts = [];
  const spy = fn => { c.fillRect = (...a) => fills.push([c.fillStyle, ...a]); c.fillText = (s, ...a) => texts.push([String(s), ...a]); fills.length = 0; texts.length = 0; try { fn(); } finally { delete c.fillRect; delete c.fillText; } };

  g.reg.meadow.state = 'cleared'; ms.tick(1);
  ms.travelGate(g.map.gates.find(q => q.to === 'crypt')); p.hp = p.maxHp = 60;
  const M = g.map; assert.equal(M.room.id, 'entry');

  // ---- the room says the floor: setting the room sets M.floor, and a fall picks the checkpoint from the room's floor
  M.floor = 1; ms.cryptSetRoom(room('warden')); assert.equal(M.floor, 2, 'cryptSetRoom carries the floor');
  p.x = room('warden').x + 240; p.y = room('warden').y + 200; M.floor = 1;   // a stale floor must not matter
  fall(); assert.equal(M.room.id, 'landing', 'a fall in the Warden\'s Hall wakes at the B2 landing'); assert.equal(M.floor, 2);
  assert.deepEqual([p.x, p.y], [45 * 16 + 8, 60 * 16 + 8]);
  M.floor = 2; ms.cryptSetRoom(room('hall')); p.x = 45 * 16 + 8; p.y = room('hall').y + 100; M.floor = 2;
  fall(); assert.equal(M.room.id, 'entry', 'a fall in a B1 room wakes at the stair hall even with a stale floor'); assert.equal(M.floor, 1);
  assert.equal(g.state, 'play');

  // ---- the stone tablet: walk up to it, E reads it as a note (the world holds still), Escape puts it down
  const tab = furn('tablet'); assert.equal(tab.room, 'entry');
  const keeper = M.keepers.find(k => k.role === 'tablet'); assert(keeper && keeper.menu === 'note' && keeper.field && /FIRE WAKES THE CHAPEL/.test(keeper.line));
  assert.equal(solidAt(tab.x, tab.y), 1, 'the tablet is a block you stand beside');
  at(tab.x + 1, tab.y + 1, 8, 8); walk('ArrowLeft', () => false, 8); ms.tick(2);
  assert(Math.hypot(keeper.x - p.x, keeper.y - p.y) < 22 && ms.HUB.near === keeper, 'beside the tablet it is the nearest thing to read');
  assert.equal(ms.keeperInteractionPrompt(keeper), 'ENTER: READ THE TABLET');
  key('keydown', 'e'); key('keyup', 'e'); assert.equal(ms.HUB.menu?.kind, 'note', 'E reads the tablet');
  assert.match(ms.HUB.menu.t.line, /THE DEEP IS FLOODED/);
  const t0 = g.time; ms.tick(30); assert.equal(g.time, t0, 'the world holds still while you read');
  key('keydown', 'Escape'); key('keyup', 'Escape'); assert.equal(ms.HUB.menu, null, 'Escape stops reading');
  at(30 + 14, 34 + 12); ms.tick(3); assert.notEqual(ms.HUB.near, keeper, 'far from the tablet there is nothing to read');

  // ---- the cracked wall: only a roll or the ember breaks it; the sword and the whip only scrape it
  const door = M.doors.find(d => d.id === 'reliquary-ossuary'), recl = room('reliquary');
  assert.equal(M.secretsFound, 0); assert.equal(ms.cryptSecretTotal(), 2); assert.equal(ms.cryptSecretsLine(), 'SECRETS 0/2');
  at(15, 19, 0, 8); ms.tick(2); const cx = 15 * 16 + 8, cy = 18 * 16 + 8;
  ms.cutAt(cx, cy, 8, 'sword'); ms.cutAt(cx, cy, 10, 'whip'); ms.cutAt(cx, cy, 10, 'weapon');
  assert.equal(door.state, 'secret', 'a sword, a whip or a thrown weapon does not break the crack'); assert.equal(solidAt(15, 18), 1);
  assert(!ms.cryptRoomShown(recl));
  g.bits = []; g.shake = 0; g.banner = null; g.bannerQ = [];
  key('keydown', 'ArrowUp'); ms.tick(1); key('keydown', 'Shift'); let shake = 0; for (let i = 0; i < 30 && door.state === 'secret'; i++) { ms.tick(1); if (door.state !== 'secret') shake = g.shake; } key('keyup', 'Shift'); key('keyup', 'ArrowUp');
  assert.equal(door.state, 'open', 'a roll into the hairline crack breaks the doorway'); assert(shake >= 0.45, 'the wall rumbles and the screen shakes: ' + shake); assert(door.found && recl.found);
  assert.equal(M.secretsFound, 1); assert.equal(ms.cryptSecretsLine(), 'SECRETS 1/2');
  assert.match(g.banner.msg, /A SECRET!/);
  assert(g.bits.length >= 40, 'dust and grit fly from the whole doorway: ' + g.bits.length);
  assert(g.bits.some(b => b.size === 3 && b.grav === 0), 'and a slow cloud hangs where the wall was');
  for (const [x, y] of [[14, 16], [15, 16], [14, 17], [15, 17], [14, 18], [15, 18]]) { assert.equal(M.get(x, y), 'D'); assert.equal(solidAt(x, y), 0); }
  assert(ms.cryptRoomShown(recl), 'the reliquary joins the corner map'); assert.equal(ms.cryptBreakSecret(door), false, 'a secret breaks once and counts once'); assert.equal(M.secretsFound, 1);
  ms.tick(30); walk('ArrowUp', () => M.room === recl && !g.roomShift, 400); assert.equal(M.room, recl);
  ms.tick(20);

  // ---- the ember (once lit) breaks the other crack from a distance
  ms.META.story.emberLantern = true; M.floor = 2; const door2 = M.doors.find(d => d.id === 'spring-gallery');
  at(75, 74); p.face = { x: 0, y: -1 }; g.emberCd = 0; ms.tick(2); assert(ms.throwEmber());
  for (let i = 0; i < 40 && door2.state === 'secret'; i++) ms.tick(1);
  assert.equal(door2.state, 'open'); assert.equal(M.secretsFound, 2); assert.equal(ms.cryptSecretsLine(), 'SECRETS 2/2');

  // ---- the Map is a chest reward: before it nothing is dim; it shows every non-secret room of both floors, dim until visited
  const dim = () => { spy(() => ms.drawCryptMini()); return fills.filter(f => f[0] === '#262b44' && f[3] >= 10 && f[4] >= 4).length; };
  const seen = () => { spy(() => ms.drawCryptMini()); return fills.filter(f => (f[0] === '#3a4466' || f[0] === '#68386c') && f[3] >= 10 && f[4] >= 4).length; };
  for (const r of M.rooms) { r.seen = false; r.found = false; } room('entry').seen = true; room('landing').seen = true;
  at(45, 45); M.floor = 1; assert.equal(dim(), 0, 'no Map: only what you have seen');
  const mapChest = furn('chest', f => f.contents === 'map'); assert(mapChest.hidden, 'the map chest waits for its puzzle');
  { const oy = room('ossuary').ty, bA = M.furniture.find(f => f.kind === 'sarcophagus' && f.oy === oy + 4), bB = M.furniture.find(f => f.kind === 'sarcophagus' && f.oy === oy + 12);   // the puzzle, by pushing: no solve bypass
    at(10, oy + 3); walk('ArrowDown', () => bA.y === oy + 6, 200); at(11, oy + 6); walk('ArrowLeft', () => bA.x === 4, 600);
    at(10, oy + 13); walk('ArrowUp', () => bB.y === oy + 10, 200); at(11, oy + 10); walk('ArrowLeft', () => bB.x === 4, 600); ms.tick(10); }
  assert(M.groups.ossuary.solved && !mapChest.hidden, 'both plates held by pushed blocks: the chest rises');
  at(mapChest.x + 1, mapChest.y + 1, 8, 8); walk('ArrowLeft', () => g.state === 'itemget', 60);
  assert.equal(g.state, 'itemget', 'walking into the chest holds the Map up'); assert(M.hasMap); assert.equal(g.itemGet.title, 'THE CRYPT MAP!'); assert.equal(g.itemGet.sheet, 'crypt_map');
  ms.tick(70); ms.press('Enter'); assert.equal(g.state, 'play');
  at(45, 45); M.floor = 1; assert.equal(dim(), 5, 'B1: five non-secret rooms more than the one you stand in'); assert.equal(seen(), 1);
  M.floor = 2; assert.equal(dim(), 5, 'B2: six non-secret rooms, the landing seen'); assert.equal(seen(), 1);
  assert(!ms.cryptRoomShown(room('reliquary')) && !ms.cryptRoomShown(room('spring')), 'a secret stays hidden even from the Map until it is found');
  room('reliquary').found = true; M.floor = 1; assert.equal(dim(), 6, 'a found secret joins the Map'); room('reliquary').found = false;

  // ---- the Compass marks shut chests in plain sight and the Warden: never a chest that has not risen
  const marks = () => [...ms.cryptCompassMarks()], chests = () => marks().filter(m => m.kind === 'chest').map(m => m.room).sort();
  M.hasCompass = false; assert.equal(marks().length, 0, 'no Compass, no marks');
  M.hasMap = true; ms.cryptGiveCompass(); assert(M.hasCompass); assert.equal(g.itemGet.title, 'THE COMPASS!'); g.itemGet = null; g.state = 'play';
  const big = furn('bigchest'), mapC = mapChest; mapC.hidden = true; mapC.open = false; big.hidden = true;
  assert(!chests().includes('pit'), 'the pit\'s big chest is not marked before the Gravekeeper falls');
  assert(!chests().includes('ossuary'), 'the ossuary\'s map chest is not marked before its puzzle');
  assert.deepEqual(chests(), ['armory', 'bells', 'gallery'].filter(id => ms.cryptRoomShown(room(id))), 'only chests in plain sight on rooms the map shows');
  assert(chests().includes('armory') && chests().includes('bells'), 'the Map shows both B1 chests');
  assert(!chests().includes('reliquary') && !chests().includes('spring'), 'a secret room\'s chest stays secret until found');
  room('reliquary').found = true; assert(chests().includes('reliquary'), 'found, its chest shows'); room('reliquary').found = false;
  mapC.hidden = false; assert(chests().includes('ossuary'), 'once the puzzle raises it, it shows');
  mapC.open = true; assert(!chests().includes('ossuary'), 'an opened chest is no longer marked');
  big.hidden = false; assert(chests().includes('pit'), 'the risen big chest shows'); big.hidden = true;
  const boss = marks().filter(m => m.kind === 'boss'); assert.equal(boss.length, 1); assert.equal(boss[0].floor, 2); assert.equal(boss[0].room, 'warden');
  room('warden').trial.state = 'done'; assert.equal(marks().filter(m => m.kind === 'boss').length, 0, 'the beaten Warden is no longer marked'); room('warden').trial.state = 'idle';
  // what is drawn: a yellow chest dot only for the visible chests, on the floor you stand on
  M.floor = 1; at(45, 45);
  const dots = () => fills.filter(f => f[0] === '#fee761' && f[3] === f[4] && f[3] === 2).length;
  mapC.hidden = false; mapC.open = false; spy(() => ms.drawCryptMini()); const b1 = dots();
  mapC.hidden = true; spy(() => ms.drawCryptMini()); assert.equal(b1 - dots(), 1, 'a hidden chest draws no dot'); mapC.hidden = false; mapC.open = true;

  // ---- the big-key badge sits on the middle of its 2x2 door; the corner map has a dark panel under the map and its label
  const bk = M.doors.find(d => d.state === 'bigkey'); assert.equal(bk.dir, 'h'); M.floor = 2; at(45, 105); ms.tick(1);
  spy(() => ms.drawCryptFloor(0, 0));
  const cxd = (bk.x + 1) * 16, cyd = (bk.y + 1) * 16;
  assert(fills.some(f => f[0] === '#feae34' && f[1] === cxd - 8 && f[2] === cyd - 4 && f[3] === 16 && f[4] === 8), 'the badge is centred on the door\'s 2x2 footprint (' + cxd + ',' + cyd + ')');
  M.floor = 1; at(45, 45); spy(() => ms.drawCryptMini());
  const panel = fills.find(f => /^rgba\(24,20,37,0\.9/.test(String(f[0])));
  assert(panel, 'a dark backing panel'); const [, px, py, pw, ph] = panel;
  const label = texts.find(t => t[0] === 'B1'); assert(label, 'the floor label is drawn');
  assert(label[1] >= px && label[1] + 13 <= px + pw && label[2] >= py && label[2] <= py + ph, 'the label sits on the panel');
  const rooms = fills.filter(f => ['#3a4466', '#262b44', '#68386c'].includes(f[0]) && f[3] >= 10 && f[4] >= 4);
  assert(rooms.every(f => f[1] >= px && f[2] >= py && f[1] + f[3] <= px + pw && f[2] + f[4] <= py + ph), 'every room square lies inside the panel');
  const hero = fills.filter(f => f[0] === '#ffffff'); assert(hero.every(f => f[1] >= px && f[1] + f[3] <= px + pw));
  // ---- the corner map covers the top-left of every room (tile columns 0-4, rows 1-3): nothing a player must see or touch on B1 lies under it
  const hud = [], hidden = new Set(['torch', 'pot', 'rack', 'statue', 'bones', 'banner', 'pew', 'shelf']);   // decor only: blades, their alcoves and every mechanic stay in plain sight
  for (const f of M.furniture) { const r = room(f.room); if (r.floor !== 1 || hidden.has(f.kind)) continue; const lx = f.x - r.tx, ly = f.y - r.ty; if (lx <= 4 && ly >= 1 && ly <= 3) hud.push(f.kind + '@' + f.room + ' ' + lx + ',' + ly); }
  assert.equal(hud.length, 0, 'B1 objects hidden by the corner map: ' + hud.join('; '));
  // ---- decor variants are drawn: the ossuary's shelves hold skulls and the reliquary's urns and candles; bone piles are mixed
  { const seenAnims = (roomId, kind) => { const sh = ms.sheets['crypt_' + kind], orig = sh.draw, out = new Set(); sh.draw = function (a, ...r) { out.add(a); return orig.call(this, a, ...r); };
      try { at(room(roomId).tx + 15, room(roomId).ty + 8); ms.tick(2); ms.render(); } finally { sh.draw = orig; } return out; };
    const oss = seenAnims('ossuary', 'shelf'), rel = seenAnims('reliquary', 'shelf'), bones = seenAnims('ossuary', 'bones');
    assert(oss.has('skulls'), 'the ossuary shelves hold skulls: ' + [...oss]); assert(rel.has('urns') && rel.has('idle'), 'the reliquary shelves hold urns and candles: ' + [...rel]);
    assert(bones.has('b') || bones.has('c'), 'bone piles are not all the same stamp: ' + [...bones]); }
  ms.render();
  console.log('crypt b1 secrets ok: floor-aware falls, tablet read, roll/ember cracks with dust and count, Map reward, Compass marks, badge, map panel');
})().catch(e => { console.error(e); process.exit(1); });
