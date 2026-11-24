const assert = require('node:assert/strict');
const load = (o = {}) => require('../harness.cjs')({ ...o, classic: true });   // the classic blend (?classic=1); field_slice and story_field cover the default
const close = (a, b, why = '') => assert(Math.abs(a - b) < 1e-8, `${why}: ${a} != ${b}`);
const plain = x => JSON.parse(JSON.stringify(x));
function buy(ms, key, shop) {
  ms.menu(shop ? 'shop' : 'shrine', shop);
  const m = ms.HUB.menu, items = ms.menuItems(m);
  m.sel = items.findIndex(i => i.key === key); assert(m.sel >= 0);
  const item = items[m.sel], money = ms.META.acorns;
  ms.press('Enter'); ms.press('Escape');
  return {item, paid: money - ms.META.acorns};
}
async function ready(hero = 'pip', rank = 0) {
  const ms = await load();
  Object.assign(ms.META, {hero, acorns: 10000, regions: {meadow: {clears: 1}, woods: {clears: 1}}});
  Object.assign(ms.META.story, {morrel: true, violet: true, fern: true, gatewayLead: true, woodsLead: true});
  ms.META.heroClears[hero] = Object.fromEntries(['meadow', 'woods', 'hollow', 'marsh'].slice(0, rank).map(k => [k, true]));
  ms.ward(); return ms;
}
function depart(ms) { ms.warp(88, 60); ms.G.spawnT = 10000; }
function travel(ms, key) {
  const gate = ms.G.map.gates.find(g => g.to === key);
  assert(gate); assert(ms.travelGate(gate));
  if (ms.G.waypointTutorial) ms.press('Enter');
  ms.G.spawnT = 10000;
}
function passive(ms, key) {
  ms.G.choices = [{type: 'passive', key}]; ms.G.sel = 0; ms.G.state = 'levelup'; ms.press('1');
}
const cases = [], test = (name, run) => cases.push({name, run});

test('purchased Might changes the very next weapon hit', async () => {
  const ms = await ready(); assert.equal(buy(ms, 'might').paid, 18); depart(ms);
  const g = ms.G, p = g.player;
  g.weapons = {lightning: 5};
  const e = ms.spawnEnemy('slime', p.x + 70, p.y); e.hp = e.maxHp = 1000;
  ms.updateWeapons(0); ms.updateProjectiles(.01);
  const damage = Math.round(ms.WEAPONS.lightning.dmg[4] * 1.08);
  assert.equal(e.hp, 1000 - damage, 'Real projectile damage includes the new shrine rank');
});
test('purchased Haste, Cooldown, Area, Magnet, Wisdom and Luck affect simulation', async () => {
  const ms = await ready();
  for (const k of ['haste', 'cooldown', 'area', 'magnet', 'xp', 'luck']) buy(ms, k);
  depart(ms); const g = ms.G, p = g.player, x = p.x;
  g.weapons = {};
  ms.events.keydown({key: 'ArrowRight', preventDefault() {}}); ms.tick(1, .02); ms.events.keyup({key: 'ArrowRight'});
  close(p.x - x, 72 * 1.05 * .02, 'movement distance');
  const gem = {kind: 'gem_blue', v: 1, x: p.x + 34, y: p.y, t: 0};
  g.pickups = [gem]; ms.tick(1); assert(gem.pull, 'New Magnet pulls beyond the old 30px radius');
  ms.tick(20); close(g.xp, 1.07, 'collected gem receives Wisdom');
  g.weapons = {lightning: 5};
  const e = ms.spawnEnemy('slime', p.x + 70, p.y); e.hp = e.maxHp = 1000;
  ms.updateWeapons(0);
  close(g.cds.lightning, ms.WEAPONS.lightning.cd[4] * .95, 'shot cooldown');
  close(g.projectiles[0].aoe, 16 * 1.15 * 1.07, 'Pip trait and shrine area');
  g.projectiles = []; ms.updateWeapons(g.cds.lightning / 1000 - .001);
  assert.equal(g.projectiles.length, 0); ms.updateWeapons(.002); assert.equal(g.projectiles.length, 1);
  const fringe = ms.spawnEnemy('slime', e.x + 19, e.y); fringe.hp = fringe.maxHp = 1000;
  ms.updateProjectiles(.01);
  assert(fringe.hp < 1000, 'New Area hits a target outside Pip\'s previous 18.4px lightning radius');
  // .1 lies outside the baseline acorn band but inside rank-one Luck's band.
  ms.sandbox.Math.random = () => .1; g.pickups = [];
  ms.damageEnemy(e, 10000, 0, 0, 'steel');
  assert(g.pickups.some(q => q.kind === 'acorn'), 'The new Luck rank affects a real enemy drop');
});
test('Armor, Revive and Greed affect survival and banked payment exactly once', async () => {
  const ms = await ready(); buy(ms, 'armor'); buy(ms, 'revive'); buy(ms, 'greed'); depart(ms);
  const g = ms.G, p = g.player; assert.equal(p.maxHp, 8); assert.equal(p.hp, 8);
  p.guard = 100; p.inv = 0; ms.hurtPlayer(7); assert.equal(p.hp, 1);
  p.inv = 0; ms.hurtPlayer(1); assert.equal(p.hp, 8); assert.equal(g.mods.revives, 0);
  g.acorns = 100; const money = ms.META.acorns;
  travel(ms, 'woods'); travel(ms, 'meadow');
  assert.equal(g.mods.revives, 0, 'Travel cannot refill a spent revive');
  p.guard = 100; p.inv = 0; ms.hurtPlayer(100);
  assert.equal(g.state, 'over'); assert.equal(ms.META.acorns - money, 115);
  assert.equal(g.earned, 115);
});
test('Growth, Arsenal, automatic rerolls, rank caps, gates and insufficient funds', async () => {
  const ms = await ready();
  assert.equal(buy(ms, 'growth').paid, 35); assert.equal(buy(ms, 'growth').paid, 70);
  assert.equal(buy(ms, 'growth').paid, 0);
  assert.equal(buy(ms, 'arsenal').paid, 120); assert.equal(buy(ms, 'arsenal').paid, 0);
  assert.equal(buy(ms, 'reroll').paid, 0); assert.equal(ms.G.rerolls, 2);
  const amount = buy(ms, 'amount'); assert(amount.item.capped); assert.equal(amount.paid, 0);
  for (let rank = 1; rank <= 3; rank++) assert.equal(buy(ms, 'might').paid, 18 * rank);
  assert.equal(buy(ms, 'might').paid, 0, 'Only three ranks are reachable with two charted regions');
  ms.META.acorns = 0; assert.equal(buy(ms, 'haste').paid, 0); assert.equal(ms.META.stats.haste, undefined);
  depart(ms); assert.equal(ms.G.pendingLevels, 2); ms.tick(60);
  close(ms.G.mods.dmg, 1.24, 'Three purchased ranks use the rank curve, not three compounded bonuses');
  assert.equal(ms.G.level, 3); assert.equal(ms.G.pendingLevels, 0);
  ms.G.weapons = {slash: 1, fireball: 1, boomerang: 1};
  let newWeapon = false;
  for (let i = 0; i < 100; i++) newWeapon ||= ms.rollChoices(false).some(c => c.type === 'weapon' && !ms.G.weapons[c.key]);
  assert(newWeapon, 'Arsenal opens actual fourth-weapon offers');
  ms.G.weapons.axe = 1;
  for (let i = 0; i < 50; i++) assert(!ms.rollChoices(false).some(c => c.type === 'weapon' && !ms.G.weapons[c.key]));
  ms.tick(120); assert.equal(ms.G.level, 3, 'Growth is not granted repeatedly');
  const restored = await load({storage: ms.storage});
  depart(restored); close(restored.G.mods.dmg, 1.24, 'Reload neither loses nor doubles purchased ranks');
});
for (const hero of ['pip', 'fern', 'violet']) for (const rank of [0, 2, 4]) test(`${hero} mastery ${rank}: purchases preserve temporary modifiers and traits`, async () => {
  const ms = await ready(hero, rank), g = ms.G, p = g.player;
  const base = {hp: p.maxHp, speed: p.speed, magnet: p.magnet, dmg: g.mods.dmg, cd: g.mods.cd, area: g.mods.area, amount: g.mods.amount,
    guard: g.mods.guardCd, quickstep: g.mods.quickstep, hex: g.mods.hex, kb: g.mods.kb};
  for (const k of ['heart', 'haste', 'magnet', 'coin', 'might', 'area', 'cooldown', 'amount', 'luck']) passive(ms, k);
  p.hp = p.maxHp - 2; p.haste = 1.7; p.guard = 5;
  for (const k of ['might', 'armor', 'haste', 'luck', 'magnet', 'greed', 'cooldown', 'area', 'xp', 'revive']) {
    const purchase = buy(ms, k); assert.equal(purchase.paid, purchase.item.cost);
  }
  for (const k of ['tonic', 'brew', 'salve', 'hourglass']) assert.equal(buy(ms, k, 'apothecary').paid, {tonic: 15, brew: 18, salve: 12, hourglass: 16}[k]);
  for (const k of ['whetstone', 'spare_blade', 'star_charm']) buy(ms, k, 'smithy');
  assert.equal(ms.META.boosts.tonic, 1, 'Preparation does not consume boosts');
  depart(ms);
  close(p.maxHp, base.hp + 6); close(p.hp, p.maxHp - 2);
  close(p.speed, base.speed * 1.08 * 1.05); close(p.magnet, base.magnet + 22 + 8 + 50);
  close(p.xpMul, 1 + .2 + .07 + .3);
  close(g.mods.dmg, base.dmg * 1.12 * 1.08); close(g.mods.cd, base.cd * .92 * .95);
  close(g.mods.area, base.area * 1.12 * 1.07); close(g.mods.amount, base.amount + 1); close(g.mods.luck, .015);
  assert.equal(p.haste, 1.7); assert.equal(p.guard, 5);
  assert.deepEqual([g.mods.guardCd, g.mods.quickstep, g.mods.hex, g.mods.kb], [base.guard, base.quickstep, base.hex, base.kb]);
  assert.equal(g.weapons[g.hero.weapon], 2); assert.equal(g.weapons.star, 1); assert.equal(Object.keys(g.weapons).length, 3);
  assert(Object.values(ms.META.boosts).every(n => n === 0)); assert.equal(g.boosts.length, 7);
  const stats = plain([p.hp, p.maxHp, p.speed, p.magnet, p.xpMul, g.mods, g.weapons]);
  depart(ms); travel(ms, 'woods'); travel(ms, 'meadow');
  assert.deepEqual(plain([p.hp, p.maxHp, p.speed, p.magnet, p.xpMul, g.mods, g.weapons]), stats);
});
test('saved shrine ranks and legacy Amount retain their first-expedition effects', async () => {
  const ms = await load({storage: new Map([['meadow_file_1', JSON.stringify({hero: 'fern', stats: {might: 5, armor: 3, haste: 5, cooldown: 5, area: 5, magnet: 5, xp: 5, luck: 5, greed: 5, amount: 1, revive: 1, growth: 2, arsenal: 1, reroll: 3}})]])});
  depart(ms); const g = ms.G;
  close(g.mods.dmg, 1.4); close(g.mods.cd, .75); close(g.mods.area, 1.35);
  close(g.player.speed, 86 * 1.25); assert.equal(g.player.maxHp, 10); assert.equal(g.player.magnet, 90);
  close(g.player.xpMul, 1.35); close(g.mods.greed, 1.75); close(g.mods.luck, .025);
  assert.equal(g.mods.revives, 1); assert.equal(g.pendingLevels, 2); assert.equal(g.rerolls, 3);
  g.weapons = {boomerang: 1}; ms.updateWeapons(0);
  assert.equal(g.projectiles.length, ms.WEAPONS.boomerang.count[0] + 2, 'Fern trait and saved Amount both produce projectiles');
});

for (const start of ['walk', 'camp', 'stone', 'woodsTrail', 'lanternrest', 'fastTravel']) test(`Sand Glass: ${start}, both regions, revisits, next expedition`, async () => {
  const ms = await ready(); ms.META.camps.ford = 1;
  for (let i = 0; i < 3; i++) assert.equal(buy(ms, 'hourglass', 'apothecary').paid, 16);
  assert.equal(buy(ms, 'hourglass', 'apothecary').paid, 0, 'Shop stock cap is unchanged');
  assert.equal(ms.META.boosts.hourglass, 3);
  assert.equal(ms.G.reg.meadow.T, 420); assert.equal(ms.G.reg.woods.T, 480);
  if (start === 'walk') depart(ms);
  else if (start === 'fastTravel') { ms.META.waypoints.woods = true; assert(ms.fastTravel('woods')); }
  else ms.start(start);
  if (ms.G.waypointTutorial) ms.press('Enter');
  assert(ms.G.begun); assert.equal(ms.META.boosts.hourglass, 2);
  assert.equal(ms.G.reg.meadow.T, 480); assert.equal(ms.G.reg.woods.T, 540);
  // Let the real regional countdown run, away from its boss trigger.
  if (ms.G.regionKey !== 'woods') travel(ms, 'woods');
  ms.G.map.campState = 'restored'; ms.G.spawnT = 10000;
  ms.tick(1, 1); assert.equal(ms.G.reg.woods.T, 539);
  travel(ms, 'meadow'); ms.META.story.rescue = true; ms.META.story.morrel = true; ms.META.story.bossLead = true;
  ms.G.spawnT = 10000; ms.tick(1, 1); assert.equal(ms.G.reg.meadow.T, 479);
  travel(ms, 'woods'); assert.equal(ms.G.reg.woods.T, 539);
  travel(ms, 'meadow'); assert.equal(ms.G.reg.meadow.T, 479);
  assert.equal(ms.META.boosts.hourglass, 2);
  for (const left of [1, 0]) {
    ms.ward(); assert.equal(ms.G.reg.woods.T, 480); depart(ms);
    assert.equal(ms.META.boosts.hourglass, left); assert.equal(ms.G.reg.woods.T, 540); assert.equal(ms.G.reg.meadow.T, 480);
  }
  ms.ward(); depart(ms); assert.equal(ms.G.reg.woods.T, 480); assert.equal(ms.G.reg.meadow.T, 420);
});
test('Sand Glass does not extend the Covenant Candle, including retry', async () => {
  const ms = await ready('violet'); buy(ms, 'hourglass', 'apothecary'); depart(ms);
  const wizard = ms.G.map.keepers.find(k => k.role === 'grandWizard');
  const begin = () => { ms.warp((wizard.x - 8) / 16, (wizard.y - 8) / 16); ms.startGatewayRitual(); assert(ms.gatewayActive()); ms.warp(148, 92); };
  begin(); ms.updateGatewayRitual(100); ms.stopGatewayRitual(false); begin();
  ms.updateGatewayRitual(134); assert.equal(ms.G.map.ritual.state, 'active');
  ms.updateGatewayRitual(1); assert.equal(ms.G.map.ritual.state, 'complete');
  assert.equal(ms.G.map.ritual.elapsed, 135); assert.equal(ms.META.boosts.hourglass, 0);
  assert.equal(ms.G.reg.meadow.T, 480); assert.equal(ms.G.reg.woods.T, 540);
});
(async () => {
  let failed = 0;
  for (const {name, run} of cases) {
    try { await run(); console.log('PASS: ' + name); }
    catch (e) { failed++; console.error('FAIL: ' + name + '\n' + e.stack); }
  }
  assert.equal(failed, 0, `${failed}/${cases.length} preparation cases failed`);
})().catch(e => { console.error(e); process.exitCode = 1; });
