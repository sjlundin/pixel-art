const assert = require('node:assert/strict');
const load = require('./weapon_harness.cjs');
(async () => {
  for (const type of ['king_shroomp', 'ww_hollow_oak_boss', 'grand_spook', 'bone_knight']) {
    const ms = await load(), g = ms.G;
    const b = ms.spawnBoss(type, g.player.x + 80, g.player.y + 40, true);
    const initial = { hp: g.player.hp, bossHp: b.hp, time: g.time, quest: g.reg.meadow.T, x: b.x, y: b.y };
    ms.damageEnemy(b, 100000); ms.hurtPlayer(100);
    assert.equal(b.hp, initial.bossHp); assert.equal(g.player.hp, initial.hp);
    ms.tick(90); ms.render();
    assert(g.bossIntro && b.entering);
    assert.equal(g.time, initial.time); assert.equal(g.reg.meadow.T, initial.quest);
    assert.equal(b.x, initial.x); assert.equal(b.y, initial.y);
    ms.press('p'); const t = g.bossIntro.t; ms.tick(30); assert.equal(g.bossIntro.t, t);
    ms.press('p'); ms.tick(145); ms.render();
    assert.equal(g.bossIntro, null); assert.equal(b.entering, false);
    assert(g.player.inv > 0, 'Player needs a safe handoff');
    ms.damageEnemy(b, 1); assert(b.hp < initial.bossHp, 'Combat did not unlock');
  }
  const ms = await load(), g = ms.G;
  const first = ms.spawnBoss('king_shroomp', g.player.x + 80, g.player.y, false);
  const second = ms.spawnBoss('bone_knight', g.player.x + 100, g.player.y, false);
  ms.tick(230);
  assert(!first.entering && second.entering && g.bossIntro.queue[0] === second);
  const hp = first.hp; ms.damageEnemy(first, 100); assert.equal(first.hp, hp);
  ms.tick(230); assert.equal(g.bossIntro, null);
  console.log('PASS: all four entrances, combat protection, frozen clocks/AI, pause/resume, safe handoff, queued bosses.');
})().catch(e => { console.error(e); process.exitCode = 1; });
