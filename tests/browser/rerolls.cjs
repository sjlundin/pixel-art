const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {launch, openGame} = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 810}}), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'rerolls');
    const dir = path.join(__dirname, '../../scratch/rerolls'); fs.mkdirSync(dir, {recursive: true});
    const shot = async name => {
      await page.evaluate(() => __MS.render());
      await page.screenshot({path: path.join(dir, name + '.png')});
    };
    await page.evaluate(() => { __MS.start('ward'); __MS.press('Enter'); __MS.menu('levelup'); });
    assert.equal(await page.evaluate(() => __MS.G.rerolls), 1);
    await shot('01-available');
    const rect = await page.locator('#game').boundingBox();
    await page.mouse.click(rect.x + 240 / 480 * rect.width, rect.y + 243 / 270 * rect.height);
    assert.equal(await page.evaluate(() => __MS.G.rerolls), 0, 'Real button click spends a charge');
    await shot('02-spent');
    await page.keyboard.press('r');
    assert.equal(await page.evaluate(() => __MS.G.rerolls), 0);
    await page.keyboard.press('1');
    await page.evaluate(() => {
      __MS.menu('shrine');
      __MS.HUB.menu.sel = __MS.menuItems(__MS.HUB.menu).findIndex(i => i.key === 'reroll');
    });
    await shot('03-blessings');
    await page.evaluate(() => {
      __MS.press('Escape');
      __MS.travelGate(__MS.G.map.gates.find(g => g.to === 'woods'));
      __MS.save();
    });
    await page.reload();
    await page.waitForFunction(() => window.__MS && document.getElementById('loading').hidden);
    await page.evaluate(() => { __MS.start('ward'); __MS.menu('levelup'); });
    assert.equal(await page.evaluate(() => __MS.G.rerolls), 2, 'Reload restores discovered zones');
    await shot('04-two-zones');
    await page.keyboard.press('r');
    assert.equal(await page.evaluate(() => __MS.G.rerolls), 1, 'Keyboard reroll spends a charge');
    assert.deepEqual(errors, []);
    console.log('PASS: Chrome button/keyboard rerolls, exhausted state, Blessings layout, saved discovery reload and no browser errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
