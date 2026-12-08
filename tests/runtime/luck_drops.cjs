// The bonus roll of an ordinary kill (combat.js ENEMY_DROP_BANDS) and what Luck does to it. Checked where a kill is
// worth the most, inside an arena (the King's ring, called out again at the stone): the guaranteed XP gem plus one
// bonus roll. The field makes the same roll without the gem (field.js fieldQuiet), checked on the way to the ring.
// Clover is taken inside the ring: an arena starts from the expedition kit, which carries the shrine's Luck only.
const assert = require('node:assert/strict');
const load = require('../harness.cjs');
const rewards = ['heart', 'acorn', 'magnet', 'clock', 'bomb_crate'];
// Adjacent representable doubles catch '<' versus '<=' and microscopic gaps/overlaps.
function adjacent(x, direction) {
  const view = new DataView(new ArrayBuffer(8)); view.setFloat64(0, x);
  view.setBigUint64(0, view.getBigUint64(0) + BigInt(direction)); return view.getFloat64(0);
}
function boundaries(ms, luck) {
  const ends = [.012 + luck, .040 + 2 * luck, .045 + 2 * luck, .049 + 2 * luck, .055 + 2 * luck, .095 + 4 * luck];
  const kinds = ['heart', 'acorn', 'magnet', 'clock', 'bomb_crate', 'acorn', null];
  let before = 0;
  const probabilities = Object.fromEntries(rewards.map(k => [k, 0]));
  for (let i = 0; i < ends.length; i++) {
    assert(ends[i] > before && ends[i] < 1, 'Every band has positive width and leaves a valid no-drop remainder');
    probabilities[kinds[i]] += ends[i] - before;
    for (const [roll, kind] of [[before, kinds[i]], [(before + ends[i]) / 2, kinds[i]],
      [adjacent(ends[i], -1), kinds[i]], [ends[i], kinds[i + 1]], [adjacent(ends[i], 1), kinds[i + 1]]]) {
      assert.equal(ms.enemyDropKind(roll, luck), kind, `boundary Luck=${luck} roll=${roll}`);
      assert.equal(killAt(ms, roll), kind, 'The real death path must execute the same boundary contract');
    }
    before = ends[i];
  }
  assert.equal(ms.enemyDropKind(0, luck), 'heart');
  assert.equal(killAt(ms, adjacent(1, -1)), null);
  const widths = [.012 + luck, .068 + 3 * luck, .005, .004, .006];
  rewards.forEach((k, i) => assert(Math.abs(probabilities[k] - widths[i]) < 1e-14));
  const total = Object.values(probabilities).reduce((a, b) => a + b, 0);
  assert(Math.abs(total - (.095 + 4 * luck)) < 1e-14);
  return probabilities;
}
function killAt(ms, roll, type = 'slime') {
  const g = ms.G; g.enemies = []; g.pickups = []; g.fx = []; g.texts = [];
  ms.sandbox.Math.random = () => roll;
  const e = ms.spawnEnemy(type, g.player.x + 50, g.player.y);
  ms.damageEnemy(e, 100000, 0, 0, 'steel');
  assert(e.dead);
  const gems = g.pickups.filter(p => p.kind.startsWith('gem'));
  if (g.arena) {
    assert.equal(gems.length, 1, 'Every ordinary kill in an arena still drops its XP gem');
    assert.equal(gems[0].v, ms.ETYPES[type].xp);
  } else assert.equal(gems.length, 0, 'A kill in the field drops no XP gem, only its bonus roll');
  const bonus = g.pickups.filter(p => !p.kind.startsWith('gem'));
  assert(bonus.length <= 1, 'The one-roll contract cannot emit multiple bonus rewards');
  const n = g.pickups.length, kills = g.kills;
  ms.damageEnemy(e, 100000); assert.equal(g.pickups.length, n); assert.equal(g.kills, kills);
  return bonus[0]?.kind || null;
}
async function fixture(shrine, clover) {
  const ms = await load(); ms.META.acorns = 1000;
  ms.META.regions = {meadow: {clears: 1}, woods: {clears: 1}};
  if (shrine <= 3) {
    for (let n = 1; n <= shrine; n++) {
      ms.menu('shrine');
      ms.HUB.menu.sel = ms.menuItems(ms.HUB.menu).findIndex(i => i.key === 'luck');
      const money = ms.META.acorns; ms.press('Enter'); ms.press('Escape');
      assert.equal(money - ms.META.acorns, 14 * n);
    }
  } else {
    // Preserved high ranks in older saves are still supported, without opening current gates.
    ms.META.stats.luck = shrine; ms.save(); ms.useFile(1); ms.ward();
  }
  ms.warp(88, 60);
  // The field: the shrine's Luck, whole, and the same bands without a gem.
  assert.equal(ms.fieldQuiet(), true);
  assert(Math.abs(ms.G.mods.luck - shrine * .005) < 1e-12);
  boundaries(ms, ms.G.mods.luck);
  // Into the King's ring. He has been beaten on this save, so the ring wakes only when asked at the stone.
  Object.assign(ms.META.story, {morrel: true, bossLead: true, rescue: true});
  ms.toStone(); ms.tick(1);
  assert(!ms.G.arena, 'A beaten guardian is not walked into');
  assert.equal(ms.G.ringAsk, true);
  ms.press('e');
  assert.equal(ms.G.arena?.kind, 'ring');
  assert.equal(ms.fieldQuiet(), false);
  assert(Math.abs(ms.G.mods.luck - shrine * .005) < 1e-12, 'The arena kit carries the shrine Luck');
  for (let n = 0; n < clover; n++) {
    let choice;
    for (let i = 0; i < 300 && !choice; i++) choice = ms.rollChoices(false).find(c => c.key === 'luck');
    assert(choice, 'Clover must be offered below its cap');
    ms.G.choices = [choice]; ms.G.state = 'levelup'; ms.G.sel = 0; ms.press('1');
  }
  if (clover === 3) for (let i = 0; i < 50; i++)
    assert(!ms.rollChoices(false).some(c => c.key === 'luck'), 'Clover has no fourth rank');
  assert(Math.abs(ms.G.mods.luck - (shrine * .005 + clover * .01)) < 1e-12);
  return ms;
}
(async () => {
  // Deterministic execution, not a Monte Carlo estimate. Each baseline probability is a
  // multiple of 1/2000; the supported Luck increments keep this grid exact.
  let failed = 0; const combinations = [];
  for (let shrine = 0; shrine <= 5; shrine++) for (let clover = 0; clover <= 3; clover++) {
    const ms = await fixture(shrine, clover), luck = ms.G.mods.luck;
    assert.equal(ms.G.arena?.kind, 'ring');
    const counts = Object.fromEntries([...rewards, 'none'].map(k => [k, 0]));
    for (let i = 0; i < 2000; i++) counts[killAt(ms, (i + .5) / 2000) || 'none']++;
    const expected = {heart: Math.round((.012 + luck) * 2000), acorn: Math.round((.068 + 3 * luck) * 2000),
      magnet: 10, clock: 8, bomb_crate: 12, none: Math.round((.905 - 4 * luck) * 2000)};
    try { assert.deepEqual(counts, expected); }
    catch (e) { failed++; console.error(`FAIL shrine=${shrine} Clover=${clover} Luck=${luck}: ${JSON.stringify(counts)}; expected ${JSON.stringify(expected)}`); }
    if (!shrine && !clover || !shrine && clover === 1 || shrine === 5 && clover === 3)
      console.log(`EXECUTION shrine=${shrine} Clover=${clover} Luck=${luck}: ${JSON.stringify(counts)}`);
    assert(ms.ENEMY_DROP_BANDS.every(b => b.base > 0 && b.luck >= 0));
    combinations.push({shrine, clover, luck, probabilities: boundaries(ms, luck)});
    for (const type of ['shroomp', 'spiny', 'ww_briarling', 'ww_briar_captain'])
      assert.equal(killAt(ms, .047 + 2 * luck, type), 'clock', 'Meadow/Woods enemies use the same bonus rule');
  }
  assert.equal(failed, 0, `${failed}/24 Luck combinations lost or misallocated drops`);
  for (const a of combinations) for (const b of combinations) if (b.shrine >= a.shrine && b.clover >= a.clover)
    for (const k of rewards) assert(b.probabilities[k] + 1e-14 >= a.probabilities[k], `${k} cannot lose probability when a shrine/Clover rank is added`);
  // Boss rewards are fixed, not eligible for the ordinary bonus roll: the King himself, standing in his ring.
  for (const luck of [0, .045, .055]) {
    const ms = await load(), g = ms.G;
    Object.assign(ms.META.story, {morrel: true, bossLead: true, rescue: true});
    ms.toStone(); ms.tick(2);
    assert.equal(g.arena?.kind, 'ring');
    g.arena.left = 0; ms.tick(1);   // the summoning is over
    for (let i = 0; i < 600 && g.bossIntro; i++) ms.tick(1);
    const e = g.enemies.find(q => q.boss);
    assert.equal(e?.type, 'king_shroomp');
    assert.equal(g.reg.meadow.bossesLeft, 1);
    g.pickups = [];
    g.mods.luck = luck;   // after the arena has taken its kit
    ms.sandbox.Math.random = () => 0;
    ms.damageEnemy(e, 100000);
    assert(e.dead);
    assert.equal(ms.G.pickups.filter(p => p.kind === 'gem_red' && p.v === 10).length, 6);
    assert.equal(ms.G.pickups.filter(p => p.kind === 'acorn').length, 8);
    assert.equal(ms.G.pickups.length, 14, 'Boss loot receives no ordinary bonus');
  }
  console.log('PASS: 48,000 sweep kills plus exact adjacent-double boundaries for all 24 shrine/Clover combinations; ordered positive widths, monotonic per-reward probabilities, current/legacy maximum Luck, the XP gem with every arena kill and none in the field, fixed boss loot in the ring and duplicate-kill protection.');
})().catch(e => { console.error(e); process.exitCode = 1; });
