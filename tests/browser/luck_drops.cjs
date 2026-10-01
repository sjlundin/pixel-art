const assert = require('node:assert/strict'), path = require('node:path');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage(), errors = [], dir = shotDir('luck-drops');
    page.on('pageerror', e => errors.push(e.message)); await openGame(page, 'luck-drops');
    await page.evaluate(() => document.fonts.ready);
    const shot = async name => {
      await page.evaluate(() => __MS.render());
      await page.screenshot({path: path.join(dir, name + '.png')});
    };
    for (const compact of [false, true]) {
      const tag = compact ? 'compact' : 'normal';
      await page.setViewportSize(compact ? {width: 640, height: 360} : {width: 1440, height: 810});
      await page.evaluate(() => {
        __MS.start('ward'); Object.assign(__MS.META, {stats: {}, acorns: 500, waypointTutorialSeen: true,
          regions: {meadow: {clears: 1}, woods: {clears: 1}}});
        __MS.ward(); __MS.menu('shrine');
      });
      for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
      for (let i = 0; i < 3; i++) await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => __MS.META.stats.luck), 3);
      assert.equal(await page.evaluate(() => __MS.META.acorns), 416);
      await shot(tag + '-01-shrine-luck'); await page.keyboard.press('Escape');
      await page.evaluate(() => { __MS.warp(88, 60); __MS.G.spawnT = 10000; __MS.G.weapons = {}; });
      for (let rank = 0; rank < 3; rank++) {
        await page.evaluate(() => {
          let choice;
          for (let i = 0; i < 300 && !choice; i++) choice = __MS.rollChoices(false).find(c => c.key === 'luck');
          if (!choice) throw Error('Clover offer missing');
          __MS.G.choices = [choice]; __MS.G.sel = 0; __MS.G.state = 'levelup';
        });
        await page.keyboard.press('1');
      }
      assert(Math.abs(await page.evaluate(() => __MS.G.mods.luck) - .045) < 1e-12);
      for (const kind of ['clock', 'bomb_crate']) {
        const before = await page.evaluate(kind => {
          const ms = __MS, g = ms.G; ms.warp(88, 60);
          g.enemies = []; g.pickups = []; g.fx = []; g.texts = []; g.freeze = 0; g.banner = null; g.questShow = 0;
          const p = g.player, source = ms.spawnEnemy('slime', p.x + 34, p.y);
          const random = Math.random;
          try { Math.random = () => (kind === 'clock' ? .047 : .052) + 2 * g.mods.luck; ms.damageEnemy(source, 10000); }
          finally { Math.random = random; }
          const target = ms.spawnEnemy('slime', p.x + 80, p.y);
          target.hp = target.maxHp = 1000; target.speed = 0;
          return {kind: g.pickups.find(p => p.kind === kind)?.kind, targetId: target.id, x: p.x};
        }, kind);
        assert.equal(before.kind, kind, 'The real kill created the rare pickup at maximum current Luck');
        // Let the ordinary death effect finish so the actual pickup sprite can be inspected.
        await page.evaluate(() => __MS.tick(60));
        await shot(`${tag}-${kind}-dropped`);
        await page.keyboard.down('ArrowRight');
        for (let n = 0; n < 60; n++) {
          await page.evaluate(() => __MS.tick(1));
          if (!await page.evaluate(kind => __MS.G.pickups.some(p => p.kind === kind), kind)) break;
        }
        await page.keyboard.up('ArrowRight');
        const after = await page.evaluate(({kind, id}) => ({
          remaining: __MS.G.pickups.some(p => p.kind === kind), freeze: __MS.G.freeze,
          hp: __MS.G.enemies.find(e => e.id === id).hp, x: __MS.G.player.x,
        }), {kind, id: before.targetId});
        assert(!after.remaining); assert(after.x > before.x, 'Real held input approaches and collects the drop');
        if (kind === 'clock') { assert(after.freeze > 3.9); assert.equal(after.hp, 1000); }
        else assert.equal(after.hp, 970, 'Bomb-crate pickup explodes for the unchanged 30 damage');
        await shot(`${tag}-${kind}-collected`);
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS: real shrine/Clover input reaches current maximum Luck; actual kills create clock/bomb drops, held keyboard movement collects them, freeze and explosion effects execute at normal/compact sizes. Controlled-roll fixtures, not a natural drop-frequency sample.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
