const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 960, height: 540 } }), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    const html = fs.readFileSync(path.join(__dirname, '../demo/index.html'), 'utf8')
      .replace('const DBG = /[?&]dbg/.test(location.search);', 'const DBG = true;')
      .replaceAll('requestAnimationFrame(loop)', '0');
    await page.route('http://boss.test/**', route => route.fulfill({ contentType: 'text/html', body: html }));
    await page.goto('http://boss.test/');
    await page.waitForFunction(() => window.__MS && document.getElementById('loading').hidden);
    const out = path.join(__dirname, '../scratch/boss-intro'); fs.mkdirSync(out, { recursive: true });
    for (const type of ['king_shroomp', 'ww_hollow_oak_boss', 'grand_spook', 'bone_knight']) {
      await page.evaluate(type => {
        const ms = __MS; ms.start('ward'); ms.toStone();
        ms.spawnBoss(type, ms.G.player.x + 60, ms.G.player.y + 20, false);
      }, type);
      for (const [phase, frames] of [['rise', 75], ['impact', 30], ['ready', 100]]) {
        await page.evaluate(frames => { __MS.tick(frames); __MS.render(); }, frames);
        await page.locator('#game').screenshot({ path: path.join(out, `${type}-${phase}.png`) });
      }
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.evaluate(() => { __MS.tick(1); __MS.render(); });
    assert.deepEqual(errors, []);
    console.log('PASS: Chromium renders all four entrances at rise, impact and ready, plus reduced motion; no browser errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
