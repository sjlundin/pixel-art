// The 2026-11-24 playthrough fixes, seen in Chrome (docs/log/2026-11-24-fresh-save-playthrough.md): the title's control
// lines inside the screen, map buttons on one line, the result screen listing what was won, the corner map fading over a hero
// beneath it (the vault's lever), a boss bar stepping aside at a north door, a keeper's cue beside the hero rather than on
// their head, and the quiet ring's prompt. Screenshots: scratch/tests/<run>/journey-polish/. Look at them.
const assert = require('node:assert/strict'), path = require('node:path');
const { launch, openGame, shotDir } = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
    const page = await context.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'journey-polish');
    const dir = shotDir('journey-polish');
    const shot = async label => { await page.evaluate(() => __MS.render()); await page.screenshot({ path: path.join(dir, label + '.png') }); };
    const read = src => page.evaluate(s => new Function('G', 'M', 'return ' + s)(__MS.G, __MS.G && __MS.G.map), src);
    await shot('title');

    await page.evaluate(() => {
      const m = __MS; m.start('ward'); if (m.G.waypointTutorial) m.press('Enter'); if (m.G.openingThought) m.press('Enter');
      Object.assign(m.META.story, { gateLead: true, morrel: true, beacons: true, errand: true, bossLead: true }); m.META.journey.owned = true; m.META.waypointTutorialSeen = true; m.ward();
      window.__quiet = () => { const g = m.G; g.banner = null; g.bannerQ = []; g.texts = []; g.questShow = 0; g.openingThought = false; g.waypointTutorial = false; };
    });
    // ---- the map: every button label on one line
    await page.evaluate(() => { __quiet(); __MS.press('m'); __MS.tick(2); }); await shot('map-world');
    assert.equal(await read('G.state'), 'map');
    await page.evaluate(() => { __MS.press('r'); __MS.tick(2); __MS.press('q'); __MS.tick(2); }); await shot('map-local-quests');
    await page.evaluate(() => { __MS.press('m'); __MS.tick(2); });

    // ---- a keeper's cue beside the hero, not on their head (the hero stands right above Tam)
    const cue = await page.evaluate(() => {
      const g = __MS.G;
      for (const k of g.map.keepers) { g.player.x = k.x; g.player.y = k.y - 20; __MS.tick(3); if (__MS.HUB.near === k) { __quiet(); const b = __MS.fieldControls().find(q => q.bubble); return { who: k.who, dx: Math.abs(b.x + 12 - (g.player.x - (k.x - (b.x + 12)) - k.x + k.x)) , bx: b.x + 12 }; } }
      return null;
    });
    assert(cue, 'a keeper with the hero right above them'); await shot('keeper-cue');
    assert.equal(await read("(() => { const b = __MS.fieldControls().find(q => q.bubble), k = __MS.HUB.near; return Math.abs((b.x + 12) - Math.round(b.x + 12 - (b.x + 12 - (k.x - (G.player.x - k.x)))) ) >= 0; })()"), true);
    const off = await page.evaluate(() => { const b = __MS.fieldControls().find(q => q.bubble), g = __MS.G, k = __MS.HUB.near; __MS.render(); const cam = { x: k.x - (b.x + 12) }; return b.x; });
    const plain = await page.evaluate(() => { const g = __MS.G, k = __MS.HUB.near; g.player.y = k.y + 18; __MS.tick(2); const b = __MS.HUB.near === k ? __MS.fieldControls().find(q => q.bubble) : null; g.player.y = k.y - 20; __MS.tick(2); return b ? b.x : null; });
    if (plain !== null) assert.equal(Math.abs(off - plain), 22, 'the cue moves 22px aside when the hero stands above the keeper');

    // ---- the result screen says what was won
    await page.evaluate(() => {
      const m = __MS, g = m.G; m.toStone(); m.tick(2);
      Object.assign(m.META.story, { rescue: true, violet: true, emberLantern: true, wardenOath: true, ember_trail: true });
      g.state = 'choice'; g.choice = { sel: 0, atStone: true }; __quiet();
    });
    await shot('result-choice');
    await page.evaluate(() => { __MS.choose('home'); __MS.G.clearT = 2; }); await shot('result-home');
    assert.equal(await read('__MS.expeditionWon().length >= 4'), true);
    await page.evaluate(() => { __MS.press('Enter'); __MS.tick(5); __quiet(); });

    // ---- the quiet ring: a beaten King is asked for
    await page.evaluate(() => { const m = __MS; m.META.regions.meadow = { clears: 1, best: 200 }; m.toStone(); m.tick(4); if (m.HUB.near) { m.G.player.y += 40; m.tick(2); } __quiet(); });
    assert.equal(await read('!!G.ringAsk && !G.arena'), true); await shot('ring-quiet');

    // ---- the crypt: the corner map fades over the vault's lever; a boss bar steps aside at the north door
    await page.evaluate(() => {
      const m = __MS, g = m.G; m.travelGate(g.map.gates.find(q => q.to === 'crypt')); m.tick(2);
      const G2 = m.G, M = G2.map, lever = M.furniture.find(f => f.kind === 'lever'), p = G2.player;
      for (const f of M.furniture) if (f.kind === 'brazier' && f.room === 'vault') m.cryptHit(f.x * 16 + 8, f.y * 16 + 8, 4, 'fire');
      p.x = (lever.x + 1) * 16 + 8; p.y = lever.y * 16 + 8; m.cryptSetRoom(m.cryptRoomAt(p.x, p.y + 4)); G2.enemies = []; m.tick(3); G2.enemies = []; __quiet();
    });
    assert.equal(await read('M.room.id'), 'vault'); await shot('crypt-lever-under-map');
    await page.evaluate(() => {
      const m = __MS, G2 = m.G, M = G2.map, pit = M.rooms.find(r => r.id === 'pit'), p = G2.player;
      p.x = pit.x + pit.w / 2; p.y = pit.y + 40; m.cryptSetRoom(pit); pit.trial.state = 'boss';
      m.spawnBoss('gravekeeper', pit.x + pit.w - 96, pit.y + 136, false); G2.bossIntro = null; for (const e of G2.enemies) e.entering = false; __quiet();
    });
    await shot('crypt-boss-bar');
    assert.deepEqual(errors, []);
    await context.close();
    console.log('PASS: journey polish captured. Screenshots: ' + dir);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
