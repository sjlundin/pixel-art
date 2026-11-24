const assert = require('node:assert/strict');
const load = (o = {}) => require('../harness.cjs')({ ...o, classic: true });   // the classic blend (?classic=1); field_slice and story_field cover the default

(async () => {
  const ms = await load();
  const opening = () => {
    const w = ms.G.map.objects.ward;
    ms.G.player.x = (w.x0 + w.x1 + 1) * 8;
    ms.G.player.y = (w.y1 + 3) * 16 + 8;
    ms.tick(1);
    assert.equal(ms.G.begun, true);
    ms.tick(80);
    assert.equal(ms.G.enemies.length, 0, 'Opening spawn delay must be preserved');
    ms.tick(10);
    assert.equal(ms.G.enemies.length, 1, 'Opening wave must contain one enemy');
    const e = ms.G.enemies[0];
    const d = ms.ETYPES[e.type];
    assert.ok(ms.REGION_DEFS.meadow.pool(0).includes(e.type));
    assert.equal(e.maxHp, Math.ceil(d.hp * (1 + ms.G.time / 60 * 0.4) * ms.REGION_DEFS.meadow.hpMul));
    return {speed: e.speed / d.speed, dmg: e.dmg - d.dmg,
      spawnT: ms.G.spawnT, time: ms.G.time};
  };
  const baseline = opening();
  // Die late in a difficult run, then return using the actual death-screen action.
  ms.G.time = 600;
  ms.G.reg.meadow.night = true;
  ms.G.spawnT = 0;
  ms.G.player.inv = 0;
  ms.G.player.guard = 10;
  ms.G.mods.revives = 0;
  ms.hurtPlayer(9999, null);
  assert.equal(ms.G.state, 'over');
  ms.press('Enter');
  assert.equal(ms.G.begun, false);
  assert.equal(ms.G.time, 0);
  assert.equal(ms.G.enemies.length, 0);
  assert.equal(ms.G.reg.meadow.night, false);
  const questT = ms.G.reg.meadow.T;
  // Ten minutes in town must not age the next run.
  ms.tick(600, 1);
  assert.equal(ms.G.time, 0, 'Safe town time must not increase enemy difficulty');
  assert.equal(ms.G.reg.meadow.T, questT);
  assert.equal(ms.G.spawnT, 1.5);
  assert.equal(ms.G.enemies.length, 0);
  assert.deepEqual(opening(), baseline, 'Post-death opening must match a fresh run');
  console.log('PASS: death resets the run; town waiting preserves opening difficulty, wave size and spawn delay.');
})().catch(e => { console.error(e); process.exitCode = 1; });
