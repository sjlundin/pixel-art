// The sealed crypt stair, its sign and the one-line message row, in Chrome with real keys: the spore door is drawn,
// the reason sits alone on the row, E at the sign opens it as a note (a menu: update.js holds the world), stacked banners
// take turns. Screenshots: scratch/tests/<run>/crypt-seal/.
const assert = require('node:assert/strict'), path = require('node:path');
const { launch, openGame, shotDir } = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
    const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'crypt-seal');
    const shot = async label => { await page.evaluate(() => __MS.render()); await page.screenshot({ path: path.join(shotDir('crypt-seal'), label + '.png') }); };
    // every string drawn on the game canvas in one frame, to prove nothing else shares the row
    const drawn = () => page.evaluate(() => { const m = __MS, out = [], draw = m.ctx.fillText; m.ctx.fillText = function (s, ...a) { out.push(String(s)); return draw.call(this, s, ...a); }; try { m.render(); } finally { m.ctx.fillText = draw; } return [...new Set(out)]; });
    await page.evaluate(() => {
      const m = __MS; m.start('ward'); if (m.G.waypointTutorial) m.press('Enter');
      Object.assign(m.META.story, { gateLead: true, morrel: true });
      const gate = m.G.map.gates.find(q => q.to === 'crypt'); m.warp(gate.tx, gate.ty + 4); m.tick(1); if (m.G.waypointTutorial) m.press('Enter');
      m.G.enemies = []; m.G.spawnT = 1e9; m.G.texts = [];
      m.G.player.x = gate.x; m.G.player.y = gate.y + 22; m.G.banner = null; m.G.bannerQ = []; m.G.questShow = 0; m.tick(2);
    });
    await shot('01-sealed-door');
    const rowAtDoor = (await drawn()).filter(s => /SEALED|LIES BEYOND|THE SUNKEN CRYPT/.test(s));
    assert.deepEqual(rowAtDoor, ['SEALED BY THE KING\'S SPORES - READ THE SIGN'], 'one line at the door: ' + rowAtDoor.join('|'));
    // walk to the sign and read it with the real E key
    await page.evaluate(() => { const m = __MS, s = m.G.map.keepers.find(k => k.role === 'sign'); m.warp((s.x - 8) / 16, (s.y - 8) / 16 + 1); m.tick(1); });
    await shot('02-at-sign');
    await page.keyboard.press('e');
    assert.equal(await page.evaluate(() => __MS.HUB.menu?.kind), 'note', 'E reads the sign');
    await shot('03-reading');
    await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => __MS.HUB.menu), null);
    // two banners at once: only one is ever on screen
    await page.evaluate(() => { const m = __MS; m.G.questShow = 6; m.banner('BEACON 1 / 3 LIT', '#fee761'); m.banner('THE FORD CAMP IS YOURS. YOU MAY SET OUT FROM HERE.', '#2ce8f5'); });
    const both = (await drawn()).filter(s => /BEACON 1|FORD CAMP|YOU MAY SET OUT/.test(s));
    assert(both.length && both.every(s => /FORD CAMP|YOU MAY SET OUT/.test(s)), 'the newest banner alone: ' + both.join('|'));
    await shot('04-one-banner');
    // the King falls: the seal is gone
    await page.evaluate(() => { const m = __MS, gate = m.G.map.gates.find(q => q.to === 'crypt'); m.G.reg.meadow.state = 'cleared'; m.G.banner = null; m.G.bannerQ = []; m.G.questShow = 0; m.G.player.x = gate.x; m.G.player.y = gate.y + 22; m.tick(2); });
    await shot('05-open-stair');
    assert.equal(await page.evaluate(() => __MS.G.map.props.find(p => p.name === 'crypt_entrance').d.a), 'idle');
    assert.deepEqual(errors, []); await context.close();
    console.log('PASS: sealed spore door + one row line, E reads the sign over a frozen world, stacked banners show one at a time, open stair after the King.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
