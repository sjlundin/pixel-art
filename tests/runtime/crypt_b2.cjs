// The Drowned Vaults' own rules (docs/features/CRYPT_DEPTHS.md, B2): the Lightless Vault's darkness and stay-lit braziers,
// the sluice lever and the drain that waits for the hero and falls toward the grate, the Sinking Gallery's slabs (shake,
// drop, fall, one heart, back on solid ground, the slab returns, a roll crosses a gap), the Forgotten Spring's one blessing,
// and the Gravekeeper's patterns (slam close, skulls far, the buried once below half). Real keys walk and roll.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  g.reg.meadow.state = 'cleared'; ms.tick(1); ms.travelGate(g.map.gates.find(q => q.to === 'crypt'));
  const M = g.map, room = id => M.rooms.find(r => r.id === id), furn = (kind, extra = () => true) => M.furniture.find(f => f.kind === kind && extra(f));
  const at = (tx, ty) => { p.x = tx * 16 + 8; p.y = ty * 16 + 8; p.roll = null; p.rollCd = 0; ms.cryptSetRoom(ms.cryptRoomAt(p.x, p.y + 4)); g.enemies = []; g.roomShift = null; };
  const solidAt = (x, y) => M.solid[y * M.tw + x];
  assert(ms.SLICE); ms.META.story.emberLantern = true; p.hp = p.maxHp = 8; g.mods.guardCd = 0; g.mods.revives = 0;

  // ---- B2 is dressed: cold lamps not torches (the Warden's Hall keeps its fire), moss, rubble, the spring's crystals
  const kinds = id => new Set(M.furniture.filter(f => f.room === id).map(f => f.kind));
  for (const id of ['landing', 'cistern', 'gallery', 'pit']) { assert(kinds(id).has('lamp') && !kinds(id).has('torch'), id + ' is lit by drowned lamps'); assert(kinds(id).has('vine'), id + ' carries moss'); }
  assert(kinds('warden').has('torch') && !kinds('warden').has('lamp')); assert(!kinds('vault').has('lamp') && !kinds('vault').has('torch'), 'the vault has no light of its own');
  assert.equal(M.furniture.filter(f => f.kind === 'crystal' && f.room === 'spring').length, 6);
  for (const f of M.furniture) if (f.kind === 'lamp' || f.kind === 'vine') assert.equal(M.get(f.x, f.y), 'B', f.kind + ' hangs on a wall');

  // ---- the Lightless Vault: near black, the hero's light halved; braziers stay lit; the dark wakes nothing far away
  const vault = room('vault'), landing = room('landing');
  at(landing.tx + 15, landing.ty + 8); const open = ms.cryptGloom();
  at(vault.tx + 22, vault.ty + 10); ms.tick(2); const dark = ms.cryptGloom();
  assert(ms.cryptRoomDark(vault) && !ms.cryptRoomDark(landing)); assert(dark.a > 0.9 && open.a < 0.7, 'the vault is far darker than the rest of B2');
  assert.equal(dark.hero, open.hero / 2, 'the hero\'s own light is half as wide'); assert(open.g > open.r, 'the vaults\' gloom is green, not violet');
  const farGhost = M.spawns.find(s => s.room === 'vault' && s.x === vault.tx + 3); assert(!farGhost.spawned, 'a ghost across the room sleeps on');
  const br = furn('brazier', f => f.room === 'vault' && f.x === vault.tx + 24);
  ms.cryptHit(br.x * 16 + 8, br.y * 16 + 8, 4, 'sword'); assert(!br.lit, 'a blade does not light it'); ms.cryptHit(br.x * 16 + 8, br.y * 16 + 8, 4, 'fire'); assert(br.lit);
  ms.tick(60 * 15); assert(br.lit, 'a vault brazier never burns out');
  g.enemies = []; M.keys = 1; at(vault.tx + 26, vault.ty + 9); walk('ArrowRight', () => M.room.id === 'cistern' && !g.roomShift, 900); assert.equal(M.room.id, 'cistern'); at(vault.tx + 22, vault.ty + 10); assert(br.lit, 'and it is still lit when you come back');

  // ---- the lever opens the sluice; the water waits for the hero, then falls from the walls toward the grate
  const lever = furn('lever'), cis = room('cistern'), south = M.doors.find(d => d.id === 'cistern-pit'), grate = furn('grate');
  ms.cryptHit(lever.x * 16 + 8, lever.y * 16 + 8, 4, 'fire'); assert(!lever.pulled, 'fire does not pull a lever');
  ms.cryptHit(lever.x * 16 + 8, lever.y * 16 + 8, 4, 'sword'); assert(lever.pulled && M.drained && M.drain);
  ms.tick(120); assert.equal(solidAt(south.x, south.y - 2), 1, 'nothing drains unseen'); assert.equal(M.get(cis.tx + 2, cis.ty + 14), '~');
  at(cis.tx + 15, cis.ty + 5); ms.tick(50);
  assert.equal(M.get(cis.tx + 1, cis.ty + 15), 'W', 'the far corner is dry first'); assert.equal(M.get(grate.x - 1, grate.y), '~', 'the water by the grate is still deep');
  assert(M.lowWater.size > 0, 'a band of shallow water stands between them'); for (const i of M.lowWater) assert.equal(M.solid[i], 1, 'shallow water still stops the hero');
  let n = 0; while (M.drain && n++ < 600) ms.tick(1);
  assert(!M.drain && !M.lowWater); assert.equal(solidAt(south.x, south.y - 2), 0); assert.equal(ms.cryptDrain(), false, 'it drains once');
  for (let y = cis.ty; y < cis.ty + cis.th; y++) for (let x = cis.tx; x < cis.tx + cis.tw; x++) assert.notEqual(M.get(x, y), '~', 'no deep water is left');

  // ---- the Sinking Gallery
  const gal = room('gallery'), tile = (lx, ly) => M.get(gal.tx + lx, gal.ty + ly);
  at(gal.tx + 3, gal.ty + 8); ms.tick(2); assert.deepEqual(M.safe && [Math.floor(M.safe.x / 16), Math.floor(M.safe.y / 16)], [gal.tx + 3, gal.ty + 8], 'solid ground is remembered');
  p.inv = 0; p.x = (gal.tx + 6) * 16 + 8; ms.tick(1); const hp = p.hp;
  assert(M.crumble.get((gal.ty + 8) * M.tw + gal.tx + 6) > 0, 'the first step starts the slab shaking'); assert.equal(tile(6, 8), 'x', 'the tell comes before the drop');
  ms.tick(Math.round(ms.PIT.shake * 60) - 6); assert.equal(tile(6, 8), 'x'); ms.tick(10); assert.equal(tile(6, 8), 'O', 'it drops after the shake'); assert(g.pitFall, 'and takes the hero with it');
  ms.tick(Math.round(ms.PIT.fall * 60) + 4); assert(!g.pitFall); assert.equal(p.hp, hp - ms.PIT.hurt, 'a fall costs one heart');
  assert.equal(M.get(Math.floor(p.x / 16), Math.floor((p.y + 5) / 16)), 'D', 'the hero stands on solid ground again'); assert(p.inv > 0, 'with a moment of grace');
  ms.tick(Math.round(ms.PIT.gone * 60) + 10); assert.equal(tile(6, 8), 'x', 'the slab comes back, so nobody is stranded');
  // a roll carries the hero over a missing slab: the fall is judged where the roll ends
  for (const ly of [8, 9]) { const i = (gal.ty + ly) * M.tw + gal.tx + 5; M.pits.set(i, { s: 'gone', t: 4 }); M.cells[gal.ty + ly][gal.tx + 5] = 'O'; }
  at(gal.tx + 4, gal.ty + 8); p.inv = 0; p.face = { x: 1, y: 0 }; const hp2 = p.hp; key('keydown', 'ArrowRight'); ms.tick(1); key('keydown', 'Shift'); ms.tick(2); assert(p.roll, 'rolling');
  let fell = false; for (let i = 0; i < 12; i++) { ms.tick(1); if (g.pitFall) fell = true; } key('keyup', 'Shift');
  assert(!fell && p.hp === hp2, 'the roll clears the one-tile gap'); assert(p.x > (gal.tx + 6) * 16, 'and lands beyond it'); key('keyup', 'ArrowRight');
  // leaving puts every slab back
  at(gal.tx + 3, gal.ty + 8); g.pitFall = null; walk('ArrowLeft', () => M.room.id === 'cistern' && !g.roomShift, 600); assert.equal(M.room.id, 'cistern');
  assert.equal(M.pits.size, 0); for (let ly = 8; ly <= 9; ly++) for (let lx = 5; lx <= 12; lx++) assert.equal(tile(lx, ly), 'x', 'the causeway is whole again');

  // ---- the Forgotten Spring: waits for a hurt hero, heals fully, once
  const sp = M.spring; ms.cryptBreakSecret(M.doors.find(d => d.id === 'spring-gallery'));
  p.hp = p.maxHp; at(sp.x + 1, sp.y + 1); p.y -= 12; p.x -= 8; ms.tick(3); assert(!sp.used, 'a whole hero does not spend it');
  p.hp = 1; ms.tick(2); assert(sp.used && p.hp === p.maxHp, 'a hurt one is made whole'); p.hp = 1; ms.tick(30); assert.equal(p.hp, 1, 'once an expedition');
  ms.cryptFall(); assert(sp.used, 'a fall does not refill it'); p.hp = p.maxHp;

  // ---- the Gravekeeper
  assert.equal(ms.ETYPES.gravekeeper.boss, true); assert(ms.BOSS_PAT.hp.gravekeeper > 0);
  const pit = room('pit'); at(south.x, south.y - 1); p.inv = 1e9; walk('ArrowDown', () => M.room === pit && !g.roomShift, 600);
  for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
  const gk = g.enemies.find(e => e.boss); assert(gk, 'the pit\'s guardian is up');
  if (gk.type === 'gravekeeper') {   // (a build without his sheet lets the Bone Knight stand in)
    n = 0; while (!M.skulls.length && n++ < 600) { p.x = pit.x + 60; p.y = pit.y + 60; ms.tick(1); }
    assert.equal(M.skulls.length, 3, 'three skulls in phase one'); const circles = g.hazards.filter(h => h.kind === 'circle');
    assert.equal(circles.length, 3, 'each with its landing circle the moment it is thrown'); assert(circles.every(h => h.delay >= 0.8), 'and most of a second to leave it');
    assert(M.skulls.every(s => circles.some(h => h.x === s.x1 && h.y === s.y1)), 'a skull lands where its circle is');
    ms.tick(120); assert.equal(M.skulls.length, 0); g.hazards = [];
    gk.pat.state = 'walk'; gk.pat.t = 0; p.x = gk.x - 30; p.y = gk.y + 4; n = 0; while (gk.pat.state !== 'slam' && n++ < 120) ms.tick(1);
    assert.equal(gk.pat.state, 'slam'); const slam = g.hazards.find(h => h.kind === 'circle'); assert(slam && slam.r === ms.GRAVEKEEPER.slamR && slam.delay >= 0.5, 'the slam fills a circle first');
    assert(Math.hypot(slam.x - p.x, slam.y - (p.y + 4)) < slam.r, 'aimed at the hero');
    p.inv = 0; p.hp = p.maxHp; ms.tick(Math.round(slam.delay * 60) + 3); assert.equal(p.hp, p.maxHp - 2, 'standing in it costs a full heart'); p.inv = 1e9;
    assert.equal(g.enemies.filter(e => e.type === 'skeleton').length, 0); gk.hp = Math.floor(gk.maxHp * 0.49); ms.tick(3);
    assert.equal(g.enemies.filter(e => e.type === 'skeleton').length, 3, 'below half he calls three skeletons'); ms.tick(600);
    assert(g.enemies.filter(e => e.type === 'skeleton').length <= 3, 'only once');
  }
  ms.killEnemy(gk); assert(!furn('bigchest').hidden, 'his fall raises the big chest'); assert.equal(pit.trial.state, 'done');
  ms.render();
  console.log('PASS: the Drowned Vaults: dressing, darkness, the drain, the sinking floor, the spring and the Gravekeeper');
})().catch(e => { console.error(e); process.exitCode = 1; });
