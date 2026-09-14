// NODE_PATH must include Playwright. Renders the built game in real Chromium.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..'), out = path.join(root, 'scratch/weapon-review');
(async () => {
  fs.mkdirSync(out, {recursive: true});
  const browser = await chromium.launch({channel: 'chrome', headless: true});
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 810}}), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    let html = fs.readFileSync(path.join(root, 'demo/index.html'), 'utf8')
      .replace('const DBG = /[?&]dbg/.test(location.search);', 'const DBG = true;')
      .replace('tick, render: dbgRender,', 'ctx, back, sheets, present, drawSnowflake, drawSword, drawWeaponTrail, drawWeaponAccent, drawOrbitWeapons, updateWeapons, updateProjectiles, tick, render: dbgRender,');
    // Fixed simulation steps; the browser must not advance between screenshots.
    html = html.replaceAll('requestAnimationFrame(loop)', '0');
    await page.setContent(html, {waitUntil: 'load'});
    await page.waitForFunction(() => window.__MS && document.getElementById('loading').hidden);
    await page.evaluate(() => {__MS.start('ward'); __MS.inspect(90, 86);});
    for (const [name, keys, frames] of [
      ['ice-growing', ['ice_shard'], 24],
      ['ice-burst', ['ice_shard'], 49],
      ['return', ['boomerang', 'fireball', 'ice_shard'], 68],
      ['heavy', ['axe', 'hammer', 'bomb'], 28],
      ['magic', ['star', 'holy_book', 'lightning', 'orb'], 6],
    ]) {
      await page.evaluate(({keys, frames}) => {
        const ms = __MS, g = ms.G, p = g.player;
        Object.assign(g, {projectiles: [], enemies: [], fx: [], texts: [], cds: {}, weapons: Object.fromEntries(keys.map(k => [k, 3])), orbitA: 0, starPos: null, bookPos: null});
        for (let i = 0; i < 8; i++) {
          const a = i * Math.PI / 4;
          g.enemies.push({id: i + 1, type: 'shroomp', x: p.x + Math.cos(a) * 82, y: p.y + Math.sin(a) * 65,
            r: 6, hp: 10000, maxHp: 10000, kx: 0, ky: 0, hits: {}, at: 0, flash: 0});
        }
        ms.updateWeapons(0);
        for (let i = 0; i < frames; i++) {g.time += 1 / 60; ms.updateProjectiles(1 / 60);}
        g.texts = []; if (keys.length !== 1) g.fx = [];
        for (const f of g.fx) if (f.sheet === 'ice_bloom') f.t = 90;
        ms.render();
      }, {keys, frames});
      await page.locator('#game').screenshot({path: path.join(out, `${name}.png`)});
    }
    // A compact contact sheet uses the production draw functions and simulated
    // projectiles, with enough room to inspect each effect at integer scale.
    await page.evaluate(() => {
      const ms = __MS, g = ms.G, ctx = ms.ctx, keys = Object.keys(ms.WEAPONS);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false;
      ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, 480, 270);
      for (let index = 0; index < keys.length; index++) {
        const key = keys[index], x = (index % 4) * 120, y = Math.floor(index / 4) * 90;
        ctx.save(); ctx.beginPath(); ctx.rect(x + 1, y + 1, 118, 88); ctx.clip();
        ctx.fillStyle = '#263f38'; ctx.fillRect(x + 1, y + 1, 118, 88);
        for (let j = 0; j < 12; j++) {ctx.fillStyle = '#305044'; ctx.fillRect(x + 6 + (j * 31) % 106, y + 24 + (j * 17) % 58, 2, 1);}
        ctx.fillStyle = '#c0cbdc'; ctx.font = '7px monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(ms.WEAPONS[key].name.toUpperCase(), x + 6, y + 6);
        Object.assign(g, {projectiles: [], enemies: [], fx: [], texts: [], cds: {}, weapons: {[key]: 1}, orbitA: 0, starPos: null, bookPos: null});
        Object.assign(g.player, {x: x + 32, y: y + 58, face: {x: 1, y: 0}, flip: false});
        Object.assign(g.mods, {amount: 0, area: 1, dmg: 1});
        g.enemies.push({id: 1, type: 'shroomp', x: x + 95, y: y + 58, r: 6, hp: 10000, maxHp: 10000, kx: 0, ky: 0, hits: {}});
        ms.updateWeapons(0);
        const frames = key === 'lightning' ? 5 : key === 'slash' || key === 'whip' ? 9 : key === 'axe' ? 8 : key === 'fireball' ? 12 : 18;
        for (let j = 0; j < frames; j++) {g.time += 1 / 60; ms.updateProjectiles(1 / 60);}
        ms.sheets.garden_pip.draw('idle', 0, g.player.x, g.player.y);
        for (const pr of g.projectiles) {
          if (pr.type === 'ice_shard') ms.drawSnowflake(pr.x, pr.y, 5 + 7 * Math.min(1, pr.t / pr.bloomAt), pr.t * 2);
          else if (pr.type === 'slash') ms.drawSword(pr);
          else {
            ms.drawWeaponTrail(pr); ms.drawWeaponAccent(pr);
            const s = ms.sheets[pr.type];
            s.draw(pr.type === 'whip' ? 'swing' : s.first.name, pr.t * 1000, pr.x, pr.y, {rot: pr.rot, flip: pr.flip, scale: pr.scale});
          }
        }
        ms.drawOrbitWeapons('star', g.starPos, 32, 3.2, 'fly');
        ms.drawOrbitWeapons('holy_book', g.bookPos, 54, 2.1, 'idle');
        ctx.restore();
      }
      ms.present();
    });
    await page.locator('#game').screenshot({path: path.join(out, 'weapons.png')});
    assert.deepEqual(errors, [], 'no browser exceptions');
    console.log(`PASS: real-browser weapon renders; screenshots in ${out}`);
  } finally {await browser.close();}
})().catch(error => {console.error(error); process.exitCode = 1;});
