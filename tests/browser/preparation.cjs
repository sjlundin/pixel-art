// Preparation through the real menus: shrine blessings and packed supplies bought with keyboard and pointer, then a
// held-key walk out of town. The continuous blessings count half (SLICE_SHRINE in src/game/field.js); the Sand Glass is
// only followed as stock, because the quest clocks it extended went with the blended game.
const assert = require('node:assert/strict'), path = require('node:path');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage(), errors = [], dir = shotDir('preparation');
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'preparation');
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
      await page.evaluate(() => { __MS.warp(88, 40); });
      // Actual held input crosses the town boundary; no debug departure or rebuilt run.
      await move('ArrowDown', 110);
      const departed = await page.evaluate(() => {
        const g = __MS.G, r = n => Math.round(n * 1e9) / 1e9;
        return {begun: g.begun, hp: g.player.hp, maxHp: g.player.maxHp, speed: r(g.player.speed / __MS.HEROES.pip.speed),
          damage: r(g.mods.dmg), cooldown: r(g.mods.cd), packed: [...g.boosts].sort().join(),
          glass: __MS.META.boosts.hourglass, tonic: __MS.META.boosts.tonic, money: __MS.META.acorns};
      });
      // Pip's three hearts, half a heart of Armor and the Tonic's heart; Haste, Might and Cooldown at half their step.
      assert.deepEqual(departed, {begun: true, hp: 9, maxHp: 9, speed: 1.025,
        damage: 1.04, cooldown: .975, packed: 'hourglass,tonic', glass: 1, tonic: 0, money: 377});
      await shot(tag + '-05-first-departure');
      await page.evaluate(() => {
        const g = __MS.G.map.gates.find(g => g.to === 'woods'); __MS.warp(g.tx + 3, g.ty); __MS.G.gateCooldown = 0;
      });
      await move('a', 60);
      assert.equal(await page.evaluate(() => __MS.G.regionKey), 'woods');
      await shot(tag + '-06-woods-arrival');
      await page.evaluate(() => {
        const g = __MS.G.map.gates.find(g => g.to === 'meadow'); __MS.warp(g.tx - 3, g.ty); __MS.G.gateCooldown = 0;
      });
      await move('d', 60);
      assert.equal(await page.evaluate(() => __MS.G.regionKey), 'meadow');
      const revisit = await page.evaluate(() => [__MS.G.player.maxHp, __MS.G.player.hp, __MS.META.boosts.hourglass, __MS.META.boosts.tonic]);
      assert.deepEqual(revisit, [9, 9, 1, 0], 'A revisit neither applies nor spends another copy');
      await shot(tag + '-07-meadow-revisit');
      // An isolated encounter fixture verifies that the ring ritual stays independent of Sand Glass.
      await page.evaluate(() => {
        __MS.META.hero = 'violet'; __MS.ward();
        __MS.warp(148, 86); __MS.tick(1);
      });
      await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
      assert(await page.evaluate(() => __MS.gatewayActive()));
      assert.equal(await page.evaluate(() => __MS.GATEWAY_RITUAL.duration - __MS.G.map.ritual.elapsed), 135);
      assert.deepEqual(await page.evaluate(() => [__MS.G.arena?.kind, __MS.META.boosts.hourglass]), ['ritual', 0]);
      await shot(tag + '-08-ritual-ring');
    }
    assert.deepEqual(errors, []);
    console.log('PASS: normal/compact real shrine/shop entry, keyboard/pointer payment, held-key first departure with halved blessings and both regional gates, supplies spent once without repeat bonuses, and the ring-based ritual HUD as an arena. Debug fixtures position the hero and seed progress; not an ordinary-play pacing test.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
