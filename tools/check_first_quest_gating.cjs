const assert = require('node:assert/strict');
const load = require('./weapon_harness.cjs');

(async () => {
  // Partial quest flags and previously unlocked heroes must not skip quest 1.
  for (const story of [{}, {bossLead:true}, {bossLead:true,rescue:true}, {violet:true}]) {
    const ms = await load();
    Object.assign(ms.META.story, story);
    for (const k of ms.G.map.keepers.filter(k => k.role === 'violetRescue' || k.hero === 'violet' || k.role === 'morrelTown')) {
      ms.warp((k.x-8)/16, (k.y-8)/16);ms.tick(1);
      assert.notEqual(ms.HUB.near, k, 'Quest character is available before quest 1');
      // A stale conversation must not grant a lead or start the rescue.
      const before = JSON.stringify(ms.META.story);
      ms.HUB.menu = {kind:k.menu,t:k,sel:0,msg:null};ms.press('Enter');
      assert.equal(ms.HUB.menu, null);
      assert.equal(JSON.stringify(ms.META.story), before);
    }
    ms.toStone();ms.tick(1);
    ms.G.reg.meadow.T = 0;ms.tick(1);ms.render();
    assert.equal(ms.G.reg.meadow.state, 'sleep');
    assert.equal(ms.G.reg.meadow.night, false);
    assert.equal(ms.G.enemies.filter(e => e.boss).length, 0);
  }
  const ms = await load();
  ms.META.story.morrel = true;
  const violet = ms.G.map.keepers.find(k => k.role === 'violetRescue');
  ms.warp((violet.x-8)/16, (violet.y-8)/16);ms.tick(1);
  assert.notEqual(ms.HUB.near, violet, 'Violet requires Morrel’s town lead');
  ms.META.story.rescue = true;ms.toStone();ms.tick(1);
  assert.equal(ms.G.reg.meadow.state, 'sleep', 'Rescue flag alone bypasses the town lead');
  delete ms.META.story.rescue;
  ms.META.story.bossLead = true;
  ms.warp((violet.x-8)/16, (violet.y-8)/16);ms.tick(1);
  assert.equal(ms.HUB.near, violet);
  console.log('PASS: Violet hidden before quest 1 and town lead; stale dialogue, rescue flags and hero unlocks cannot bypass the first quest.');
})().catch(e => {console.error(e);process.exitCode=1;});
