// node tools/check_weapon_runtime.cjs [optional pre-change game.js]
const assert = require('node:assert/strict');
const load = require('./weapon_harness.cjs');

function reset(ms, key = 'boomerang', level = 1, amount = 0) {
  const g = ms.G;
  Object.assign(g, {time: 0, projectiles: [], enemies: [], fx: [], texts: [], cds: {}, weapons: {[key]: level}, res: {}});
  Object.assign(g.player, {x: 0, y: 0, face: {x: 1, y: 0}});
  Object.assign(g.mods, {dmg: 1, cd: 1, area: 1, amount});
  return g;
}
function target(g, x, id = 1, hp = 10000, type = 'shroomp') {
  const e = {id, type, x, y: 0, r: 6, hp, maxHp: hp, kx: 0, ky: 0, hits: {}};
  g.enemies.push(e); return e;
}
function step(ms, dt) {ms.G.time += dt; ms.updateProjectiles(dt);}
function throwAt(ms, x, dt, move = false) {
  const g = reset(ms), e = target(g, x);
  ms.updateWeapons(0);
  const hits = [];
  for (let i = 0; i < Math.ceil(6 / dt) && g.projectiles.length; i++) {
    const hp = e.hp;
    if (move) g.player.y += 60 * dt;
    step(ms, dt);
    if (e.hp !== hp) hits.push(g.time);
    for (const pr of g.projectiles) {
      assert(Number.isFinite(pr.x) && Number.isFinite(pr.y));
      assert(!pr.trail || pr.trail.length <= 6, 'bounded trail storage');
    }
  }
  assert.equal(g.projectiles.length, 0, 'rang is caught or expires');
  return {damage: 10000 - e.hp, hits: hits.map(t => +t.toFixed(4)), life: +g.time.toFixed(4)};
}
(async () => {
  const ms = await load();
  // Actual outbound + return collision, including the slow turning point,
  // at several refresh rates. A moving hero still steers the same return.
  const baseline = process.argv[2] ? await load(process.argv[2]) : null;
  for (const dt of [1 / 30, 1 / 60, 1 / 144]) for (const x of [40, 80, 110, 125, 140]) for (const move of [false, true]) {
    const actual = throwAt(ms, x, dt, move);
    if (baseline) assert.deepEqual(actual, throwAt(baseline, x, dt, move), 'flight, hit cadence and steering preserved');
    if (!move && x <= 80) assert.equal(actual.damage, 6, 'both passes land');
  }
  // Preserve early kill breakpoints, real piercing and per-projectile hits.
  let g = reset(ms);
  const bat = target(g, 40, 1, 3, 'bat'), mushroom = target(g, 80, 2, 6);
  ms.updateWeapons(0);
  for (let i = 0; i < 100; i++) step(ms, 1 / 60);
  assert(bat.dead && mushroom.dead, 'one throw pierces a bat and kills a mushroom on its return');
  for (const level of [1, 2, 3, 4, 5, 6]) {
    g = reset(ms, 'boomerang', level, 1); target(g, 80);
    ms.updateWeapons(0);
    assert.equal(g.projectiles.length, ms.WEAPONS.boomerang.count[Math.min(level - 1, 4)] + 1 + (level === 6 ? 2 : 0), 'Fern and evolution counts');
    const damage = level === 6 ? 11 : ms.WEAPONS.boomerang.dmg[level - 1];
    assert(g.projectiles.every(pr => pr.dmg === damage && pr.pierce && pr.hitCd === 0.35), 'damage and repeat hits preserved');
    assert(g.projectiles.every(pr => pr.out === (level === 6 ? 1.3 : 0.55)), 'evolution keeps longer reach');
  }
  // Cooldown passives multiply the new base cadence, without a catch refund.
  g = reset(ms); g.mods.cd = 0.76; ms.updateWeapons(0);
  const cd = ms.WEAPONS.boomerang.cd[0] * 0.76;
  assert.equal(g.cds.boomerang, cd);
  g.projectiles = []; ms.updateWeapons((cd - 1) / 1000);
  assert.equal(g.projectiles.length, 0);
  ms.updateWeapons(0.002); assert.equal(g.projectiles.length, 1);
  // Every weapon and evolution still fires and renders; effects survive pauses
  // without mutating trails or combat state on repeated renders.
  for (const key of Object.keys(ms.WEAPONS)) for (const level of [1, 6]) {
    g = reset(ms, key, level); target(g, 80); target(g, 40, 2);
    ms.updateWeapons(0);
    for (let i = 0; i < 12; i++) step(ms, 1 / 60);
    const before = JSON.stringify(g.projectiles);
    g.state = 'review'; ms.render(); ms.render();
    assert.equal(JSON.stringify(g.projectiles), before, 'render is combat-state neutral');
  }
  const oldCd = [1900, 1700, 1500, 1300, 1000];
  const rows = ms.WEAPONS.boomerang.cd.map((cd, i) => {
    const damage = ms.WEAPONS.boomerang.dmg[i], count = ms.WEAPONS.boomerang.count[i];
    const dps = (n, period) => +(2 * damage * n * 1000 / period).toFixed(3);
    return {level: i + 1, oldCd: oldCd[i], cd, normalBefore: dps(count, oldCd[i]), normalAfter: dps(count, cd), fernBefore: dps(count + 1, oldCd[i]), fernAfter: dps(count + 1, cd), reductionPercent: +((1 - oldCd[i] / cd) * 100).toFixed(2)};
  });
  console.table(rows);
  console.log('PASS: hit breakpoints, piercing, 30/60/144 Hz flight, moving return, Fern, all evolutions, cooldown modifiers, bounded trails and repeat render.');
})().catch(error => {console.error(error); process.exitCode = 1;});
