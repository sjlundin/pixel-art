const assert = require('node:assert/strict');
const load = require('./weapon_harness.cjs');

(async () => {
  const ms = await load();
  assert.equal(ms.G.rerolls, 1, 'The starting zone grants one free reroll');
  ms.press('r');
  assert.equal(ms.G.rerolls, 1, 'R outside a reward screen spends nothing');
  ms.menu('levelup');
  const original = ms.G.choices;
  const build = JSON.stringify(ms.G.weapons);
  ms.press('r');
  assert.equal(ms.G.rerolls, 0);
  assert.notEqual(ms.G.choices, original, 'R generates a new offer');
  assert.equal(ms.G.state, 'levelup');
  assert.equal(JSON.stringify(ms.G.weapons), build, 'R must not select an upgrade');
  const exhausted = ms.G.choices;
  ms.press('R');
  assert.equal(ms.G.choices, exhausted);
  assert.equal(ms.G.rerolls, 0, 'R cannot overspend');
  ms.press('1');

  // Discovery grants only the new allowance, even if the previous one was spent.
  const gate = ms.G.map.gates.find(g => g.to === 'woods');
  assert(ms.travelGate(gate));
  assert.equal(ms.G.rerollCapacity, 2);
  assert.equal(ms.G.rerolls, 1);
  assert(ms.travelGate(ms.G.map.gates.find(g => g.to === 'meadow')));
  assert(ms.travelGate(ms.G.map.gates.find(g => g.to === 'woods')));
  assert.equal(ms.G.rerolls, 1, 'Revisiting a zone must not refill spent rerolls');
  ms.ward();
  assert.equal(ms.G.rerolls, 2, 'A new run refills the discovered allowance');

  // Vault rerolls keep the guaranteed treasure and ready evolution.
  ms.META.book.legacy = true;
  ms.G.weapons = {slash: 5};
  ms.G.passives = {might: 1};
  ms.menu('levelup');
  ms.G.vaultRoll = true;
  ms.press('R');
  assert.equal(ms.G.rerolls, 1);
  assert(ms.G.choices.some(c => c.type === 'evo' && c.key === 'slash'));
  assert(ms.G.choices.some(c => c.key === 'amount'));
  assert.equal(ms.G.vaultRoll, true);
  ms.press('1');
  ms.menu('levelup');
  ms.press('r');
  assert.equal(ms.G.rerolls, 0, 'Chest and level offers share the same allowance');
  assert(ms.G.choices.every(c => c.key !== 'amount'), 'Ordinary offers do not gain vault treasure');
  ms.press('1');

  ms.META.acorns = 1000;
  ms.menu('shrine');
  ms.HUB.menu.sel = ms.menuItems(ms.HUB.menu).findIndex(i => i.key === 'reroll');
  const blessing = ms.menuItems(ms.HUB.menu)[ms.HUB.menu.sel];
  assert.equal(blessing.lv, 2);
  assert.equal(ms.menuItemState(ms.HUB.menu, blessing).status, 'GRANTED');
  ms.press('Enter');
  assert.equal(ms.META.acorns, 1000, 'Automatic blessings cannot charge acorns');
  assert.equal(ms.META.stats.reroll, undefined);
  assert.equal(ms.G.rerolls, 0, 'Visiting Blessings does not refill charges');
  ms.press('Escape');
  ms.G.player.inv = 0;
  ms.G.player.guard = 10;
  ms.G.mods.revives = 0;
  ms.hurtPlayer(9999, null);
  ms.press('Enter');
  assert.equal(ms.G.rerolls, 2, 'Death and restart refill the allowance');

  const saved = ms.parseMeta(JSON.stringify(ms.META));
  ms.useFile(2); ms.ward();
  assert.equal(ms.G.rerolls, 1, 'Save slots keep their own zone unlocks');
  Object.assign(ms.META, saved); ms.ward();
  assert.equal(ms.G.rerolls, 2, 'Saved discoveries restore the allowance');

  const legacy = await load();
  legacy.META.stats.reroll = 3; legacy.ward();
  assert.equal(legacy.G.rerolls, 3, 'Existing paid ranks are preserved');
  legacy.META.stats.reroll = 99; legacy.ward();
  assert.equal(legacy.G.rerolls, 3, 'The hard cap is three');
  legacy.META.stats.reroll = 'bad'; legacy.ward();
  assert.equal(legacy.G.rerolls, 1, 'Invalid saved ranks do not poison the allowance');
  legacy.META.regions.woods = {clears: 1}; legacy.ward();
  assert.equal(legacy.G.rerolls, 2, 'Charted zones in pre-waypoint saves count');

  const route = await load();
  Object.assign(route.META.story, {morrel: true, violet: true, woodsLead: true});
  route.ward();
  assert.equal(route.G.rerolls, 2, 'Unlocking the Woods quest route counts before first entry');
  route.META.waypoints.hollow = true; route.META.waypoints.marsh = true;
  route.META.regions.hollow = {clears: 1}; route.ward();
  assert.equal(route.G.rerolls, 2, 'Unbuilt regions do not grant rerolls');
  console.log('PASS: free zone rerolls, discovery increments, no revisit refill, shared reward budget, vault guarantees, Blessings display, restart/save isolation, legacy ranks and cap.');
})().catch(e => { console.error(e); process.exitCode = 1; });
