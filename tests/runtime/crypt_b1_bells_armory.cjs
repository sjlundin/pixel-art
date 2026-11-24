// The Bell Hall and the Armory (src/game/crypt_pegs.js, crypt_traps.js, B1 of the Sunken Crypt), driven by real key events.
// Bell Hall: the skeleton pack wakes on entry; an orb flips the pegs on a sword, a roll or a flying weapon; a peg never rises
// under the hero or a walking enemy; two flips walk the hero from the west door to the chest and its small key.
// Armory: eight blades; a blade glints 0.25 s only when the hero is on its axis with a clear line, slides fast, creeps back,
// costs two on contact and not at all in the alcove or off its lane; the route to the dais is a zig-zag and no way through
// avoids every lane.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); return i; };
  const roll = k => { key('keydown', k); ms.tick(1); key('keydown', 'Shift'); ms.tick(14); key('keyup', 'Shift'); key('keyup', k); ms.tick(30); };
  const room = id => g.map.rooms.find(r => r.id === id), furn = (kind, extra = () => true) => g.map.furniture.find(f => f.kind === kind && extra(f));
  const at = (tx, ty, dx = 8, dy = 4) => { p.x = tx * 16 + dx; p.y = ty * 16 + dy; p.roll = null; p.rollCd = 0; g.enemies = []; g.map.room = ms.cryptRoomAt(p.x, p.y + 4); };   // feet in the middle of the tile
  const solidAt = (x, y) => g.map.solid[y * g.map.tw + x];
  assert(ms.SLICE, 'the default game');
  g.reg.meadow.state = 'cleared'; ms.tick(1);
  ms.travelGate(g.map.gates.find(q => q.to === 'crypt'));
  assert.equal(g.regionKey, 'crypt'); p.hp = p.maxHp = 60; g.spawnT = 1e9; g.mods.guardCd = 0; g.mods.revives = 0;
  const M = g.map;
  for (const r of M.rooms) r.seen = true;

  // ================================================================ THE BELL HALL
  const bells = room('bells'), pack = () => g.enemies.filter(e => e.crypt && e.type === 'skeleton' && !e.dead);
  const pegs = M.furniture.filter(f => f.kind === 'peg'), orbs = M.furniture.filter(f => f.kind === 'orb').sort((a, b) => a.x - b.x);
  const reds = pegs.filter(f => f.colour === 'red'), blues = pegs.filter(f => f.colour === 'blue');
  assert.equal(orbs.length, 2); assert.equal(reds.length, 6); assert.equal(blues.length, 12);
  const colUp = col => pegs.filter(f => f.x === bells.tx + col).every(f => solidAt(f.x, f.y) === 1), colDown = col => pegs.filter(f => f.x === bells.tx + col).every(f => solidAt(f.x, f.y) === 0);
  assert(colDown(6) && colUp(13) && colDown(20), 'blue, red, blue: the middle gate stands, the outer two lie flat');
  M.keys = 0; M.room = room('chapel');
  at(57, 8); walk('ArrowRight', () => M.room === bells && !g.roomShift, 400);
  assert.equal(M.room, bells, 'the chapel\'s east door leads into the Bell Hall'); assert.equal(pack().length, 3, 'three skeletons wake as the hero enters');
  assert(pack().every(e => e.x >= bells.x && e.x < bells.x + bells.w), 'all inside the hall');
  for (const e of pack()) ms.killEnemy(e); ms.tick(2); assert.equal(pack().length, 0);

  // the hero's own sword, untouched: standing under the orb facing it, the auto-swing alone flips the pegs
  const [o1, o2] = orbs;
  at(o1.x, o1.y + 1, 8, 4); p.face = { x: 0, y: -1 };
  for (let i = 0; i < 60 && !g.map.groups.bells?.colour; i++) ms.tick(1);
  assert.equal(g.map.groups.bells.colour, 'blue', 'the sweep of the sword strikes the orb: blue rises'); assert(colUp(6) && colDown(13), 'the pegs followed');
  g.weapons = {}; g.projectiles = []; ms.tick(60);   // from here the tests hit with what they name
  ms.cutAt(o1.x * 16 + 8, o1.y * 16 + 8, 7, 'whip'); assert(colDown(6) && colUp(13), 'and back to red'); ms.tick(40);

  // the walls of red are real: a hero walking east along row 9 reaches the open blue gate and stops at the red one
  at(bells.tx + 5, 9); walk('ArrowRight', () => false, 140);
  assert(p.x > (bells.tx + 7) * 16 && p.x < (bells.tx + 13) * 16, 'through the open blue gate, stopped by the raised red one');

  // roll into the first orb from below (real input): red lowers, blue rises, the pack-free gate opens
  at(o1.x, o1.y + 1, 8, 2); p.face = { x: 0, y: -1 }; ms.tick(2);
  roll('ArrowUp');
  assert(colUp(6) && colDown(13) && colUp(20), 'a roll into the orb flips every peg: blue rises, red lowers');
  assert(furn('orb').flash > 0 || g.map.groups.bells.colour === 'blue', 'the orb answers');
  // the sword's own sweep keeps calling cryptHit while it is live: one flip per swing, not a flutter
  ms.tick(40); const oc = [o1.x * 16 + 8, o1.y * 16 + 8, 7];
  ms.cutAt(...oc, 'sword'); ms.cutAt(...oc, 'sword'); ms.cutAt(...oc, 'sword');
  assert(colDown(6) && colUp(13) && colDown(20), 'three frames of one sweep flip it once (blue back down)');
  ms.tick(40); ms.cutAt(o1.x * 16 + 8, o1.y * 16 + 8, 7, 'whip');
  assert(colUp(6) && colDown(13), 'a whip flips it'); ms.tick(40);

  // a flying weapon hits an orb: a fireball shot north from below
  const knife = (x, y, vx, vy) => { const pr = { type: 'fireball', x, y, vx, vy, dmg: 2, t: 0, hits: {}, life: 2, source: null, elem: 'fire', rot: 0, trail: [{ x, y }], trailT: 0 }; g.projectiles.push(pr); return pr; };
  const before = g.map.groups.bells.colour; knife(o2.x * 16 + 8, o2.y * 16 + 8 + 50, 0, -220); ms.tick(30);
  assert.notEqual(g.map.groups.bells.colour, before, 'a flying weapon strikes the orb');
  ms.tick(40); g.projectiles = [];
  // a weapon that flies past (no contact) does nothing
  const c1 = g.map.groups.bells.colour; knife(o2.x * 16 + 8 - 60, o2.y * 16 + 8 + 50, 200, 0); ms.tick(30); assert.equal(g.map.groups.bells.colour, c1, 'a miss changes nothing'); g.projectiles = [];

  // never onto the hero: stand on a lowered peg, hit the orb, and the flip is refused whole
  const now = () => g.map.groups.bells.colour, lowered = () => (now() === 'blue' ? reds : blues);
  const target = lowered()[0];
  at(target.x, target.y); ms.tick(40); const was = now(), upBefore = pegs.map(f => f.up);
  ms.cutAt(o1.x * 16 + 8, o1.y * 16 + 8, 7, 'sword');
  assert.equal(now(), was, 'a peg refuses to rise under the hero'); assert.deepEqual(pegs.map(f => f.up), upBefore, 'nothing moved at all');
  assert.equal(solidAt(target.x, target.y), 0, 'and the hero\'s tile stays open');
  assert(g.map.groups.bells.refused > 0, 'the orb shows its refusal');
  // not onto a walking enemy either
  at(o1.x, o1.y + 2); ms.tick(40);
  const sk = ms.spawnEnemy('skeleton', target.x * 16 + 8, target.y * 16 + 8); sk.x = target.x * 16 + 8; sk.y = target.y * 16 + 8; sk.crypt = true; sk.speed = 0;
  ms.cutAt(o1.x * 16 + 8, o1.y * 16 + 8, 7, 'sword');
  assert.equal(now(), was, 'nor under a walking enemy'); assert.equal(solidAt(target.x, target.y), 0);
  ms.killEnemy(sk); ms.tick(40); g.enemies = [];
  ms.cutAt(o1.x * 16 + 8, o1.y * 16 + 8, 7, 'sword'); assert.notEqual(now(), was, 'with the way clear it flips');

  // the whole route, by real walking: west door -> orb 1 -> red gate -> orb 2 -> blue gate -> chest -> small key 2
  M.groups.bells.colour = 'red'; M.groups.bells.cd = 0;   // the hall as it first stood
  for (const f of pegs) { f.up = f.colour === 'red'; M.solid[f.y * M.tw + f.x] = f.up ? 1 : 0; } ms.markSolidDirty();
  at(bells.tx + 2, 9); walk('ArrowRight', () => p.x > (bells.tx + 8) * 16, 200);
  assert(p.x > (bells.tx + 8) * 16, 'the first gate lies flat');
  at(o1.x, o1.y + 1, 8, 2); roll('ArrowUp'); assert(colUp(6) && colDown(13), 'orb one: red open');
  at(bells.tx + 11, 9); walk('ArrowRight', () => p.x > (bells.tx + 15) * 16, 200);
  assert(p.x > (bells.tx + 15) * 16, 'through the red gate into the third compartment');
  at(o2.x, o2.y + 1, 8, 2); roll('ArrowUp'); assert(colDown(20) && colUp(13), 'orb two: blue open again');
  assert.equal(M.keys, 0); const chest = furn('chest', f => f.room === 'bells'); assert(chest && !chest.open && chest.contents === 'key');
  at(bells.tx + 18, chest.y); walk('ArrowRight', () => chest.open, 240);
  assert(chest.open, 'walking into the chest opens it'); assert.equal(M.keys, 1, 'it holds the second small key'); assert(g.itemGet && /SMALL KEY/.test(g.itemGet.title));
  ms.tick(70); key('keydown', 'Enter'); key('keyup', 'Enter'); assert.equal(g.state, 'play');
  ms.render();

  // ================================================================ THE ARMORY
  const armory = room('armory'), blades = M.furniture.filter(f => f.kind === 'blade');
  assert.equal(blades.length, 8, 'eight blades');
  const bl = (x, y) => blades.find(f => f.x === armory.tx + x && f.y === armory.ty + y);
  const A = (x, y) => [armory.tx + x, armory.ty + y];
  M.room = bells; at(...A(1, 8)); ms.tick(2);
  // enter by the west door, on foot
  at(armory.tx - 2, armory.ty + 8); walk('ArrowRight', () => M.room === armory && !g.roomShift, 400);
  assert.equal(M.room, armory); assert(blades.every(f => f.bs === 'rest' && f.bx === (f.x + 0.5) * 16 && f.by === (f.y + 0.5) * 16), 'every blade rests in its alcove');
  // lanes: each ends at the first wall and never carries a blade through a doorway
  const doorSet = M.doorTiles;
  for (const f of blades) {
    const where = (f.x - armory.tx) + ',' + (f.y - armory.ty);
    assert(f.lane.n >= 3 && f.lane.n <= 14, 'lane length ' + f.lane.n + ' at ' + where);
    for (let n = 1; n <= f.lane.n; n++) assert(!doorSet.has((f.y + f.dv[1] * n) * M.tw + f.x + f.dv[0] * n), 'a lane never runs through a doorway');
    const bx = f.x + f.dv[0] * (f.lane.n + 1), by = f.y + f.dv[1] * (f.lane.n + 1);
    assert(solidAt(bx, by) || M.get(bx, by) === 'B' || doorSet.has(by * M.tw + bx), 'the lane at ' + where + ' ends at a wall');
  }
  const b6 = bl(6, 2); assert(b6, 'the first blade stands clear of the corner map (local column 6)'); assert.equal(b6.lane.n, 12, 'the north blade of lane one runs the whole lane down to the rack');
  for (const f of blades) assert(f.x - armory.tx > 4 || f.y - armory.ty > 3, 'no blade or alcove under the corner map');

  // a hero off every axis is left alone: the glint needs the line
  at(...A(4, 6)); ms.tick(90); assert(blades.every(f => f.bs === 'rest'), 'no blade sees a hero standing off every line');
  // every blade sees the hero on its own lane, three tiles from its alcove, and glints; none glints at a hero behind its back
  const settle = () => { p.inv = 99; at(...A(4, 6)); for (let i = 0; i < 900 && blades.some(f => f.bs !== 'rest'); i++) ms.tick(1); ms.tick(50); };
  for (const f of blades) {
    const where = (f.x - armory.tx) + ',' + (f.y - armory.ty);
    settle(); at(f.x + f.dv[0] * 3, f.y + f.dv[1] * 3); let saw = false;
    for (let i = 0; i < 70 && !saw; i++) { ms.tick(1); saw = f.bs === 'glint'; }
    assert(saw, 'the blade at ' + where + ' (' + f.dir + ') glints for a hero in its lane');
  }
  settle();
  // a wall between them: no glint
  { const b = bl(6, 2); at(...A(6, 13)); const wx = armory.tx + 6, wy = armory.ty + 8; M.solid[wy * M.tw + wx] = 1; ms.markSolidDirty(); ms.tick(90); assert.equal(b.bs, 'rest', 'a wall in the lane: no glint');
    M.solid[wy * M.tw + wx] = 0; ms.markSolidDirty(); settle(); }
  // every crossing and every lane is under a line: no route from the west door to the dais keeps off all of them
  const W = M.tw, bfs = (sx, sy, tx, ty, avoid = new Set()) => {
    const prev = new Map([[sy * W + sx, -1]]), q = [[sx, sy]];
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i]; if (x === tx && y === ty) break;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (prev.has(k) || M.solid[k] || M.get(nx, ny) === 'B' || avoid.has(k)) continue; prev.set(k, y * W + x); q.push([nx, ny]); }
    }
    if (!prev.has(ty * W + tx)) return null;
    const out = []; for (let k = ty * W + tx; k !== undefined && k !== -1; k = prev.get(k)) out.push(k); return out.reverse();
  };
  const dais = furn('chest', f => f.room === 'armory'), [sx, sy] = A(1, 8), path = bfs(sx, sy, dais.x - 1, dais.y);
  assert(path && path.length >= 40, 'a long way round: ' + (path && path.length) + ' steps for a ' + (dais.x - 1 - sx) + '-tile hop');
  const covered = new Set(); for (const f of blades) for (let n = 1; n <= f.lane.n; n++) covered.add((f.y + f.dv[1] * n) * W + f.x + f.dv[0] * n);
  assert.equal(bfs(sx, sy, dais.x - 1, dais.y, covered), null, 'no way to the dais keeps out of every blade lane');
  const inLane = path.filter(k => covered.has(k)).length; assert(inLane >= 8, 'the shortest walk spends ' + inLane + ' of its steps in a lane');
  let turns = 0, last = null; for (let i = 1; i < path.length; i++) { const dir = Math.abs(path[i] - path[i - 1]) === 1 ? 'h' : 'v'; if (last && dir !== last && (i < 4 || (path[i + 1] !== undefined && (Math.abs(path[i + 1] - path[i]) === 1 ? 'h' : 'v') === dir))) turns++; last = dir; }
  assert(turns >= 5, 'the route bends ' + turns + ' times');

  // on the axis with a clear line: the eye glints for a quarter of a second, then the blade slides
  const b = bl(6, 2); at(...A(6, 9)); const hp0 = p.hp; p.inv = 0;
  let glintFrames = 0, started = false;
  for (let i = 0; i < 80 && b.bs !== 'slide'; i++) { ms.tick(1); if (b.bs === 'glint') { started = true; glintFrames++; } }
  assert(started, 'on the axis with a clear line the eye glints'); assert.equal(p.hp, hp0, 'a glint never hurts');
  assert(glintFrames >= 14 && glintFrames <= 16, 'the glint lasts 0.25 s (' + glintFrames + ' frames)');
  assert.equal(b.bs, 'slide');
  // step out of the lane in time (real input): the blade sweeps past, harmless
  walk('ArrowRight', () => p.x > b.bx + 20, 20); ms.tick(1);
  const y1 = b.by; ms.tick(6); const fast = (b.by - y1) / 6 * 60; assert(fast > 250 && fast < 350, 'the slide is fast: ' + Math.round(fast) + ' px/s');
  for (let i = 0; i < 90 && b.bs === 'slide'; i++) ms.tick(1);
  assert.equal(b.bs, 'hold'); assert.equal(b.by, b.lane.ey, 'to the far wall'); assert.equal(p.hp, hp0, 'the hero beside the lane is untouched');
  for (let i = 0; i < 40 && b.bs === 'hold'; i++) ms.tick(1);
  assert.equal(b.bs, 'return'); const y2 = b.by; ms.tick(30); const slow = (y2 - b.by) / 30 * 60; assert(slow > 35 && slow < 70, 'it creeps back: ' + Math.round(slow) + ' px/s'); assert(slow * 4 < fast);
  for (let i = 0; i < 600 && b.bs !== 'rest'; i++) ms.tick(1);
  assert.equal(b.bs, 'rest', 'home again'); assert.equal(b.by, (b.y + 0.5) * 16); ms.tick(60);
  // standing still in the lane through the whole warning costs two
  at(...A(6, 11)); p.inv = 0; const hp1 = p.hp;
  for (let i = 0; i < 120 && p.hp === hp1; i++) ms.tick(1);
  assert.equal(p.hp, hp1 - 2, 'a blade that finds the hero costs two'); assert(b.bs === 'slide' || b.bs === 'hold', 'on its way');
  // a resting blade is harmless, even with the hero standing in its alcove
  settle();
  at(b.x, b.y); p.inv = 0; const hpA = p.hp; ms.tick(150); assert.equal(p.hp, hpA, 'standing in the alcove costs nothing'); assert.equal(b.bs, 'rest', 'nor wakes it: the line starts ahead of the blade');
  // a blade already sliding down the lane: standing in its way is a hit; a roll through it is a dodge
  const pass = rolling => {
    settle();
    at(...A(6, 9)); p.inv = 0; p.rollCd = 0; ms.tick(2); const hp = p.hp; b.bs = 'slide';
    for (let i = 0; i < 80 && b.by < p.y - 30; i++) ms.tick(1);
    if (rolling) { p.face = { x: 0, y: -1 }; key('keydown', 'ArrowUp'); ms.tick(1); key('keydown', 'Shift'); ms.tick(2); key('keyup', 'Shift'); key('keyup', 'ArrowUp'); }
    for (let i = 0; i < 40; i++) ms.tick(1);
    return p.hp - hp;
  };
  assert.equal(pass(false), -2, 'control: a blade sliding into a hero who stays put hurts'); assert.equal(pass(true), 0, 'a roll through the blade is a dodge');
  settle();

  // leaving the room sends every blade home
  for (const f of blades) { f.bs = 'return'; f.by += f.dv[1] * 30; f.bx += f.dv[0] * 30; }
  at(armory.tx + 1, armory.ty + 8); p.inv = 5; walk('ArrowLeft', () => M.room.id === 'hall' && !g.roomShift, 400);
  assert.equal(M.room.id, 'hall'); assert(blades.every(f => f.bs === 'rest' && f.bx === (f.x + 0.5) * 16 && f.by === (f.y + 0.5) * 16), 'every blade is home when you come back');
  ms.render();
  console.log('bells + armory ok: pegs on every kind of hit, never under hero or enemy, route to key 2; eight blades glint, slide, creep, hurt for two; no way to the dais avoids a lane (' + path.length + ' steps, ' + inLane + ' in a lane)');
})().catch(e => { console.error(e); process.exit(1); });
