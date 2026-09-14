// NODE_PATH must include Playwright. Exercise movement and actual sprite draw order.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
(async () => {
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 810}}), errors = [];
    await page.emulateMedia({reducedMotion: 'reduce'});
    page.on('pageerror', e => errors.push(e.message));
    const html = fs.readFileSync(path.join(root, 'demo/index.html'), 'utf8')
      .replace('const DBG = /[?&]dbg/.test(location.search);', 'const DBG = true;')
      .replace('tick, render: dbgRender,', 'sheets, footBlocked, drawServiceLabel, ctx, tick, render: dbgRender,')
      .replaceAll('requestAnimationFrame(loop)', '0');
    await page.route('http://prop-depth.test/**', r => r.fulfill({contentType: 'text/html', body: html}));
    await page.goto('http://prop-depth.test/');
    await page.waitForFunction(() => window.__MS && document.getElementById('loading').hidden);
    const failures = await page.evaluate(() => {
      const ms = __MS, failures = [], draws = [];
      ms.start('ward');
      for (const [name, sheet] of Object.entries(ms.sheets)) {
        const draw = sheet.drawFrame;
        sheet.drawFrame = function(f, x, y, o) {
          draws.push({name, x, y});
          return draw.call(this, f, x, y, o);
        };
      }
      const checkOrder = (prop, front, label) => {
        draws.length = 0; ms.render();
        const actor = draws.findIndex(d => d.name === ms.G.hero.sheet && d.x === ms.G.player.x);
        const asset = draws.findIndex(d => d.name === prop.d.s && d.x === prop.x);
        if (actor < 0 || asset < 0 || (front ? actor <= asset : actor >= asset)) failures.push(label);
      };
      for (const hero of ['pip', 'fern', 'violet']) {
        ms.G.hero = ms.HEROES[hero];
        for (const name of ['apothecary', 'library', 'smithy', 'hero_hall', 'tavern', 'market_stall', 'zen_maple']) {
          const prop = ms.G.map.props.find(p => p.name === name);
          ms.inspect(prop.tx, prop.ty + 2);
          // Walk north into the building: the feet must stop at its front edge.
          for (let i = 0; i < 6; i++) ms.inspectStep(0, -1);
          if (ms.G.player.y !== (prop.ty + 1) * 16 - 2 || ms.footBlocked(ms.G.player.x, ms.G.player.y)) {
            failures.push(`${hero}/${name}: front collision`);
          }
          checkOrder(prop, true, `${hero}/${name}: clipped at front collision boundary`);
          if (prop.d.menu) {
            const boxes = [], fill = ms.ctx.fillRect;
            ms.ctx.fillRect = function(x, y, w, h) { boxes.push({x, y, w, h}); return fill.call(this, x, y, w, h); };
            ms.drawServiceLabel();
            ms.ctx.fillRect = fill;
            const roof = (prop.ty + 1) * 16 - ms.sheets[prop.d.s].h * (prop.d.scale || 1);
            if (!boxes.length || boxes.some(b => b.y + b.h > roof)) failures.push(`${hero}/${name}: label covers doorway`);
          }
          // Side overlap crosses the same depth boundary, even with the center behind it.
          ms.G.player.x = prop.x + Math.ceil(prop.d.solid[0] / 2) * 16 + 4;
          for (const [offset, front] of [[-9, false], [-8, true], [-2, true], [8, true]]) {
            ms.G.player.y = prop.sy + offset;
            checkOrder(prop, front, `${hero}/${name}: side offset ${offset}`);
          }
          ms.G.player.x = prop.x;
          ms.G.player.y = (prop.ty - prop.d.solid[1] + 1) * 16 - 9;
          checkOrder(prop, false, `${hero}/${name}: should remain behind asset`);
        }
      }
      ms.G.hero = ms.HEROES.pip;
      ms.META.story.morrel = true;
      const prop = ms.G.map.props.find(p => p.name === 'apothecary');
      ms.inspect(prop.tx, prop.ty + 2);
      for (let i = 0; i < 6; i++) ms.inspectStep(0, -1);
      ms.G.banner = null;
      ms.render();
      return failures;
    });
    const out = path.join(root, 'scratch/prop-depth');
    fs.mkdirSync(out, {recursive: true});
    await page.locator('#game').screenshot({path: path.join(out, 'apothecary-front.png')});
    assert.deepEqual(errors, [], 'Browser errors');
    assert.deepEqual(failures, [], 'Prop depth regression');
    console.log('PASS: three heroes at seven assets; front collision, side depth transitions, rear occlusion, and Chrome render.');
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode = 1;});
