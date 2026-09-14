// Asset catalog only: preview controls and exported contracts; no game mutation.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { launch, serveRepo, shotDir, root } = require('../browser.cjs');

(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const errors = [], failed = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => { if (response.status() >= 400) failed.push(response.url()); });
    await serveRepo(page, 'arcana.test');
    await page.goto('http://arcana.test/export/arcana/index.html');
    await page.waitForFunction(() => items.length === 18 && items.every(i => i.img.complete && i.img.naturalWidth));
    await page.waitForFunction(() => document.querySelector('canvas').getContext('2d')
      .getImageData(0, 0, 192, 144).data.some(v => v));
    assert.equal(await page.locator('article').count(), 18);
    assert.equal(await page.locator('#play').innerText(), 'Play animation', 'Reduced motion starts paused');
    const before = await page.locator('canvas').first().evaluate(c => c.toDataURL());
    await page.locator('#play').click();
    await page.waitForFunction(previous => document.querySelector('canvas').toDataURL() !== previous, before);
    await page.locator('#play').click();
    assert.equal(await page.locator('#play').getAttribute('aria-pressed'), 'false');
    await page.locator('[data-name="arc_ui_slot"] select').selectOption('locked');
    await page.locator('[data-name="arc_ui_spells"] select').selectOption('wand');
    await page.locator('[data-name="arc_ui_dialogue"] select').selectOption('gift');
    await page.locator('#ground').selectOption('#3e8948');
    assert.equal(await page.locator('.art').first().evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(62, 137, 72)');
    await page.locator('#ground').selectOption('checker');
    await page.screenshot({ path: path.join(shotDir('arcana'), '01-catalog-desktop.png'), fullPage: true });
    await page.locator('[data-name="arc_ui_panel"]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(shotDir('arcana'), '02-menu-states.png') });
    const entries = JSON.parse(fs.readFileSync(path.join(root, 'export/manifest.json'))).filter(e => e.name.startsWith('arc_'));
    for (const entry of entries) {
      const data = JSON.parse(fs.readFileSync(path.join(root, 'export', entry.name + '.json')));
      assert.equal(data.frames.length, entry.frames, `${entry.name}: frame count`);
      assert.deepEqual(data.meta.frameTags.map(t => [t.name, t.from, t.to]), entry.anims.map(a => [a.name, a.from, a.to]));
      for (const anim of entry.anims) {
        for (let i = anim.from; i <= anim.to; i++) assert.equal(data.frames[i].duration, anim.dur);
      }
    }
    const links = await page.locator('a').evaluateAll(as => as.map(a => new URL(a.href).pathname));
    for (const link of links) assert.ok(fs.existsSync(path.join(root, link)), `Missing download ${link}`);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo(0, 0));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No mobile horizontal overflow');
    await page.screenshot({ path: path.join(shotDir('arcana'), '03-catalog-mobile.png') });
    assert.deepEqual(errors, []);
    assert.deepEqual(failed, []);
    console.log('PASS: 18 sheets, tags/timings/downloads, animated canvas, reduced motion, preview controls and mobile layout');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
