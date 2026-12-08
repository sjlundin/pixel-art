// A fall in the field ends the expedition, and the next one opens exactly like a fresh one: the expedition clock is
// back at zero and does not run in town, the packs cleared before the fall stand at home again, and nothing in the
// field has grown with the time spent out there (field.js: packs only, enemyMinutes() is 0 outside an arena).
const assert = require('node:assert/strict');
const load = require('../harness.cjs');

(async () => {
  const ms = await load();
  const TS = 16, hpMul = ms.REGION_DEFS.meadow.hpMul;
  const stats = e => { const d = ms.ETYPES[e.type]; return [e.pack, e.type, e.maxHp, e.speed / d.speed, e.dmg - d.dmg]; };
  // what a beast is the moment an expedition begins; the field never adds to it
  const unaged = (e, why) => { const d = ms.ETYPES[e.type]; assert.deepEqual(stats(e), [e.pack, e.type, Math.ceil(d.hp * hpMul), 1, 0], why); };
  const opening = () => {
    const g = ms.G, p = g.player, w = g.map.objects.ward;
    assert.equal(g.enemies.length, 0, 'Nothing stands up while the hero is in town');
    p.x = (w.x0 + w.x1 + 1) * 8;
    p.y = (w.y1 + 3) * TS + 8;
    ms.tick(1);
    assert.equal(g.begun, true);
    // The opening is the packs whose homes are within waking distance of the gate, whole, and nothing else.
    const near = ms.FIELD_PACKS.meadow.filter(d => Math.hypot(d.x * TS + 8 - p.x, d.y * TS + 8 - p.y) < ms.FIELD.wake);
    assert(near.length > 0, 'A pack lives within sight of the town gate');
    const first = g.enemies.map(stats);
    assert.deepEqual(first.map(s => s[0] + ' ' + s[1]), near.flatMap(d => d.kinds.map(k => 'meadow:' + d.id + ' ' + k)), 'The opening must be the packs by the gate');
    for (const e of g.enemies) unaged(e, 'An opening pack beast must be at its base strength');
    ms.tick(90);
    assert.deepEqual(g.enemies.map(stats), first, 'No wave joins the opening packs');
    assert(g.enemies.every(e => !e.aggro), 'Left alone, the opening packs stay at home');
    return {packs: first, time: g.time};
  };
  const baseline = opening();
  // Late in a long expedition: one opening pack is cleared, and a pack met ten minutes out has not grown with the clock.
  const g = ms.G, p = g.player;
  const cleared = baseline.packs[0][0];
  g.time = 600;
  for (const e of g.enemies.filter(e => e.pack === cleared)) ms.killEnemy(e);
  ms.tick(2);
  assert.equal(g.field.packs[cleared].state, 'cleared');
  const far = ms.FIELD_PACKS.meadow.find(d => d.id === 'mill');
  assert.equal(g.field.packs['meadow:mill'].state, 'home');
  p.x = far.x * TS + 8 + 200; p.y = far.y * TS + 8; ms.tick(1);
  const late = g.enemies.filter(e => e.pack === 'meadow:mill');
  assert.equal(late.length, far.kinds.length);
  for (const e of late) unaged(e, 'Expedition time must not strengthen the field');
  // Die there, then return using the actual death-screen action.
  p.inv = 0;
  p.guard = 10;
  g.mods.revives = 0;
  ms.hurtPlayer(9999, null);
  assert(!g.arena, 'This is a fall in the field, not in an arena');
  assert.equal(ms.G.state, 'over');
  ms.press('Enter');
  assert.notEqual(ms.G, g, 'A new expedition');
  assert.equal(ms.G.begun, false);
  assert.equal(ms.G.time, 0);
  assert.equal(ms.G.enemies.length, 0);
  // Ten minutes in town must not age the next run.
  ms.tick(600, 1);
  assert.equal(ms.G.begun, false);
  assert.equal(ms.G.time, 0, 'Safe town time must not run the expedition clock');
  assert.equal(ms.G.enemies.length, 0);
  assert.deepEqual(opening(), baseline, 'Post-death opening must match a fresh run');
  console.log('PASS: a fall in the field ends the expedition; the next opens like a fresh one: clock at zero and still in town, the cleared pack back at home, every pack at base strength ten minutes out and after the fall.');
})().catch(e => { console.error(e); process.exitCode = 1; });
