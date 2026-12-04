// Spawn points and the walk to the hero (world.js reachSpot / homeComp / navDir, update.js): no field pack member
// stands up with its feet in a prop or in a pocket walled off from its home ground; a walker with something between
// it and the hero follows the route round it instead of pushing into it or dithering between two equal ways; a spiny
// too far away to roll walks closer, and a staggered one still stands still.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
const TS = 16;
(async () => {
  for (const region of ['meadow', 'woods']) {
    const ms = await load({ search: '?dbg=1' });
    if (region === 'woods') { Object.assign(ms.META.story, { morrel: true, woodsLead: true }); ms.META.waypoints.woods = 1; ms.warp(40, 40); ms.travelGate(ms.G.map.gates.find(q => q.to === 'woods')); }
    const g = ms.G, p = g.player;
    assert.equal(g.regionKey, region);
    for (const def of ms.FIELD_PACKS[region]) {
      const hx = def.x * TS + 8, hy = def.y * TS + 8, hc = ms.homeComp(hx, hy);
      assert(hc >= 0, `${region}:${def.id} has open ground at home`);
      g.enemies.length = 0; g.field = { packs: {} };
      p.x = hx + 200; p.y = hy; ms.tick(1);
      const pack = g.enemies.filter(e => e.pack === region + ':' + def.id);
      assert.equal(pack.length, def.kinds.length, `${region}:${def.id} stands up`);
      for (const e of pack) {
        if (ms.ETYPES[e.type].fly) continue;
        assert(!ms.solidAt(e.x, e.y + 3), `${region}:${def.id} ${e.type} stands on open ground`);
        assert.equal(ms.compAt(e.x, e.y + 3), hc, `${region}:${def.id} ${e.type} shares its home's ground`);
      }
    }
  }

  // ---- the walk: cases that used to end with a beast pushing at a rock for good
  const chase = async (id, hxT, hyT, secs) => {
    const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player, px = hxT * TS, py = hyT * TS;
    ms.warp(Math.floor(hxT), Math.floor(hyT)); p.x = px; p.y = py; g.weapons = {}; ms.tick(2);
    const pack = g.enemies.filter(e => e.pack === 'meadow:' + id && !ms.ETYPES[e.type].fly);
    assert(pack.length, id + ' woke');
    for (const e of pack) e.best = 1e9;
    for (let i = 0; i < secs * 2; i++) {
      p.x = px; p.y = py; p.hp = p.maxHp = 9999; p.inv = 99; g.state = 'play';
      for (const e of g.enemies) { e.aggro = true; e.hp = e.maxHp = 1e6; }
      ms.tick(30);
      for (const e of pack) e.best = Math.min(e.best, Math.hypot(e.x - px, e.y - py));
    }
    for (const e of pack) assert(e.best < 24, `${id}: ${e.type} reached the hero at (${hxT}, ${hyT}) (closest ${e.best.toFixed(0)} px)`);
  };
  await chase('green_w', 83.6, 53.5, 12);   // a rock dead ahead with two equally long ways round it
  await chase('spring', 13.4, 60.5, 12);    // the same, in the spring's hedges
  await chase('mill', 47.5, 80.4, 20);      // round the mill
  await chase('ford', 149.9, 77.5, 30);     // the spiny: its roll takes it out of range, then it must walk back
  await chase('hill_e', 106.5, 59.6, 34);   // up the hill the long way: 56 tiles for 7 as the crow flies

  // ---- helpers
  const ms = await load({ search: '?dbg=1' }), g = ms.G, M = g.map;
  let wall = -1;   // a solid tile with open ground right above it
  for (let i = M.tw * 45; i < M.solid.length && wall < 0; i++) if (M.solid[i] && !M.solid[i - M.tw] && !M.solid[i - 2 * M.tw]) wall = i;
  const wx = (wall % M.tw) * TS + 8, wy = Math.floor(wall / M.tw) * TS - 2;   // centre on open ground, foot (y + 3) inside the wall
  assert(!ms.solidAt(wx, wy) && ms.solidAt(wx, wy + 3), 'the probe straddles a wall');
  ms.warp(88, 60); g.weapons = {};
  const e = ms.spawnEnemy('shroomp', wx, wy);
  assert(!ms.solidAt(e.x, e.y + 3), 'a walker asked to start astride a wall is moved to open ground');
  e.x = wx; e.y = wy; e.hp = e.maxHp = 1e6; ms.tick(1);
  assert(!ms.solidAt(e.x, e.y + 3), 'and one that ends up with its feet in a wall steps out');
  // two solid tiles touching at a corner: clearWalk threads the gap, the walker's own rule does not
  const a = 60 * M.tw + 60, keep = [M.solid[a], M.solid[a + 1], M.solid[a + M.tw], M.solid[a + M.tw + 1]];
  M.solid[a] = 1; M.solid[a + M.tw + 1] = 1; M.solid[a + 1] = 0; M.solid[a + M.tw] = 0; ms.markSolidDirty();
  assert(!ms.walkClear(61 * TS + 12, 60 * TS + 4, 60 * TS + 4, 61 * TS + 12), 'no route through a diagonal corner');
  [M.solid[a], M.solid[a + 1], M.solid[a + M.tw], M.solid[a + M.tw + 1]] = keep; ms.markSolidDirty();
  console.log('PASS: every field pack member on its home ground (meadow, woods), walkers reach the hero round rocks, hedges, the mill and the east hill, the ford spiny walks back into range, astride-a-wall spawns and stuck feet are moved out, no diagonal corner cutting.');
})().catch(err => { console.error(err); process.exit(1); });
