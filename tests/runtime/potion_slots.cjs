const assert = require('node:assert/strict');
const load = require('../harness.cjs');

function offers(ms) {
  const seen = new Set();
  for (let i = 0; i < 300; i++) for (const c of ms.rollChoices(false)) if (c.type === 'passive') seen.add(c.key);
  return seen;
}
function heal(ms) {
  // Find and select a real Red Potion offer, including after a previous heal.
  ms.menu('levelup');
  for (let i = 0; i < 300; i++) {
    const index = ms.G.choices.findIndex(c => c.key === 'potion');
    if (index >= 0) { ms.press(String(index + 1)); return; }
    ms.G.choices = ms.rollChoices(false);
  }
  assert.fail('Red Potion must remain available when hurt');
}
function countText(ms, count) {
  ms.menu('levelup'); ms.trace.text = []; ms.render();
  assert(ms.trace.text.some(t => t.str.endsWith(`ITEMS ${count}/4`)), 'Visible item count matches the build');
  ms.press('1');
}
(async () => {
  let failed = 0;
  for (const count of [0, 3, 4]) {
    try {
      const ms = await load();
      const build = Object.fromEntries(['might', 'area', 'cooldown', 'magnet'].slice(0, count).map(k => [k, 1]));
      ms.G.passives = {...build};
      for (let repeat = 0; repeat < 2; repeat++) {
        ms.G.player.hp = repeat ? ms.G.player.maxHp - 1 : 1;
        assert(offers(ms).has('potion'));
        heal(ms);
        assert.equal(ms.G.player.hp, ms.G.player.maxHp, 'Heal reaches max HP without exceeding it');
        const seen = offers(ms);
        assert(!seen.has('potion'), 'Healthy builds with normal offers do not offer another heal');
        if (count < 4) assert(seen.has('heart'), 'A heal leaves an empty ordinary slot available in subsequent offers');
        else assert([...seen].every(k => k in build), 'Full builds only offer owned passive kinds');
        assert.equal(JSON.stringify(ms.G.passives), JSON.stringify(build), 'A consumed heal does not become a build item');
      }
      countText(ms, count);
      console.log(`PASS: ${count} passive kinds, two real potion selections, HP cap, subsequent offers and visible count`);
    } catch (e) { failed++; console.error(`FAIL: ${count} passive kinds\n${e.stack}`); }
  }
  try {
    const ms = await load();
    ms.META.gatewayLegacy = false;
    Object.assign(ms.META.story, {morrel: true, violet: true, gatewayPowered: true}); ms.ward();
    const build = {heart: 1, might: 1, area: 1, cooldown: 1};
    ms.G.passives = {...build}; ms.G.player.hp = 1; heal(ms);
    ms.warp(148, 92); ms.G.spawnT = 1000; ms.tick(1);
    assert.equal(ms.G.passives.amount, 1, 'The ritual gift still fits beyond four ordinary kinds');
    assert.equal(ms.G.mods.amount, 1);
    ms.press('Escape'); ms.G.player.hp = 1; heal(ms);
    assert.equal(Object.keys(ms.G.passives).length, 5);
    const seen = offers(ms);
    assert(seen.has('amount'), 'The gifted Duplicator can still upgrade');
    assert(!seen.has('magnet') && !seen.has('luck'), 'The reserved gift does not open more ordinary slots');
    assert.equal(ms.G.player.hp, ms.G.player.maxHp);
    console.log('PASS: healing before/after full-inventory ritual gift and subsequent capped offers');
  } catch (e) { failed++; console.error('FAIL: reserved ritual gift\n' + e.stack); }
  assert.equal(failed, 0, `${failed} potion cases failed`);
  const ms=await load();ms.G.player.hp=1;const maxHp=ms.G.player.maxHp;
  ms.menu('levelup');
  for(let i=0;i<300&&!ms.G.choices.some(c=>c.key==='heart');i++)ms.G.choices=ms.rollChoices(false);
  const heart=ms.G.choices.findIndex(c=>c.key==='heart');assert(heart>=0);
  ms.trace.text=[];ms.render();
  assert(ms.trace.text.map(t=>t.str).join(' ').includes('+1 max heart; heal half a heart'));
  ms.press(String(heart+1));assert.equal(ms.G.player.maxHp,maxHp+2);assert.equal(ms.G.player.hp,2);
  assert.equal(ms.G.passives.heart,1);
})().catch(e => { console.error(e); process.exitCode = 1; });
