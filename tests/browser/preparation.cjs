const assert = require('node:assert/strict'), path = require('node:path');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage(), errors = [], dir = shotDir('preparation');
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'preparation', { query: 'dbg=1&headless=1&classic=1' });   // the classic blend (full shrine stats, the clock)
    await page.evaluate(() => document.fonts.ready);
    const shot = async name => {
      await page.evaluate(() => __MS.render());
      await page.screenshot({path: path.join(dir, name + '.png')});
    };
    const click = async (x, y) => {
      await page.evaluate(() => __MS.render());
      const r = await page.locator('#game').boundingBox();
      await page.mouse.click(r.x + x / 960 * r.width, r.y + y / 540 * r.height);
    };
    const select = async key => {
      const steps = await page.evaluate(key => {
        const m = __MS.HUB.menu, items = __MS.menuItems(m), index = items.findIndex(i => i.key === key);
        if (index < 0) throw Error('Missing item ' + key);
        return (index - m.sel + items.length) % items.length;
      }, key);
      for (let n = 0; n < steps; n++) await page.keyboard.press('ArrowDown');
    };
    const move = async (key, frames) => {
      await page.keyboard.down(key); await page.evaluate(n => __MS.tick(n), frames); await page.keyboard.up(key);
    };
    for (const compact of [false, true]) {
      const tag = compact ? 'compact' : 'normal';
      await page.setViewportSize(compact ? {width: 640, height: 360} : {width: 1440, height: 810});
      await page.evaluate(() => {
        __MS.start('ward');
        Object.assign(__MS.META, {hero: 'pip', stats: {}, boosts: {}, acorns: 500, waypointTutorialSeen: true});
        Object.assign(__MS.META.story, {morrel: true, violet: true, gatewayLead: true, woodsLead: true});
        __MS.ward();
        const k = __MS.G.map.keepers.find(k => k.menu === 'shrine');
        __MS.warp((k.x - 8) / 16, k.y / 16); __MS.tick(1);
      });
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => __MS.HUB.menu?.kind), 'shrine');
      await shot(tag + '-01-shrine-before');
      await select('might'); await click(698, 376);
      await select('armor'); await page.keyboard.press('Enter');
      await select('haste'); await page.keyboard.press('Enter');
      await select('cooldown'); await click(698, 376);
      await shot(tag + '-02-shrine-purchased');
      assert.equal(await page.evaluate(() => __MS.META.acorns), 424);
      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        const k = __MS.G.map.keepers.find(k => k.shop === 'apothecary');
        __MS.warp((k.x - 8) / 16, k.y / 16); __MS.tick(1);
      });
      await page.keyboard.press('Enter');
      assert.equal(await page.evaluate(() => __MS.HUB.menu?.t.shop), 'apothecary');
      await select('hourglass'); await shot(tag + '-03-sand-glass-offer');
      await click(698, 376); await page.keyboard.press('Enter');
      await select('tonic'); await page.keyboard.press('Enter');
      assert.deepEqual(await page.evaluate(() => ({money: __MS.META.acorns, glass: __MS.META.boosts.hourglass, tonic: __MS.META.boosts.tonic, begun: __MS.G.begun})),
        {money: 377, glass: 2, tonic: 1, begun: false});
      await select('hourglass'); await shot(tag + '-04-supplies-packed');
      await page.keyboard.press('Escape');
      await page.evaluate(() => { __MS.warp(88, 40); __MS.G.spawnT = 1000; });
      // Actual held input crosses the town boundary; no debug departure or rebuilt run.
      await move('ArrowDown', 110);
      const departed = await page.evaluate(() => {
        const g = __MS.G;
        return {begun: g.begun, hp: g.player.hp, maxHp: g.player.maxHp, speed: g.player.speed,
          damage: g.mods.dmg, cooldown: g.mods.cd, meadow: g.reg.meadow.T, woods: g.reg.woods.T, time: g.time,
          glass: __MS.META.boosts.hourglass, tonic: __MS.META.boosts.tonic, money: __MS.META.acorns};
      });
      const {meadow, time, ...stats} = departed;
      assert(Math.abs(meadow - (480 - time)) < 1e-8, 'The extended clock counts down while walking');
      assert.deepEqual(stats, {begun: true, hp: 10, maxHp: 10, speed: 75.60000000000001,
        damage: 1.08, cooldown: .95, woods: 540, glass: 1, tonic: 0, money: 377});
      await shot(tag + '-05-first-departure');
      await page.evaluate(() => {
        const g = __MS.G.map.gates.find(g => g.to === 'woods'); __MS.warp(g.tx + 3, g.ty); __MS.G.gateCooldown = 0;
      });
      await move('a', 60);
      assert.equal(await page.evaluate(() => __MS.G.regionKey), 'woods');
      await shot(tag + '-06-woods-nine-minutes');
      await page.evaluate(() => {
        const g = __MS.G.map.gates.find(g => g.to === 'meadow'); __MS.warp(g.tx - 3, g.ty); __MS.G.gateCooldown = 0; __MS.G.spawnT = 1000;
      });
      await move('d', 60);
      assert.equal(await page.evaluate(() => __MS.G.regionKey), 'meadow');
      const revisit = await page.evaluate(() => [__MS.G.reg.meadow.T, __MS.G.reg.woods.T, __MS.G.player.maxHp, __MS.META.boosts.hourglass]);
      assert(revisit[0] <= meadow && revisit[0] > meadow - 3, 'Revisit retains elapsed time without another bonus');
      assert.deepEqual(revisit.slice(1), [540, 10, 1]);
      await shot(tag + '-07-meadow-revisit');
      // An isolated encounter fixture verifies that the ring ritual stays independent of Sand Glass.
      await page.evaluate(() => {
        __MS.META.hero = 'violet'; __MS.ward();
        __MS.warp(148, 86); __MS.G.spawnT = 1000; __MS.tick(1);
      });
      await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
      assert(await page.evaluate(() => __MS.gatewayActive()));
      assert.equal(await page.evaluate(() => __MS.GATEWAY_RITUAL.duration - __MS.G.map.ritual.elapsed), 135);
      const ritual = await page.evaluate(() => [__MS.G.reg.meadow.T, __MS.G.reg.woods.T, __MS.META.boosts.hourglass]);
      assert(ritual[0] > 479 && ritual[0] <= 480); assert.deepEqual(ritual.slice(1), [540, 0]);
      await shot(tag + '-08-ritual-ring');
    }
    assert.deepEqual(errors, []);
    console.log('PASS: normal/compact real shrine/shop entry, keyboard/pointer payment, held-key first departure and both regional gates, 8:00/9:00 clocks without repeat bonuses, and separate ring-based ritual HUD. Debug fixtures position the hero and seed progress; not an ordinary-play pacing test.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
