const assert = require('node:assert/strict');
const load = require('./weapon_harness.cjs');
(async () => {
  const ms = await load(), g = ms.G;
  const reset = (level, amount = 0, area = 1) => {
    Object.assign(g, {time: 0, projectiles: [], enemies: [], fx: [], texts: [], cds: {}, weapons: {ice_shard: level}, res: {}});
    Object.assign(g.player, {x: 0, y: 0});
    Object.assign(g.mods, {dmg: 1, cd: 1, amount, area});
  };
  const enemy = (x, y) => {
    const e = {id: g.enemies.length + 1, type: 'shroomp', x, y, r: 6, hp: 1000, maxHp: 1000, kx: 0, ky: 0, hits: {}, slow: 0};
    g.enemies.push(e); return e;
  };
  for (const dt of [1/30, 1/60, 1/144]) for (let level = 1; level <= 6; level++) {
    reset(level);
    const center = enemy(80, 0), radius = ms.WEAPONS.ice_shard.radius[Math.min(4, level - 1)] * (level === 6 ? 1.2 : 1);
    const edge = enemy(80, radius + 5), outside = enemy(80, radius + 7);
    ms.updateWeapons(0);
    const pr = g.projectiles[0];
    // Isolate a single bloom from the evolved second projectile.
    g.projectiles = [pr];
    for (let t = 0; t < 1.2; t += dt) {
      g.time += dt; ms.updateProjectiles(dt);
      if (g.time < 0.8 - 1e-9) assert.equal(center.hp, 1000, 'no flight/contact damage');
    }
    assert.equal(center.hp, 1000 - pr.dmg, 'exactly one hit');
    assert.equal(edge.hp, center.hp, 'enemy radius included at bloom edge');
    assert.equal(outside.hp, 1000, 'outside enemy untouched');
    assert.equal(center.slow, level === 6 ? 3.5 : ms.WEAPONS.ice_shard.slow[level - 1]);
    assert.equal(outside.slow, 0);
    assert.equal(g.projectiles.length, 0);
    assert.equal(g.fx.filter(f => f.sheet === 'ice_bloom').length, 1);
    g.state = 'review'; ms.render(); ms.render();
  }
  reset(6, 1, 1.5); enemy(200, 0); ms.updateWeapons(0);
  assert.equal(g.projectiles.length, 3, 'amount and evolution work with one target');
  assert.equal(g.projectiles[0].endX, 150, 'bounded throw range');
  assert(Math.abs(g.projectiles[0].aoe - 54 * 1.5 * 1.2) < 1e-9, 'area modifiers');
  reset(1); ms.updateWeapons(0); assert.equal(g.projectiles.length, 0, 'waits for a target');
  console.log('PASS: Ice Bloom delayed single burst, area boundary, slow, levels 1–6, 30/60/144 Hz, modifiers, range and effect rendering.');
})().catch(e => {console.error(e); process.exitCode = 1;});
