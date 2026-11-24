// The Drowned Vaults (B2 of the Sunken Crypt) in the real game in Chrome: every B2 room, then each B2 mechanic before, during
// and after it works, driven by real keys where a player would use them (Q for the ember, Shift to roll, arrows to walk; the
// debug API places the hero and ticks the clock). It asserts: the Lightless Vault is dark until its braziers burn, the lever
// opens the sluice and the water falls only once the hero stands in the cistern, a cracked slab shakes, drops, costs a heart
// and comes back, the causeway can be crossed at a walk, the spring heals once, and the Gravekeeper shows his slam and his
// skulls before they land. Screenshots: scratch/tests/<run>/crypt-b2/. Look at them.
const assert = require('node:assert/strict'), path = require('node:path');
const { launch, openGame, shotDir } = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'crypt-b2');
    const dir = shotDir('crypt-b2');
    const shot = async label => { await page.evaluate(() => __MS.render()); await page.screenshot({ path: path.join(dir, label + '.png') }); };
    const tick = n => page.evaluate(k => __MS.tick(k), n);
    const read = src => page.evaluate(s => new Function('G', 'M', 'return ' + s)(__MS.G, __MS.G.map), src);
    const hold = async (k, cond, max = 240) => { await page.keyboard.down(k); const n = await page.evaluate(([src, m]) => { const c = new Function('G', 'M', 'return ' + src); let i = 0; while (i < m && !c(__MS.G, __MS.G.map)) { __MS.tick(1); i++; } return i; }, [cond, max]); await page.keyboard.up(k); return n; };
    await page.evaluate(() => {
      const m = __MS, G0 = () => m.G;
      m.start('ward'); if (G0().waypointTutorial) m.press('Enter');
      G0().reg.meadow.state = 'cleared'; m.tick(1);
      m.travelGate(G0().map.gates.find(q => q.to === 'crypt'));
      m.META.story.emberLantern = true;
      window.__put = (tx, ty, face) => {
        const g = G0(), M = g.map, q = g.player; q.x = tx * 16 + 8; q.y = ty * 16 + 8; q.roll = null; q.rollCd = 0; if (face) q.face = face;
        m.cryptSetRoom(m.cryptRoomAt(q.x, q.y + 4)); M.room.seen = true; g.enemies = []; g.projectiles = []; g.texts = []; g.hazards = [];
        g.banner = null; g.bannerQ = []; g.questShow = 0; g.roomShift = null; g.floorFade = null; g.pitFall = null; g.itemGet = null; if (g.state === 'itemget') g.state = 'play';
        m.tick(2); return M.room.id;
      };
      window.__quiet = () => { const g = G0(); g.banner = null; g.bannerQ = []; g.texts = []; g.questShow = 0; };
    });
    const room = id => page.evaluate(i => { const r = __MS.G.map.rooms.find(q => q.id === i); return { x: r.tx, y: r.ty }; }, id);
    const put = (x, y, face) => page.evaluate(([a, b, f]) => __put(a, b, f), [x, y, face]);

    // ---- 1. the rooms, as a player first sees them
    const L = await room('landing'), C = await room('cistern'), V = await room('vault'), Ga = await room('gallery'), S = await room('spring'), P = await room('pit');
    for (const [id, o, lx, ly] of [['landing', L, 15, 8], ['cistern', C, 15, 5], ['vault', V, 22, 10], ['gallery', Ga, 14, 8], ['spring', S, 14, 8], ['pit', P, 14, 4]]) {
      if (id === 'pit') await page.evaluate(() => { __MS.G.map.rooms.find(r => r.id === 'pit').trial.state = 'done'; });   // a look at the room, not the fight
      assert.equal(await put(o.x + lx, o.y + ly), id); await page.evaluate(() => __quiet()); await shot('room-' + id);
    }
    await page.evaluate(() => { __MS.G.map.rooms.find(r => r.id === 'pit').trial.state = 'idle'; });

    // ---- 2. the Lightless Vault: dark, then a brazier lit by a real ember (Q) opens a pool of light and wakes what slept in it
    await put(V.x + 22, V.y + 6, { x: 1, y: 0 }); await page.evaluate(() => __quiet());
    assert.equal(await read('G.enemies.length'), 0, 'nothing wakes far from the hero in the dark');
    await shot('vault-dark');
    const litN = () => read("M.furniture.filter(f => f.kind === 'brazier' && f.room === 'vault' && f.lit).length");
    await page.evaluate(() => { __MS.G.emberCd = 0; }); await page.keyboard.press('q'); await tick(30);
    assert.equal(await litN(), 1, 'the ember lights the vault brazier beside the hero'); await tick(240);
    assert.equal(await litN(), 1, 'and it stays lit'); await page.evaluate(() => __quiet()); await shot('vault-one-brazier');
    await page.evaluate(() => { for (const f of __MS.G.map.furniture) if (f.kind === 'brazier' && f.room === 'vault') __MS.cryptHit(f.x * 16 + 8, f.y * 16 + 8, 4, 'fire'); __MS.G.enemies = []; __MS.tick(2); __quiet(); });
    await put(V.x + 8, V.y + 7); await page.evaluate(() => { __MS.G.enemies = []; __quiet(); }); await shot('vault-lit-lever');

    // ---- 3. the lever (a real roll into it) opens the sluice; the cistern drains in front of the hero
    const lever = await read("(f => ({ x: f.x, y: f.y }))(M.furniture.find(f => f.kind === 'lever'))");
    await put(lever.x + 1, lever.y, { x: -1, y: 0 });
    await page.keyboard.down('ArrowLeft'); await tick(1); await page.keyboard.down('Shift'); await tick(10); await page.keyboard.up('Shift'); await page.keyboard.up('ArrowLeft');
    assert.equal(await read('M.drained && !!M.drain'), true, 'the lever opens the sluice'); await shot('lever-pulled');
    const south = await read("(d => ({ x: d.x, y: d.y }))(M.doors.find(d => d.id === 'cistern-pit'))");
    assert.equal(await read(`M.solid[${south.y - 2} * M.tw + ${south.x}]`), 1, 'the water waits for the hero');
    await put(C.x + 15, C.y + 7, { x: 0, y: 1 }); await shot('drain-0-start');
    await tick(70); await shot('drain-1-edges'); await tick(70); await shot('drain-2-mid'); await tick(50); await shot('drain-3-last');
    await tick(120); assert.equal(await read('!M.drain'), true, 'the drain ends'); assert.equal(await read(`M.solid[${south.y - 2} * M.tw + ${south.x}]`), 0, 'the way south is open');
    await page.evaluate(() => __quiet()); await shot('drain-4-dry');

    // ---- 4. the Sinking Gallery: a slab shakes under a standing hero, drops, and the fall costs a heart; then it grows back
    await put(Ga.x + 3, Ga.y + 7); await put(Ga.x + 6, Ga.y + 8);
    await page.evaluate(() => { const p = __MS.G.player; p.inv = 0; p.hp = p.maxHp; __MS.G.mods.guardCd = 0; });
    const hp0 = await read('G.player.hp');
    await tick(12); assert.equal(await read(`M.crumble.get(${Ga.y + 8} * M.tw + ${Ga.x + 6}) > 0`), true, 'the slab shakes under the hero'); await shot('gallery-shake');
    await tick(30); assert.equal(await read(`M.get(${Ga.x + 6}, ${Ga.y + 8})`), 'O', 'then it drops'); assert.equal(await read('!!G.pitFall'), true, 'and the hero falls'); await tick(12); await shot('gallery-falling');
    await tick(40); assert.equal(await read('G.player.hp'), hp0 - 2, 'a fall costs one heart'); assert.equal(await read('!G.pitFall && M.get(Math.floor(G.player.x / 16), Math.floor((G.player.y + 5) / 16))'), 'D', 'and wakes the hero on solid ground');
    await shot('gallery-after-fall');
    await tick(60 * 4 + 20); await shot('gallery-slab-returning'); await tick(60);
    assert.equal(await read(`M.get(${Ga.x + 6}, ${Ga.y + 8})`), 'x', 'the slab grows back');
    // a walk across with a real key: nobody falls who keeps moving
    await put(Ga.x + 3, Ga.y + 8, { x: 1, y: 0 }); await page.evaluate(() => { const p = __MS.G.player; p.inv = 0; p.hp = p.maxHp; });
    const frames = await hold('ArrowRight', `G.player.x > ${(Ga.x + 14) * 16}`, 400);
    assert(frames < 400, 'the hero reaches the fork island'); assert.equal(await read('G.player.hp === G.player.maxHp && !G.pitFall'), true, 'without a fall'); await shot('gallery-crossed');

    // ---- 5. the Forgotten Spring: glowing, then a hurt hero steps in (real key) and it gives its one blessing
    await page.evaluate(() => { __MS.cryptBreakSecret(__MS.G.map.doors.find(d => d.id === 'spring-gallery')); __MS.tick(40); });
    const sp = await read("(f => ({ x: f.x, y: f.y }))(M.spring)");
    await put(sp.x + 4, sp.y + 1, { x: -1, y: 0 }); await page.evaluate(() => { const p = __MS.G.player; p.hp = 1; p.y -= 9; __quiet(); }); await shot('spring-glowing');   // level with the middle of the pool
    await hold('ArrowLeft', 'M.spring.used', 200);
    assert.equal(await read('!!M.spring.used && G.player.hp === G.player.maxHp'), true, 'the spring heals fully'); await tick(20); await shot('spring-blessing');
    await tick(200); await page.evaluate(() => { __MS.G.player.hp = 1; __MS.tick(30); __quiet(); });
    assert.equal(await read('G.player.hp'), 1, 'once an expedition'); await shot('spring-still');

    // ---- 6. the Gravekeeper: walk into the pit (real key), the room seals, and both attacks are shown before they land
    await page.evaluate(() => { const p = __MS.G.player; p.hp = p.maxHp; p.inv = 1e9; });
    await put(south.x, south.y - 1, { x: 0, y: 1 }); await hold('ArrowDown', "M.room && M.room.id === 'pit' && !G.roomShift", 600);
    for (let i = 0; i < 600 && await read('!!G.bossIntro'); i += 10) await tick(10);
    assert.equal(await read("G.enemies.find(e => e.boss)?.type"), 'gravekeeper', 'the Gravekeeper guards the pit'); await page.evaluate(() => __quiet()); await shot('gravekeeper-wakes');
    let saw = { toss: false, slam: false };
    for (let i = 0; i < 900 && !saw.toss; i++) { await tick(1); if (await read('M.skulls.length > 0')) { saw.toss = true; await tick(18); await shot('gravekeeper-skulls'); } }
    assert(saw.toss, 'he lobs skulls at a hero out of reach');
    assert.equal(await read("G.hazards.filter(h => h.kind === 'circle').length >= 3"), true, 'every skull has its landing circle on the ground');
    await page.evaluate(() => { const g = __MS.G, e = g.enemies.find(q => q.boss), p = g.player; g.hazards = []; g.map.skulls = []; p.x = e.x - 34; p.y = e.y + 6; e.pat.state = 'walk'; e.pat.t = 0; e.wind = 0; });
    for (let i = 0; i < 240 && !saw.slam; i++) { await tick(1); if (await read("G.enemies.find(e => e.boss).pat.state === 'slam'")) { saw.slam = true; await tick(22); await shot('gravekeeper-slam'); } }
    assert(saw.slam, 'he slams the shovel at a hero within reach');
    await page.evaluate(() => { const g = __MS.G, e = g.enemies.find(q => q.boss); e.hp = Math.floor(e.maxHp * 0.45); __MS.tick(20); });
    assert.equal(await read("G.enemies.filter(e => e.type === 'skeleton').length"), 3, 'below half health he calls three skeletons, once'); await shot('gravekeeper-buried');
    await page.evaluate(() => { __MS.killEnemy(__MS.G.enemies.find(e => e.boss)); __MS.tick(30); });
    assert.equal(await read("!M.furniture.find(f => f.kind === 'bigchest').hidden"), true, 'his fall raises the big chest'); await shot('gravekeeper-falls');

    assert.deepEqual(errors, []);
    await context.close();
    console.log('PASS: the Drowned Vaults: 6 rooms and every B2 mechanic captured. Screenshots: ' + dir);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
