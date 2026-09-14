const path = require('node:path'), assert = require('node:assert/strict');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'boss');
    const out = shotDir('boss-intro');
    for (const type of ['king_shroomp', 'ww_hollow_oak_boss', 'grand_spook', 'bone_knight']) {
      await page.evaluate(type => {
        const ms = __MS; ms.start('ward');
        if (ms.G.waypointTutorial) ms.press('Enter');
        ms.toStone();
        ms.spawnBoss(type, ms.G.player.x + 60, ms.G.player.y + 20, false);
      }, type);
      let elapsed = 0;
      for (const [phase, frames] of [['rise', 75], ['impact', 30], ['ready', 100]]) {
        elapsed += frames / 60;
        const state = await page.evaluate(frames => {
          __MS.tick(frames); __MS.render();
          const g = __MS.G, intro = g.bossIntro;
          return { tutorial: !!g.waypointTutorial, time: intro?.t, impact: intro?.impact,
            type: intro?.queue[0]?.type, entering: intro?.queue[0]?.entering };
        }, frames);
        assert.equal(state.tutorial, false, 'Tutorial must not cover the boss review');
        assert.equal(state.type, type); assert.equal(state.entering, true);
        assert(Math.abs(state.time - elapsed) < 1e-6, 'The entrance must actually advance');
        assert.equal(state.impact, phase !== 'rise');
        await page.locator('#game').screenshot({ path: path.join(out, `${type}-${phase}.png`) });
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => { __MS.tick(1); __MS.render(); });
    await page.locator('#game').screenshot({ path: path.join(out, 'bone_knight-reduced-motion.png') });
    assert.deepEqual(errors, []);
    console.log('PASS: Chromium renders all four entrances at rise, impact and ready, plus reduced motion; no browser errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
