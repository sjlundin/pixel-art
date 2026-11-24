// The whole Upper Crypt, walked end to end with real key input (docs/features/CRYPT_DEPTHS.md, phase 2 acceptance). The bot is a
// keyboard: it plans a route over the live solid table and holds the arrow keys toward the next tile, throws embers with Q, rolls
// with Shift and lets the hero's own auto weapons do the fighting. The debug API is used only to keep the hero alive (HP) and to
// read state; no puzzle is solved by the debug route (cryptSolve is not called anywhere in this file).
//   entry (tablet read with E) -> hall trial -> small key 1 -> armory (blade lanes, 2 damage each) -> Ember Lantern ->
//   ossuary (key 1 opens it; two sarcophagi pushed onto two plates) -> the Map -> the cracked wall rolled open -> the reliquary
//   (A SECRET!, 15 acorns) -> chapel (four braziers lit by the ember inside ten seconds -> the altar opens onto the stair) ->
//   bell hall (the pack, the orb flipped by the sword, pegs, the chest -> small key 2, back out through the gates) -> the stair
//   down -> B2 -> a fall wakes at the landing with the Map, the key and the secret kept.
const assert = require('node:assert/strict'), load = require('../harness.cjs'), LOG = !!process.env.E2E_LOG;
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  assert(!/cryptSolve/.test(require('node:fs').readFileSync(__filename, 'utf8').replace(/^\/\/.*$/gm, '').replace(/assert\(!\/cryptSolve[^\n]*\n/, '')), 'this suite never uses the solve bypass');
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const held = new Set();
  const setKeys = ks => { for (const k of [...held]) if (!ks.includes(k)) { key('keyup', k); held.delete(k); } for (const k of ks) if (!held.has(k)) { key('keydown', k); held.add(k); } };
  const release = () => setKeys([]);
  const tap = (k, n = 1) => { key('keydown', k); ms.tick(n); key('keyup', k); ms.tick(1); };
  g.reg.meadow.state = 'cleared'; ms.tick(1);
  ms.travelGate(g.map.gates.find(q => q.to === 'crypt'));
  assert.equal(g.regionKey, 'crypt');
  const M = g.map, W = M.tw;
  const room = id => M.rooms.find(r => r.id === id);
  const R = (id, x, y) => [room(id).tx + x, room(id).ty + y];
  const ftile = () => [Math.floor(p.x / 16), Math.floor((p.y + 4) / 16)];
  const bfs = (sx, sy, tx, ty, avoid) => {
    const prev = new Map([[sy * W + sx, -1]]), q = [[sx, sy]];
    let found = false;
    for (let i = 0; i < q.length; i++) {
      const [x, y] = q[i]; if (x === tx && y === ty) { found = true; break; }
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * W + nx; if (prev.has(k)) continue;
        if ((M.solid[k] || M.get(nx, ny) === 'B' || M.get(nx, ny) === 'F') && !(nx === tx && ny === ty)) continue;
        if (avoid && avoid(nx, ny)) continue;
        prev.set(k, y * W + x); q.push([nx, ny]);
      }
    }
    if (!found) return null;
    const out = []; for (let k = ty * W + tx; k !== -1; k = prev.get(k)) out.push([k % W, Math.floor(k / W)]); return out.reverse();
  };
  const busy = () => g.state !== 'play' || g.roomShift || g.floorFade;
  const closeGet = () => { if (g.state === 'itemget') { ms.tick(70); tap('Enter'); } };
  // walk to a tile: the arrow keys toward the next tile of the route, squaring up on the off axis first
  const goto = (tx, ty, { max = 4000, avoid, stop } = {}) => {
    let path = null, stuck = 0, last = [p.x, p.y];
    for (let f = 0; f < max; f++) {
      if (stop && stop()) { release(); return true; }
      if (g.state === 'itemget') { release(); closeGet(); continue; }
      if (busy()) { release(); ms.tick(1); continue; }
      const [cx, cy] = ftile(), gx = tx * 16 + 8, gy = ty * 16 + 8;
      if (cx === tx && cy === ty && Math.abs(p.x - gx) < 2 && Math.abs(p.y + 4 - gy) < 2) { release(); ms.tick(2); return true; }
      if (!path || f % 20 === 0) path = bfs(cx, cy, tx, ty, avoid);
      if (!path) { release(); return false; }
      const nxt = path.length > 1 ? path[1] : path[0], ax = nxt[0] * 16 + 8, ay = nxt[1] * 16 + 8, ks = [], fx = p.x, fy = p.y + 4;
      if (nxt[0] !== cx) { if (Math.abs(fy - (cy * 16 + 8)) > 2) ks.push(fy < cy * 16 + 8 ? 'ArrowDown' : 'ArrowUp'); else ks.push(nxt[0] > cx ? 'ArrowRight' : 'ArrowLeft'); }
      else if (nxt[1] !== cy) { if (Math.abs(fx - (cx * 16 + 8)) > 2) ks.push(fx < cx * 16 + 8 ? 'ArrowRight' : 'ArrowLeft'); else ks.push(nxt[1] > cy ? 'ArrowDown' : 'ArrowUp'); }
      else { if (Math.abs(fx - ax) >= 2) ks.push(fx < ax ? 'ArrowRight' : 'ArrowLeft'); if (Math.abs(fy - ay) >= 2) ks.push(fy < ay ? 'ArrowDown' : 'ArrowUp'); }
      setKeys(ks); ms.tick(1);
      if (Math.hypot(p.x - last[0], p.y - last[1]) < 0.01) stuck++; else stuck = 0; last = [p.x, p.y];
      if (stuck > 90) { release(); return false; }
    }
    release(); return false;
  };
  // fight: stand and let the auto weapons work, chase the nearest beast; the debug API only tops HP up
  const fight = (maxF = 60 * 120) => {
    for (let f = 0; f < maxF; f++) {
      if (g.state === 'itemget') closeGet();
      if (g.state === 'levelup' || g.state === 'choice') { tap('Enter'); continue; }
      const t = M.room?.trial, live = g.enemies.filter(e => !e.dead);
      if (!(t && (t.state === 'sealing' || t.state === 'waves' || t.state === 'mop')) && !live.length && !M.sigils.length) { release(); return true; }
      p.hp = Math.max(p.hp, p.maxHp - 2);
      const e = live.sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (e && Math.hypot(e.x - p.x, e.y - p.y) > 30) { const ks = []; if (e.x > p.x + 6) ks.push('ArrowRight'); else if (e.x < p.x - 6) ks.push('ArrowLeft'); if (e.y > p.y + 6) ks.push('ArrowDown'); else if (e.y < p.y - 6) ks.push('ArrowUp'); setKeys(ks); } else release();
      ms.tick(1);
    }
    release(); return false;
  };
  assert(ms.SLICE, 'the default game'); assert.equal(M.room.id, 'entry'); assert(!ms.META.story.emberLantern, 'no lantern yet');
  p.maxHp = 60; p.hp = 60;   // the debug API keeps the hero alive: nothing else

  // ================================================================ the stair hall: the tablet, read with E
  const tab = M.furniture.find(f => f.kind === 'tablet');
  assert(goto(tab.x + 1, tab.y + 1), 'walk to the tablet'); setKeys(['ArrowLeft']); ms.tick(8); release(); ms.tick(3);
  tap('e'); assert.equal(ms.HUB.menu?.kind, 'note', 'E reads the tablet'); assert.match(ms.HUB.menu.t.line, /FIRE WAKES THE CHAPEL/);
  tap('Escape'); assert.equal(ms.HUB.menu, null);

  // ================================================================ the hall of shutters: the trial, then small key 1
  const hall = room('hall');
  assert(goto(...R('hall', 14, 12), { stop: () => hall.trial.state !== 'idle' }), 'into the hall'); assert.notEqual(hall.trial.state, 'idle', 'the shutters fall');
  assert(fight(), 'the trial ends'); assert.equal(hall.trial.state, 'done');
  const keyDrop = g.pickups.find(k => k.kind === 'key'); assert(keyDrop, 'the trial leaves the small key');
  goto(Math.floor(keyDrop.x / 16), Math.floor(keyDrop.y / 16), { stop: () => M.keys > 0 }); assert.equal(M.keys, 1, 'small key 1');

  // ================================================================ the armory: the blade lanes, the lantern
  const chestA = M.furniture.find(f => f.room === 'armory' && f.kind === 'chest'), blades = M.furniture.filter(f => f.kind === 'blade' && f.room === 'armory');
  p.hp = 60; let lastHp = p.hp; const drops = [];
  const watch = () => { if (p.hp < lastHp) drops.push(lastHp - p.hp); lastHp = p.hp; return chestA.open; };
  goto(chestA.x - 1, chestA.y, { stop: watch, max: 9000 });
  if (!chestA.open) { setKeys(['ArrowRight']); for (let i = 0; i < 60 && !chestA.open; i++) { ms.tick(1); watch(); } release(); }
  assert(chestA.open && ms.META.story.emberLantern, 'the dais chest holds the Ember Lantern'); assert.equal(blades.length, 8);
  assert(drops.every(d => d === 2), 'a blade costs exactly two: ' + drops.join(',')); closeGet(); assert.equal(g.state, 'play');

  // ================================================================ the ossuary: the lock, the push puzzle, the Map
  const oss = room('ossuary'), oy = oss.ty, ox = oss.tx, lock = M.doors.find(d => d.id === 'ossuary-hall');
  assert.equal(lock.state, 'locked'); goto(...R('hall', 2, 8)); assert.equal(M.room.id, 'hall');
  setKeys(['ArrowLeft']); for (let i = 0; i < 300 && !(M.room.id === 'ossuary' && !g.roomShift); i++) ms.tick(1); release();
  assert.equal(M.room.id, 'ossuary', 'the small key opens the lock'); assert.equal(lock.state, 'open'); assert.equal(M.keys, 0, 'and is spent');
  goto(ox + 26, oy + 8, { max: 3000 });
  const blocks = M.furniture.filter(f => f.kind === 'sarcophagus'), bA = blocks.find(f => f.oy === oy + 4), bB = blocks.find(f => f.oy === oy + 12);
  const mapChest = M.furniture.find(f => f.contents === 'map'); assert(mapChest.hidden, 'the Map chest waits');
  // stand behind a block and lean on it, again and again, until `until` says it is where we want it
  const push = (f, dir, until) => {
    const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[dir];
    for (let n = 0; n < 24 && !until(); n++) {
      assert(goto(f.x - dx, f.y - dy), 'walk behind the block');
      setKeys([dir]); let i = 0; const x0 = f.x, y0 = f.y; while (i++ < 60 && f.x === x0 && f.y === y0) ms.tick(1); release(); ms.tick(12);
      assert(f.x !== x0 || f.y !== y0, 'the block moved a tile (' + dir + ' from ' + (x0 - ox) + ',' + (y0 - oy) + ')');
    }
    assert(until());
  };
  push(bA, 'ArrowDown', () => bA.y === oy + 6); push(bA, 'ArrowLeft', () => bA.x === ox + 4);
  assert(!M.groups.ossuary?.solved, 'one plate is not the puzzle');
  push(bB, 'ArrowUp', () => bB.y === oy + 10); push(bB, 'ArrowLeft', () => bB.x === ox + 4);
  assert(M.groups.ossuary.solved && !mapChest.hidden, 'both plates held: the chest rises');
  goto(mapChest.x + 1, mapChest.y, { stop: () => mapChest.open }); if (!mapChest.open) { setKeys(['ArrowLeft']); ms.tick(30); release(); }
  assert(M.hasMap, 'the Map'); assert.equal(g.state, 'itemget'); assert.equal(g.itemGet.title, 'THE CRYPT MAP!'); closeGet(); assert.equal(g.state, 'play');

  // ================================================================ the cracked wall: a roll, A SECRET!, the reliquary
  const crack = M.doors.find(d => d.id === 'reliquary-ossuary'); assert.equal(crack.state, 'secret');
  goto(ox + 14, oy + 3); p.rollCd = 0; ms.tick(30); setKeys(['ArrowUp']); ms.tick(2); tap('Shift', 2); ms.tick(30); release();
  assert.equal(crack.state, 'open', 'a roll into the hairline crack breaks it'); assert.match(g.banner.msg, /A SECRET!/); assert.equal(M.secretsFound, 1);
  const relChest = M.furniture.find(f => f.room === 'reliquary' && f.kind === 'chest'), ac0 = g.acorns;
  goto(relChest.x, relChest.y + 1, { stop: () => relChest.open }); if (!relChest.open) { setKeys(['ArrowUp']); ms.tick(30); release(); }
  assert(relChest.open); assert.equal(g.acorns - ac0, 15, 'the reliquary pays 15 acorns'); closeGet();

  // ================================================================ the chapel: four braziers, ten seconds each, with real embers
  assert(goto(...R('chapel', 15, 12), { max: 6000 }), 'into the chapel'); assert.equal(M.room.id, 'chapel');
  const braz = M.furniture.filter(f => f.kind === 'brazier' && f.room === 'chapel'), altar = M.furniture.find(f => f.kind === 'altar'), stair = M.furniture.find(f => f.kind === 'stairs_down');
  assert.equal(braz.length, 4); assert(braz.every(f => !f.lit) && !altar.open && stair.hidden);
  // between two braziers of a column: face one, throw, face the other, throw (the ember recharges in under a second)
  const lightCol = cx => {
    goto(...R('chapel', cx, 6));
    tap('ArrowUp', 1); while (g.emberCd > 0) ms.tick(1); tap('q'); ms.tick(25);
    tap('ArrowDown', 1); while (g.emberCd > 0) ms.tick(1); tap('q'); ms.tick(25);
  };
  const t0 = g.time; lightCol(11); lightCol(18);
  const burnSecs = g.time - t0; assert(braz.every(f => f.lit), 'all four are burning'); assert(burnSecs < 10, 'inside the ten seconds: ' + burnSecs.toFixed(1));
  assert(altar.open && M.groups.chapel.solved, 'the altar grinds aside'); assert(!stair.hidden, 'and shows the stair down');

  // ================================================================ the bell hall: the pack, the orb, the pegs, the chest, small key 2
  const bells = room('bells');
  assert(goto(...R('bells', 2, 9), { max: 4000 }), 'through the chapel\'s east door'); assert.equal(M.room.id, 'bells');
  assert.equal(g.enemies.filter(e => !e.dead && e.crypt).length, 3, 'the skeleton pack wakes on entry'); assert(fight(), 'the pack falls');
  const orbs = M.furniture.filter(f => f.kind === 'orb').sort((a, b) => a.x - b.x), bellChest = M.furniture.find(f => f.room === 'bells' && f.kind === 'chest');
  // reach a tile through the gates: walk to the open tile nearest the goal; when the way is shut, stand under the nearest reachable
  // orb, face it and let the sword flip the pegs until more of the hall opens, then try again
  const flood = () => { const [sx, sy] = ftile(), rm = M.room, seen = new Map([[sy * W + sx, [sx, sy]]]), q = [[sx, sy]]; for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (seen.has(k) || M.solid[k] || M.get(nx, ny) === 'B' || nx < rm.tx || ny < rm.ty || nx >= rm.tx + rm.tw || ny >= rm.ty + rm.th) continue; seen.set(k, [nx, ny]); q.push([nx, ny]); } } return seen; };
  const reach = (tx, ty) => {
    for (let attempt = 0; attempt < 24; attempt++) {
      if (bfs(...ftile(), tx, ty)) { if (goto(tx, ty, { max: 1500 })) return true; continue; }
      const open = flood(), best = [...open.values()].sort((a, b) => Math.abs(a[0] - tx) + Math.abs(a[1] - ty) - Math.abs(b[0] - tx) - Math.abs(b[1] - ty))[0];
      if (LOG) console.log('  reach attempt', attempt, 'at', ftile(), 'colour', M.groups.bells?.colour, 'open', open.size, 'best', best);
      if (Math.abs(best[0] - ftile()[0]) + Math.abs(best[1] - ftile()[1]) > 2) { goto(best[0], best[1], { max: 1500 }); continue; }
      const o = orbs.filter(q => bfs(...ftile(), q.x, q.y + 1)).sort((a, b) => Math.abs(a.x - ftile()[0]) - Math.abs(b.x - ftile()[0]))[0];
      assert(o, 'an orb within reach');
      goto(o.x, o.y + 1); tap('ArrowUp', 2);
      for (let i = 0; i < 600 && flood().size === open.size; i++) { p.hp = p.maxHp; ms.tick(1); }
    }
    return false;
  };
  const keys0 = M.keys;
  assert(reach(bellChest.x - 1, bellChest.y), 'a route to the chest opens'); assert(M.groups.bells.colour, 'the sword flipped the pegs at least once');
  if (!bellChest.open) { setKeys(['ArrowRight']); ms.tick(40); release(); } if (LOG) console.log('  at chest', ftile(), 'chest', bellChest.x, bellChest.y, bellChest.open, 'state', g.state, 'keys', M.keys, 'pickups', g.pickups.map(k => k.kind)); closeGet();
  assert(bellChest.open && M.keys === keys0 + 1, 'the chest holds small key 2');
  assert(reach(...R('bells', 2, 9)), 'and the way back out through the gates opens too'); setKeys(['ArrowLeft']); for (let i = 0; i < 200 && M.room.id !== 'chapel'; i++) ms.tick(1); release();
  assert.equal(M.room.id, 'chapel');

  // ================================================================ down the stair, and a fall on B2
  assert(goto(stair.x, stair.y + 1, { stop: () => M.floor === 2 && !g.floorFade, max: 4000 })); ms.tick(90);
  assert.equal(M.floor, 2); assert.equal(M.room.id, 'landing', 'the stair lands on B2');
  p.inv = 0; p.roll = null; g.mods.revives = 0; g.mods.guardCd = 0; ms.hurtPlayer(999, null);
  assert.equal(M.room.id, 'landing', 'a fall on B2 wakes at the landing'); assert.equal(M.floor, 2);
  assert(M.keys === 1 && M.hasMap && M.secretsFound === 1 && M.groups.chapel.solved && M.groups.ossuary.solved, 'keys, the Map, the secret and the solved puzzles are kept');
  ms.render();
  console.log('crypt b1 end to end ok: tablet, trial, key 1, armory (' + drops.length + ' blade hits), lantern, lock, plates, Map, secret, reliquary, 4 braziers in ' + burnSecs.toFixed(1) + ' s, bells, key 2, stair, B2 fall');
})().catch(e => { console.error(e); process.exit(1); });
