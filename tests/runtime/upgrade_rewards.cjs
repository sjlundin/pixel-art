const assert = require('node:assert/strict');
const load = require('../harness.cjs');

async function field(growth = 0) {
  const ms = await load();
  ms.META.stats.growth = growth;
  ms.warp(88, 60);
  ms.G.spawnT = 1000;
  return ms;
}
function pickup(ms, kind, v = 0, dx = 0) {
  const p = ms.G.player;
  return {kind, v, x: p.x + dx, y: p.y, t: 0};
}
function accept(ms) {
  // Choose actual rolled offers; avoid changing the XP multiplier mid-sweep.
  for (const c of ms.G.choices) {
    if (c.type === 'weapon') assert.equal(c.lv, ms.G.weapons[c.key] || 0, 'Queued offers use the current build');
    if (c.type === 'passive' && c.key !== 'potion') assert.equal(c.lv, ms.G.passives[c.key] || 0);
  }
  const i = ms.G.choices.findIndex(c => c.type !== 'passive' || !['coin', 'potion'].includes(c.key));
  assert(i >= 0, 'Fixture still has a meaningful upgrade');
  const ranks = () => [...Object.values(ms.G.weapons), ...Object.values(ms.G.passives)].reduce((sum, lv) => sum + lv, 0);
  const before = ranks();
  ms.press(String(i + 1));
  assert.equal(ranks(), before + 1, 'Each accepted offer applies exactly one upgrade');
}
function drain(ms) {
  let choices = 0;
  while (ms.G.state === 'levelup' && choices < 40) { accept(ms); choices++; }
  assert(choices < 40, 'Rewards must terminate');
  return choices;
}
const cases = [];
const test = (name, run) => cases.push({name, run});

test('normal pickup and XP remainder', async () => {
  const ms = await field();
  ms.G.pickups = [pickup(ms, 'gem_blue', 3)]; ms.tick(1);
  assert.equal(ms.G.state, 'play'); assert.equal(ms.G.xp, 3);
  ms.G.pickups = [pickup(ms, 'gem_green', 6)]; ms.tick(1);
  assert.equal(drain(ms), 1); assert.equal(ms.G.level, 2); assert.equal(ms.G.xp, 1);
  ms.tick(2); assert.equal(ms.G.state, 'play'); assert.equal(ms.G.level, 2);
});
for (const oversized of [false, true]) test(oversized ? 'one oversized gem' : '60 simultaneous red gems', async () => {
  const ms = await field();
  ms.G.pickups = oversized ? [pickup(ms, 'gem_red', 600)] : Array.from({length: 60}, () => pickup(ms, 'gem_red', 10));
  ms.tick(1);
  const choices = drain(ms);
  assert.equal(choices, 9, '600 XP earns nine distinct choices');
  assert.equal(ms.G.level, 10); assert.equal(ms.G.xp, 56); assert.equal(ms.G.xpNext, 148);
  assert.equal(ms.G.pickups.length, 0);
  ms.tick(2); assert.equal(ms.G.state, 'play'); assert.equal(ms.G.level, 10);
});
test('fractional XP multiplier is preserved', async () => {
  const ms = await field(); ms.G.player.xpMul = 1.07;
  ms.G.pickups = [pickup(ms, 'gem_red', 100)]; ms.tick(1);
  assert.equal(drain(ms), 4); assert.equal(ms.G.level, 5); assert.equal(ms.G.xp, 5);
});
test('magnet sweep collects remote gems across paused reward screens', async () => {
  const ms = await field();
  ms.G.pickups = [pickup(ms, 'magnet'), ...Array.from({length: 60}, (_, i) => pickup(ms, 'gem_red', 10, i < 30 ? 80 : 240))];
  ms.tick(1);
  assert(ms.G.pickups.every(p => p.pull), 'The actual magnet pickup pulls every gem');
  let choices = 0;
  // Only the gems count: a rolled blade may cut nearby long grass, whose small drops are not part of the sweep.
  const gems = () => ms.G.pickups.filter(p => p.kind.startsWith('gem')).length;
  for (let frame = 0; frame < 180 && (gems() || ms.G.state === 'levelup'); frame++) {
    choices += drain(ms);
    if (ms.G.state === 'play') ms.tick(1);
  }
  choices += drain(ms);
  assert.equal(gems(), 0); assert.equal(choices, 9);
  assert.equal(ms.G.level, 10); assert.equal(ms.G.xp, 56);
});
for (const withXp of [false, true]) test('two Growth rewards' + (withXp ? ' with early XP' : ''), async () => {
  const ms = await field(2);
  assert.equal(ms.G.pendingLevels, 2);
  if (withXp) ms.G.pickups = [pickup(ms, 'gem_red', 600)];
  let choices = 0;
  for (let frame = 0; frame < 50; frame++) {
    choices += drain(ms);
    ms.tick(1);
  }
  choices += drain(ms);
  assert.equal(choices, withXp ? 11 : 2);
  assert.equal(ms.G.level, withXp ? 12 : 3); assert.equal(ms.G.pendingLevels, 0);
  assert.equal(ms.G.xp, withXp ? 56 : 0, 'Growth does not spend XP');
});
test('rerolls neither consume nor duplicate queued choices', async () => {
  const ms = await field(); ms.G.rerolls = 3;
  ms.G.pickups = [pickup(ms, 'gem_red', 600)]; ms.tick(1);
  let choices = 0;
  while (ms.G.state === 'levelup' && choices < 20) {
    const build = JSON.stringify([ms.G.weapons, ms.G.passives]);
    const xp = ms.G.xp, level = ms.G.level;
    ms.press('r');
    assert.equal(JSON.stringify([ms.G.weapons, ms.G.passives]), build);
    assert.equal(ms.G.xp, xp); assert.equal(ms.G.level, level);
    accept(ms); choices++;
  }
  assert.equal(choices, 9); assert.equal(ms.G.rerolls, 0); assert.equal(ms.G.xp, 56);
});
for (const chestFirst of [false, true]) test('two dropped chests ' + (chestFirst ? 'before' : 'after') + ' XP', async () => {
  const ms = await field();
  const gems = [pickup(ms, 'gem_red', 600)], chests = [pickup(ms, 'chest'), pickup(ms, 'chest')];
  ms.G.pickups = chestFirst ? [...chests, ...gems] : [...gems, ...chests]; ms.tick(1);
  assert.equal(drain(ms), 11, 'Nine levels plus two chests are separate rewards');
  assert.equal(ms.G.level, 10); assert.equal(ms.G.xp, 56); assert.equal(ms.G.acorns, 6);
  ms.tick(2); assert.equal(ms.G.state, 'play'); assert.equal(ms.G.acorns, 6);
});
test('nearby vault waits for earned choices and keeps its reroll guarantee', async () => {
  const ms = await field();
  ms.META.gatewayLegacy = true;
  const vault = ms.G.map.props.find(p => p.name === 'vault');
  vault.x = ms.G.player.x; vault.y = ms.G.player.y; ms.G.map.runegate.open = true;
  ms.G.pickups = [pickup(ms, 'gem_red', 600)]; ms.tick(1);
  assert.equal(ms.G.vaultRoll, false, 'A nearby vault cannot replace an XP offer');
  assert.equal(drain(ms), 9);
  ms.tick(1);
  assert.equal(ms.G.vaultRoll, true); assert.equal(ms.G.acorns, 10);
  // Preserve room for the legacy guaranteed offer, independent of preceding random picks.
  ms.G.passives = {}; ms.press('r');
  assert(ms.G.choices.some(c => c.key === 'amount'));
  assert.equal(drain(ms), 1); assert.equal(ms.G.vaultRoll, false);
  ms.tick(2); assert.equal(ms.G.state, 'play'); assert.equal(ms.G.acorns, 10);
});
test('new expedition discards old pending rewards', async () => {
  const ms = await field(); ms.G.pickups = [pickup(ms, 'gem_red', 600)]; ms.tick(1);
  ms.ward(); ms.warp(88, 60); ms.G.spawnT = 1000; ms.tick(50);
  assert.equal(ms.G.level, 1); assert.equal(ms.G.state, 'play'); assert.equal(ms.G.choices, null);
});
(async () => {
  let failed = 0;
  for (const {name, run} of cases) {
    try { await run(); console.log('PASS: ' + name); }
    catch (e) { failed++; console.error('FAIL: ' + name + '\n' + e.stack); }
  }
  assert.equal(failed, 0, `${failed}/${cases.length} reward cases failed`);
})().catch(e => { console.error(e); process.exitCode = 1; });
