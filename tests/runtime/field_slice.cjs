// Field and arena, the default game (src/game/field.js, boss_patterns.js): calm fields of hand-placed packs in the
// meadow and the Woods (no waves, no clock, no XP), arenas that always start from the clean expedition kit and hand
// the field build back, falls that cost only the attempt, the gated order (King -> crypt -> lantern -> the Fallen
// Oak trail), pattern bosses with telegraphed hazards, the Warden's Oath riposte, halved shrine blessings, and an
// ?classic=1 that still plays the old blend.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  const levelUps = () => { while (g.state === 'levelup') ms.press('1'); };
  const fall = () => { p.inv = 0; p.roll = null; g.mods.revives = 0; g.mods.guardCd = 0; ms.hurtPlayer(999, null); };
  assert(ms.SLICE, 'field and arena is the default');

  // ---- the meadow field: a pack stands at home, mills about, wakes when the hero comes close; no waves, no clock
  const def = ms.FIELD_PACKS.meadow.find(d => d.id === 'green_w');
  ms.warp(def.x + 20, def.y); p.hp = p.maxHp = 40; ms.tick(2);
  const T0 = g.reg.meadow.T, pack = () => g.enemies.filter(e => e.pack === 'meadow:green_w');
  assert.equal(pack().length, def.kinds.length, 'the pack stands up as the hero nears');
  ms.tick(600);
  assert.equal(g.reg.meadow.T, T0, 'no nightfall clock in the field');
  assert(g.enemies.every(e => e.pack), 'nothing but packs: the wave spawner is off');
  assert(pack().every(e => !e.aggro && Math.hypot(e.x - e.home.x, e.y - e.home.y) < 70), 'unprovoked, they mill about home');
  ms.warp(def.x + 3, def.y); ms.tick(20);
  assert(pack().every(e => e.aggro), 'close by, the whole pack gives chase');
  const lv = g.level, kitWeapons = JSON.stringify(g.weapons);
  for (const e of pack()) ms.killEnemy(e);
  assert(!g.pickups.some(k => k.kind.startsWith('gem')), 'no gems in the field');
  ms.tick(2);
  assert.equal(g.field.packs['meadow:green_w'].state, 'cleared'); assert(g.pickups.some(k => k.kind === 'acorn'), 'a cleared pack drops acorns');
  assert.equal(g.level, lv);
  assert.equal(ms.enemyMinutes(), 0, 'field enemies never scale with expedition time');

  // ---- the crypt is sealed until the King falls
  const gate = g.map.gates.find(q => q.to === 'crypt');
  g.enemies = []; ms.warp(gate.tx, gate.ty + 3); ms.tick(2);
  assert(!gate.open, 'the stair is sealed'); walk('ArrowUp', () => g.regionKey === 'crypt', 120);
  assert.equal(g.regionKey, 'meadow', 'and cannot be entered');

  // ---- an arena always starts from the clean kit: levels gathered on the way never walk in
  ms.gainXp(400); levelUps(); g.weapons.lightning = 3;
  const fieldLevel = g.level; assert(fieldLevel > lv, 'a build gathered outside an arena');
  Object.assign(ms.META.story, { morrel: true, bossLead: true, rescue: true });
  g.enemies = []; ms.toStone(); ms.tick(2);
  assert.equal(g.arena?.kind, 'ring', 'waking the King seals the ring');
  assert.equal(g.level, lv, 'the arena starts at the kit level'); assert.equal(JSON.stringify(g.weapons), kitWeapons, 'with the kit weapons');
  p.x = g.arena.cx + 2000; ms.tick(1); assert(Math.abs(p.x - g.arena.cx) <= ms.FIELD.ring.rx, 'the barrier holds the hero');
  let sawSigil = false; for (let i = 0; i < 300; i++) { p.inv = 9; ms.tick(1); if (g.arena.sigils.length) sawSigil = true; }
  assert(sawSigil && g.enemies.some(e => e.arena), 'sigils first, then beasts');
  fall();
  assert.equal(g.arena, null); assert.equal(g.reg.meadow.state, 'sleep', 'a fall puts the King back to sleep'); assert(!g.ended);
  assert.equal(g.level, fieldLevel, 'and hands the field build back');

  // ---- the King's pattern fight: telegraphed hazards, phases, a full heart a hit
  g.enemies = []; ms.toStone(); ms.tick(2); g.arena.left = 0; ms.tick(1);
  for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  const king = g.enemies.find(e => e.boss); assert.equal(king?.type, 'king_shroomp', 'the King stands after the summoning');
  let sawHazard = false; for (let i = 0; i < 60 * 8; i++) { p.inv = 9; ms.tick(1); if (g.hazards?.length) sawHazard = true; }
  assert(king.pat && sawHazard, 'the King fights in telegraphed patterns'); assert(g.hazards.every(h => h.dmg === 2 || h.dmg === 0), 'a telegraphed hit costs a full heart'); assert.equal(king.dmg, king.rush > 0 ? 2 : 1, 'his body only half a heart unless he is attacking');
  king.hp = king.maxHp * 0.5; ms.tick(2); assert.equal(king.pat.phase, 2, 'below two thirds he turns to phase 2');
  ms.killEnemy(king); ms.tick(2); g.choiceAt = 0;
  assert.equal(g.reg.meadow.state, 'cleared'); assert.equal(g.arena, null, 'the ring opens'); assert.equal(g.level, fieldLevel);
  assert(ms.kingFallen());

  // ---- into the crypt (now open): an arena from the kit; the lantern; the Warden's Oath instead of a heart
  g.gateCooldown = 0; g.enemies = []; ms.warp(gate.tx, gate.ty + 3); ms.tick(1);
  walk('ArrowUp', () => g.regionKey === 'crypt');
  assert.equal(g.regionKey, 'crypt'); assert.equal(g.arena?.kind, 'crypt'); assert.equal(g.level, lv, 'the crypt starts from the kit too');
  const chest = g.map.furniture.find(f => f.kind === 'chest');
  chest.hidden = false; p.x = (chest.x + 0.5) * 16; p.y = (chest.y + 1) * 16 + 4; g.map.room = ms.cryptRoomAt(p.x, p.y + 4); ms.tick(2);
  assert.equal(g.state, 'itemget'); assert(ms.META.story.emberLantern, 'the armory holds the lantern'); ms.tick(70); ms.press('Enter');
  const warden = g.map.rooms.find(r => r.id === 'warden'), maxBefore = p.maxHp;
  p.x = warden.x + warden.w / 2; p.y = warden.y + warden.h / 2 + 40; g.map.room = warden;
  const knight = ms.spawnBoss('bone_knight', warden.x + warden.w / 2, warden.y + warden.h / 2, false);
  for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  for (let i = 0; i < 60 * 6; i++) { p.inv = 9; ms.tick(1); }
  assert(knight.pat && knight.pat.state, 'the Warden fights in patterns');
  ms.killEnemy(knight);
  const oath = g.pickups.find(k => k.kind === 'warden_oath'); assert(oath, 'the Warden leaves his Oath');
  assert(!g.pickups.some(k => k.kind === 'crypt_heart'), 'not a Heart Container');
  p.x = oath.x; p.y = oath.y + 6; ms.tick(3);
  assert(ms.META.story.wardenOath); assert.equal(p.maxHp, maxBefore, 'no extra heart'); ms.tick(70); ms.press('Enter');

  // ---- the riposte: a hit slipped in a roll's opening strikes back
  const foe = ms.spawnEnemy('skeleton', p.x + 20, p.y); foe.hp = foe.maxHp = 500;
  p.inv = 0; p.roll = { t: 0.05, dx: 1, dy: 0, dodged: false, dust: 0 };
  ms.hurtPlayer(2, foe.x, foe.y);
  assert(foe.hp < 500, 'the riposte lands'); assert(p.roll.riposte, 'once per roll');
  const hp1 = foe.hp; ms.hurtPlayer(2, foe.x, foe.y); assert.equal(foe.hp, hp1, 'not twice');
  p.roll = null;

  // ---- a fall in the crypt: wake at the arrival of the floor you fell on (the Warden's Hall is B2: the landing), the crypt remembered, expedition and permanent gear intact (crypt_floors.cjs has the detail)
  assert.equal(g.map.room.id, 'warden'); g.map.floor = 1;   // even with a stale floor the room says which floor it is
  fall();
  assert.equal(g.regionKey, 'crypt', 'a fall stays in the crypt'); assert.equal(g.map.room.id, 'landing', 'at the B2 landing, not the B1 stair hall'); assert.equal(g.map.floor, 2); assert.equal(g.state, 'play'); assert(!g.ended);
  assert(g.maps.crypt, 'the crypt is not torn down'); assert.equal(g.arena?.kind, 'crypt', 'with a clean arena kit again');
  ms.travelGate(g.map.gates.find(q => q.to === 'meadow'));
  assert.equal(g.regionKey, 'meadow', 'back on the river bank by the stair'); assert.equal(g.level, fieldLevel, 'the field build is handed back'); assert.equal(g.arena, null);

  // ---- the lantern burns the thorn wall on the Fallen Oak trail, for good
  const wall = g.map.brambles.filter(b => b.pocket === 'trail');
  assert(wall.length && wall.every(b => g.map.solid[b.ty * g.map.tw + b.tx] === 1), 'thorns wall the trail');
  const mid = wall[3]; g.enemies = []; p.x = mid.x + 26; p.y = mid.y; p.face = { x: -1, y: 0 }; g.emberCd = 0;
  assert(ms.throwEmber()); ms.tick(240);
  assert(wall.every(b => b.ash), 'the fire runs the whole wall'); assert(ms.META.story.ember_trail, 'and the trail stays open');
  // the glade caches are banked once
  const br = g.map.brambles.filter(b => b.pocket === 'hayloft'), low = br.reduce((a, b) => b.ty > a.ty ? b : a);
  p.x = low.x; p.y = low.y + 26; p.face = { x: 0, y: -1 }; g.emberCd = 0; ms.throwEmber(); ms.tick(90);
  const cache = g.map.caches.find(c => c.id === 'hayloft'), bank = ms.META.acorns;
  p.x = cache.x; p.y = cache.y + 4; ms.tick(2);
  assert.equal(ms.META.acorns, bank + 25); ms.tick(70); ms.press('Enter');

  // ---- next expedition: the trail stays open, glades regrow, no heart; the Woods are field too
  ms.ward(); const g2 = ms.G;
  assert(g2.map.brambles.filter(b => b.pocket === 'trail').every(b => b.ash && g2.map.solid[b.ty * g2.map.tw + b.tx] === 0), 'next expedition the trail is still open');
  assert(g2.map.brambles.filter(b => b.pocket === 'hayloft').every(b => !b.ash), 'glade brambles regrow');
  assert.equal(g2.player.maxHp, ms.HEROES[g2.heroKey].hp, 'no Heart Container in the slice');
  ms.warp(88, 50); ms.tick(2);
  ms.travelGate(Object.assign({}, g2.map.gates.find(q => q.to === 'woods'), { open: true }));
  assert.equal(g2.regionKey, 'woods');
  g2.player.hp = g2.player.maxHp = 40; ms.tick(600);
  assert(ms.fieldOn(), 'the Woods are field'); assert(g2.enemies.every(e => e.pack), 'packs only, no waves in the Woods');

  // ---- the Woods' defence fights are arenas: kit build, a fall resets the fight, not the expedition
  const W = g2.map; g2.enemies = []; W.campState = 'fighting'; W.campKills = 0;
  for (let i = 0; i < 6; i++) { const e = ms.spawnEnemy('ww_briarling', g2.player.x + 200, g2.player.y); e.campGuard = true; }
  ms.tick(2); assert.equal(g2.arena?.kind, 'camp', 'the camp defence is an arena');
  g2.player.inv = 0; g2.player.roll = null; g2.mods.revives = 0; g2.mods.guardCd = 0; ms.hurtPlayer(999, null);
  assert.equal(g2.arena, null); assert.equal(W.campState, 'idle', 'a fall resets the fight'); assert(!g2.ended);
  assert(!g2.enemies.some(e => e.campGuard));

  // ---- the Warden's charge: rolled through, it cannot hit again; the King's body cannot touch you mid-leap
  const z = await load({ search: '?dbg=1' }), zg = z.G, zp = zg.player;
  zg.reg.meadow.state = 'cleared'; z.travelGate(zg.map.gates.find(q => q.to === 'crypt'));
  const wr = zg.map.rooms.find(r => r.id === 'warden'); zg.map.room = wr; zp.x = wr.x + wr.w / 2; zp.y = wr.y + wr.h / 2 + 60;
  const wk = z.spawnBoss('bone_knight', wr.x + wr.w / 2, wr.y + wr.h / 2 - 20, false);
  for (let i = 0; i < 600 && zg.bossIntro; i++) z.tick(1);
  z.tick(1); wk.pat.state = 'chargeWind'; wk.pat.aim = { x: 0, y: 1 }; wk.pat.t = 0; z.tick(1);
  assert.equal(wk.pat.state, 'charge');
  zp.roll = { t: 0.02, dx: 1, dy: 0, dodged: false, dust: 0 }; zp.x = wk.x; zp.y = wk.y + 20; z.tick(1);
  assert(wk.pat.passed && wk.air, 'a roll inside his reach lets the charge pass');
  zp.roll = null; zp.inv = 0; const hp0 = zp.hp; zp.x = wk.x; zp.y = wk.y + 2; z.tick(1);
  assert.equal(zp.hp, hp0, 'a passed charge does not hit');

  // ---- a shrine revive is once an expedition, not once an arena
  const rv = await load({ search: '?dbg=1', storage: new Map([['meadow_file_1', JSON.stringify({ book: { version: 1 }, stats: { revive: 1 } })]]) });
  const rg = rv.G, rp = rg.player; rv.warp(88, 60); rv.tick(1);
  assert.equal(rg.mods.revives, 1);
  rp.inv = 0; rg.mods.guardCd = 0; rv.hurtPlayer(999, null); assert.equal(rg.state, 'play', 'the revive saves you once');
  assert.equal(rg.mods.revives, 0);
  Object.assign(rv.META.story, { morrel: true, bossLead: true, rescue: true }); rg.enemies = []; rv.toStone(); rv.tick(2);
  assert.equal(rg.arena?.kind, 'ring'); assert.equal(rg.mods.revives, 0, 'an arena does not hand a spent revive back');

  // ---- shrine blessings count half in the slice
  const save = () => new Map([['meadow_file_1', JSON.stringify({ book: { version: 1 }, stats: { might: 2 } })]]);
  const s = await load({ search: '?dbg=1', storage: save() }), c = await load({ storage: save(), classic: true });
  const base = ms.HEROES.pip.dmgMul;
  assert(Math.abs(s.G.mods.dmg - base * (1 + 2 * 0.08 * 0.5)) < 1e-9, 'slice: half Might ' + s.G.mods.dmg);
  assert(Math.abs(c.G.mods.dmg - base * (1 + 2 * 0.08)) < 1e-9, 'classic: full Might ' + c.G.mods.dmg);

  // ---- ?classic=1 still plays the old blend: waves come, the clock runs
  const plain = await load({ classic: true }), q = plain.G;
  assert(!plain.SLICE);
  plain.warp(88, 60); q.player.hp = q.player.maxHp = 60; plain.tick(600);
  assert(q.enemies.length > 0 && q.enemies.every(e => !e.pack), 'waves spawn as before');
  console.log('field slice ok: packs, clean kits, gated crypt, pattern King and Warden, Oath, trail, Woods field, shrine');
})().catch(e => { console.error(e); process.exit(1); });
