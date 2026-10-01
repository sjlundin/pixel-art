const assert = require('node:assert/strict');
const path = require('node:path');
const {launch, openGame, shotDir} = require('../browser.cjs');

(async () => {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport: {width: 1440, height: 810}}), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'upgrade-rewards', {query: 'dbg=1'});
    const dir = shotDir('upgrade-rewards');
    const shot = async name => {
      await page.evaluate(() => __MS.render());
      await page.screenshot({path: path.join(dir, name + '.png')});
    };
    const click = async (x, y) => {
      const r = await page.locator('#game').boundingBox();
      await page.mouse.click(r.x + x / 480 * r.width, r.y + y / 270 * r.height);
    };
    const snapshot = () => page.evaluate(() => {
      const g = __MS.G;
      return {state: g.state, time: g.time, level: g.level, xp: g.xp, next: g.xpNext,
        pending: g.pendingChoices.length, rerolls: g.rerolls, acorns: g.acorns,
        ranks: [...Object.values(g.weapons), ...Object.values(g.passives)].reduce((a, b) => a + b, 0)};
    });
    for (const compact of [false, true]) {
      const label = compact ? 'compact' : 'normal';
      await page.setViewportSize(compact ? {width: 640, height: 360} : {width: 1440, height: 810});
      await page.evaluate(() => {
        __MS.start('ward'); if (__MS.G.waypointTutorial) __MS.press('Enter');
        __MS.warp(88, 60); const g = __MS.G, p = g.player; g.spawnT = 1000;
        g.pickups = Array.from({length: 60}, () => ({kind: 'gem_red', v: 10, x: p.x, y: p.y, t: 0}));
        g.pickups.push({kind: 'chest', x: p.x, y: p.y, t: 0});
        __MS.tick(1);
      });
      const start = await snapshot();
      assert.equal(start.state, 'levelup'); assert.equal(start.pending, 9);
      assert.equal(start.level, 10); assert.equal(start.xp, 56);
      await shot(label + '-01-first-choice');
      // Keep a real movement key held while rerolling and accepting: combat stays paused.
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(50);
      await page.keyboard.up('ArrowRight');
      if (compact) await page.keyboard.press('r'); else await click(240, 243);
      const rerolled = await snapshot();
      assert.equal(rerolled.pending, 9); assert.equal(rerolled.ranks, start.ranks);
      assert.equal(rerolled.rerolls, 0); assert.equal(rerolled.time, start.time);
      for (let i = 0; i < 10; i++) {
        const before = await snapshot();
        const index = await page.evaluate(() => {
          const g = __MS.G;
          for (const c of g.choices) {
            const lv = c.type === 'weapon' ? g.weapons[c.key] : g.passives[c.key];
            if (c.type !== 'evo' && c.key !== 'potion' && c.lv !== (lv || 0)) throw Error('Stale queued card');
          }
          return g.choices.findIndex(c => c.key !== 'potion' && c.key !== 'coin');
        });
        assert(index >= 0);
        if (i % 3 === 0) await click(240, 80 + index * 58);
        else if (i % 3 === 1) await page.keyboard.press(String(index + 1));
        else {
          const selected = await page.evaluate(() => __MS.G.sel);
          for (let step = 0; step < (index - selected + 3) % 3; step++) await page.keyboard.press('ArrowRight');
          await page.keyboard.press('Enter');
        }
        const after = await snapshot();
        assert.equal(after.ranks, before.ranks + 1);
        if (i < 9) assert.equal(after.time, start.time, 'The live simulation stays paused between rewards');
        assert.equal(after.state, i === 9 ? 'play' : 'levelup');
        assert.equal(after.pending, Math.max(0, 8 - i));
        if (i === 0) await shot(label + '-02-next-choice');
        if (i === 8) await shot(label + '-03-chest-choice');
      }
      assert.equal((await snapshot()).acorns, 3);
      await shot(label + '-04-resumed');
      await page.evaluate(() => __MS.tick(2));
      assert.equal((await snapshot()).state, 'play');

      // An actual selected potion is followed immediately by another pending offer.
      for (const count of [0, 3, 4]) {
        await page.evaluate(count => {
          __MS.ward(); __MS.warp(88, 60);
          const g = __MS.G, p = g.player; g.spawnT = 1000;
          g.passives = Object.fromEntries(['might', 'area', 'cooldown', 'magnet'].slice(0, count).map(k => [k, 1]));
          p.hp = 1;
          g.pickups = [{kind: 'gem_red', v: 40, x: p.x, y: p.y, t: 0}];
          __MS.tick(1);
          for (let i = 0; i < 300 && !g.choices.some(c => c.key === 'potion'); i++) g.choices = __MS.rollChoices(false);
        }, count);
        const potion = await page.evaluate(() => __MS.G.choices.findIndex(c => c.key === 'potion'));
        assert(potion >= 0);
        await shot(`${label}-potion-${count}-before`);
        await click(240, 80 + potion * 58);
        const healed = await page.evaluate(() => {
          __MS.trace.text = []; __MS.render();
          return {hp: __MS.G.player.hp, maxHp: __MS.G.player.maxHp, passives: Object.keys(__MS.G.passives),
            state: __MS.G.state, pending: __MS.G.pendingChoices.length,
            header: __MS.trace.text.find(t => t.str.startsWith('CHOOSE A POWER')).str};
        });
        assert.equal(healed.hp, healed.maxHp); assert.equal(healed.passives.length, count);
        assert.equal(healed.state, 'levelup'); assert.equal(healed.pending, 0);
        assert(healed.header.endsWith(`ITEMS ${count}/4`));
        await shot(`${label}-potion-${count}-after`);
      }
    }
    for(const compact of [false,true]){
      await page.setViewportSize(compact?{width:640,height:360}:{width:1440,height:810});
      const before=await page.evaluate(()=>{
        const m=__MS;m.ward();m.G.player.hp=1;m.menu('levelup');
        for(let i=0;i<300&&!m.G.choices.some(c=>c.key==='heart');i++)m.G.choices=m.rollChoices(false);
        m.trace.text=[];m.render();return {index:m.G.choices.findIndex(c=>c.key==='heart'),max:m.G.player.maxHp,text:m.trace.text.map(t=>t.str).join(' ')};
      });
      assert(before.index>=0);assert(before.text.includes('+1 max heart; heal half a heart'));
      await shot(`${compact?'compact':'normal'}-heart-description`);
      await page.keyboard.press(String(before.index+1));
      const after=await page.evaluate(()=>({hp:__MS.G.player.hp,max:__MS.G.player.maxHp,heart:__MS.G.passives.heart}));
      assert.deepEqual(after,{hp:2,max:before.max+2,heart:1});
    }
    assert.deepEqual(errors, []);
    console.log('PASS: normal/compact repeated rewards, ten distinct real-input selections, pointer/keyboard rerolls, fresh cards, potion next-offer counts at 0/3/4 kinds. Synthetic pickup fixtures; no ordinary-play claim.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
