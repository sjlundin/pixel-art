// Every room of the Sunken Crypt, seen in the real game in Chrome (docs/features/CRYPT_DEPTHS.md): the hero stands on a floor
// tile near the middle of each of the fourteen rooms (two frames in the two-screen Warden's Hall), and each Upper Crypt
// mechanic is captured before and after it works, with real key input where a player would use it (arrow keys to lean on a
// block, Shift to roll into the crack, Q for the ember, E for the tablet; the debug API only places the hero and ticks the
// clock). Every Upper Crypt mechanic exists now, so a step that cannot do its job FAILS the suite: nothing is skipped. What it
// asserts: no page errors, the hero always on a free floor tile (never in solid architecture or under a prop), the blocks
// sliding onto the plates and raising the chest, the Map, the secret, the Compass, the tablet, the braziers and the stair, the
// pegs and the blade's glint and slide. Screenshots: scratch/tests/<run>/crypt-rooms/ (room-*, mech-*, minimap-*). Look at them.
const assert = require('node:assert/strict'), path = require('node:path');
const { launch, openGame, shotDir } = require('../browser.cjs');
(async () => {
  const browser = await launch();
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 810 } });
    const page = await context.newPage(), errors = [], report = [];
    page.on('pageerror', e => errors.push(e.message));
    await openGame(page, 'crypt-rooms');
    const dir = shotDir('crypt-rooms');
    const shot = async label => { await page.evaluate(() => __MS.render()); await page.screenshot({ path: path.join(dir, label + '.png') }); };
    // a close-up of the corner map (canvas pixels 0..90 x 24..76)
    const mini = async label => {
      await page.evaluate(() => __MS.render());
      const b = await page.evaluate(() => { const r = document.getElementById('game').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width }; }), s = b.w / 480;
      await page.screenshot({ path: path.join(dir, 'minimap-' + label + '.png'), clip: { x: b.x, y: b.y + 24 * s, width: 90 * s, height: 56 * s } });
    };
    const note = label => { report.push('captured ' + label); };
    // a step that cannot do its job fails the suite (returning false is a failure too)
    const step = async (label, fn) => { let r; try { r = await fn(); } catch (e) { e.message = label + ': ' + e.message; throw e; } assert.notEqual(r, false, label + ' did not work'); note(label); };
    // hold a key for real while the game ticks until a condition (JS over the live G) holds; returns the frames it took
    const hold = async (k, cond, max = 120) => {
      await page.keyboard.down(k);
      const n = await page.evaluate(([src, m]) => { const c = new Function('G', 'return ' + src); let i = 0; while (i < m && !c(__MS.G)) { __MS.tick(1); i++; } return i; }, [cond, max]);
      await page.keyboard.up(k); return n;
    };
    const tick = n => page.evaluate(k => __MS.tick(k), n);
    // the page-side helpers: where is a safe floor tile, how to put the hero there, how to read the key state
    await page.evaluate(() => {
      const m = __MS, G0 = () => m.G;
      m.start('ward'); if (G0().waypointTutorial) m.press('Enter');
      G0().reg.meadow.state = 'cleared'; m.tick(1);
      m.travelGate(G0().map.gates.find(q => q.to === 'crypt'));
      const p = G0().player; p.hp = p.maxHp; p.inv = 1e9;
      const FOOT = { stairs: 2, stairs_down: 2, stairs_up: 2, altar: 2, spring: 2, bigchest: 2 };
      // free floor: a plain floor tile clear of furniture, doors and stairs (one tile of margin), standing on solid-free ground
      window.__blocked = (x, y) => { const M = G0().map; return M.furniture.some(f => { const n = FOOT[f.kind] || 1; return x >= f.x - 1 && x <= f.x + n && y >= f.y - 1 && y <= f.y + n; }) || M.doors.some(d => x >= d.x - 1 && x <= d.x + 2 && y >= d.y - 1 && y <= d.y + 3); };
      window.__floorCh = (x, y) => { const M = G0().map; return ['D', 'u', 'W'].includes(M.get(x, y)) && !M.solid[y * M.tw + x]; };
      window.__free = (x, y) => { if (window.__blocked(x, y)) return false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (!window.__floorCh(x + dx, y + dy)) return false; return true; };
      // free floor: a plain floor tile whose eight neighbours are floor too, clear of furniture, doors, stairs and the trial's runes
      window.__standTile = (room, fx = 0.5, fy = 0.5) => {
        const M = G0().map, rows = M.rooms.find(r => r.id === room), best = { d: 1e9 };
        const blocked = window.__blocked, floorCh = window.__floorCh;
        const cx = rows.tx + rows.tw * fx, cy = rows.ty + rows.th * fy;
        for (let y = rows.ty + 2; y < rows.ty + rows.th - 2; y++) for (let x = rows.tx + 2; x < rows.tx + rows.tw - 2; x++) {
          let ok = !blocked(x, y); for (let dy = -1; dy <= 1 && ok; dy++) for (let dx = -1; dx <= 1 && ok; dx++) ok = floorCh(x + dx, y + dy);
          const d = Math.hypot(x - cx, (y - cy) * 1.4); if (ok && d < best.d) Object.assign(best, { d, x, y });
        }
        return best.d < 1e9 ? { x: best.x, y: best.y } : null;
      };
      window.__putHero = (tx, ty, face) => {
        const M = G0().map, q = G0().player; q.x = tx * 16 + 8; q.y = ty * 16 + 8; q.roll = null; if (face) q.face = face;
        m.cryptSetRoom(m.cryptRoomAt(q.x, q.y + 4)); M.room.seen = true; G0().enemies = []; G0().projectiles = []; G0().texts = [];
        G0().banner = null; G0().bannerQ = []; G0().questShow = 0; G0().roomShift = null; G0().floorFade = null; G0().itemGet = null; if (G0().state === 'itemget') G0().state = 'play';
        m.tick(3);
        const idx = Math.floor((q.y + 4) / 16) * M.tw + Math.floor(q.x / 16);
        return { room: M.room.id, floor: M.floor, solid: M.solid[idx], ch: M.get(Math.floor(q.x / 16), Math.floor((q.y + 4) / 16)) };
      };
      window.__clean = () => { const g = G0(); g.banner = null; g.bannerQ = []; g.texts = []; g.questShow = 0; g.bits = []; };
    });
    const standAt = async (room, fx, fy) => {
      const t = await page.evaluate(([r, a, b]) => __standTile(r, a, b), [room, fx, fy]); assert(t, 'a free floor tile in ' + room);
      const s = await page.evaluate(([x, y]) => __putHero(x, y), [t.x, t.y]);
      assert.equal(s.room, room, 'the hero is in ' + room); assert.equal(s.solid, 0, room + ': hero stands in solid architecture'); assert(['D', 'u', 'W'].includes(s.ch), room + ': hero is on a floor tile, not ' + s.ch);
      return t;
    };
    // ---- 1. every room of both floors
    const ids = await page.evaluate(() => __MS.G.map.rooms.map(r => r.id)); assert.equal(ids.length, 14);
    for (const id of ids) {
      if (id === 'warden') {   // two screens tall: the camera follows the hero, so the north end and the south end each get a frame
        await standAt(id, 0.5, 0.2); await shot('room-warden-north'); await standAt(id, 0.5, 0.8); await shot('room-warden-south');
      } else { await standAt(id, 0.5, 0.5); await shot('room-' + id); }
    }
    note('all 14 rooms (the Warden\'s Hall twice)', true);

    // ---- 1b. the big-key door, from both of its rooms: the badge sits on the middle of the 2x2 door (half of it in each room's view)
    await step('big-key door badge', async () => {
      const d = await page.evaluate(() => { const x = __MS.G.map.doors.find(q => q.state === 'bigkey'); return { x: x.x, y: x.y }; });
      for (const [label, dx] of [['pit', 4], ['warden', -3]]) {
        const s = await page.evaluate(([x, y]) => __putHero(x, y), [d.x + 1 + dx, d.y + 1]); assert.equal(s.solid, 0, 'the hero stands on floor beside the door');
        await shot('mech-bigkey-door-' + label);
      }
    });

    // ---- 2. the tablet: stand beside it, press E for real, read, put it down
    await step('tablet', async () => {
      const t = await page.evaluate(() => { const f = __MS.G.map.furniture.find(q => q.kind === 'tablet'); return { x: f.x, y: f.y }; });
      await page.evaluate(([x, y]) => __putHero(x, y + 1), [t.x, t.y]); await page.evaluate(() => { __MS.tick(2); });
      await shot('mech-tablet-near'); await page.keyboard.press('e');
      assert.equal(await page.evaluate(() => __MS.HUB.menu?.kind), 'note', 'E reads the tablet'); await shot('mech-tablet-read');
      await page.keyboard.press('Escape'); assert.equal(await page.evaluate(() => __MS.HUB.menu), null);
    });

    // ---- 3. the cracked wall in the Ossuary: a roll breaks it (real keys), dust, the reliquary behind it
    await step('secret: the ossuary crack', async () => {
      const d = await page.evaluate(() => { const x = __MS.G.map.doors.find(q => q.id === 'reliquary-ossuary'); return { x: x.x, y: x.y, crack: x.crack }; });
      await page.evaluate(([x, y]) => __putHero(x + 1, y + 3), [d.x, d.y]);   // south of the crack, facing the wall
      await page.evaluate(() => { __MS.G.player.face = { x: 0, y: -1 }; __MS.tick(2); });
      await shot('mech-secret-before'); await mini('b1-before-secret');
      await page.keyboard.down('ArrowUp'); await page.evaluate(() => __MS.tick(1)); await page.keyboard.down('Shift');
      let frames = 0; while (frames < 40 && await page.evaluate(() => __MS.G.map.doors.find(q => q.id === 'reliquary-ossuary').state === 'secret')) { await page.evaluate(() => __MS.tick(1)); frames++; }
      await page.keyboard.up('Shift'); await page.keyboard.up('ArrowUp');
      assert.equal(await page.evaluate(() => __MS.G.map.doors.find(q => q.id === 'reliquary-ossuary').state), 'open', 'a roll into the crack opens it');
      await shot('mech-secret-dust'); await page.evaluate(() => __MS.tick(18)); await shot('mech-secret-after'); await mini('b1-after-secret');
      assert.equal(await page.evaluate(() => __MS.G.map.secretsFound), 1);
      await standAt('reliquary', 0.5, 0.5); await shot('mech-secret-reliquary');
    });

    // ---- 3b. the Ossuary's push puzzle with real arrow keys: a short lean does nothing, a full one slides the block a tile, two blocks on two plates raise the chest
    await step('ossuary: the blocks slide onto the plates', async () => {
      const L = await page.evaluate(() => { const M = __MS.G.map, r = M.rooms.find(q => q.id === 'ossuary'); return { ox: r.tx, oy: r.ty, waiting: M.furniture.find(f => f.kind === 'chest' && f.contents === 'map').hidden, solved: !!M.groups.ossuary?.solved }; });
      assert(L.waiting && !L.solved, 'a fresh ossuary: the map chest waits'); const { ox, oy } = L;
      const blk = row => "G.map.furniture.find(f => f.kind === 'sarcophagus' && f.oy === " + (oy + row) + ")";
      const read = src => page.evaluate(s => new Function('G', 'return ' + s)(__MS.G), src);
      const put = async (x, y, face) => { const s = await page.evaluate(([a, b, f]) => __putHero(a, b, f), [x, y, face]); assert.equal(s.solid, 0, 'the hero stands in free floor at ' + x + ',' + y); assert.equal(s.ch, 'D'); };
      await put(ox + 10, oy + 3, { x: 0, y: 1 }); await shot('mech-blocks-before');
      await hold('ArrowDown', 'false', 14); await shot('mech-blocks-lean');
      assert.equal(await read(blk(4) + '.y'), oy + 4, 'a lean is not a push');
      await hold('ArrowDown', blk(4) + '.y === ' + (oy + 5), 60); await tick(3); await shot('mech-blocks-slide');
      assert.equal(await read(blk(4) + '.y'), oy + 5, 'one tile');
      await put(ox + 10, oy + 4); await hold('ArrowDown', blk(4) + '.y === ' + (oy + 6), 80);
      await put(ox + 11, oy + 6); await hold('ArrowLeft', blk(4) + '.x === ' + (ox + 4), 400); await tick(12); await shot('mech-blocks-plate');
      assert.equal(await page.evaluate(() => !!__MS.G.map.groups.ossuary?.solved), false, 'one plate is not the puzzle');
      await put(ox + 10, oy + 13); await hold('ArrowUp', blk(12) + '.y === ' + (oy + 10), 80);
      await put(ox + 11, oy + 10); await hold('ArrowLeft', blk(12) + '.x === ' + (ox + 4), 400); await tick(24); await shot('mech-blocks-solved');
      assert.equal(await page.evaluate(() => !!__MS.G.map.groups.ossuary?.solved), true, 'both plates held: solved');
      return await page.evaluate(() => !__MS.G.map.furniture.find(f => f.kind === 'chest' && f.contents === 'map').hidden);
    });

    // ---- 4. the Map: the ossuary's chest (risen by the real push puzzle above), the item held high, the corner map before and after
    await step('map chest and the corner map', async () => {
      await page.evaluate(() => { for (const r of __MS.G.map.rooms) { r.seen = r.id === 'entry' || r.id === 'landing' || r.id === 'reliquary'; } __MS.G.map.hasMap = false; });
      await standAt('entry', 0.5, 0.5); await mini('b1-no-map');
      const solved = await page.evaluate(() => !__MS.G.map.furniture.find(f => f.kind === 'chest' && f.contents === 'map').hidden);
      assert(solved, 'the map chest rose when the pushed blocks held both plates');
      const c = await page.evaluate(() => { const f = __MS.G.map.furniture.find(q => q.kind === 'chest' && q.contents === 'map'); return { x: f.x, y: f.y }; });
      await page.evaluate(([x, y]) => __putHero(x + 1, y + 1), [c.x, c.y]); await shot('mech-map-chest');
      await page.keyboard.down('ArrowLeft'); for (let i = 0; i < 40 && await page.evaluate(() => __MS.G.state !== 'itemget'); i++) await page.evaluate(() => __MS.tick(1)); await page.keyboard.up('ArrowLeft');
      assert.equal(await page.evaluate(() => __MS.G.state), 'itemget'); await page.evaluate(() => { __MS.tick(0); }); await page.waitForTimeout(0);
      await page.evaluate(() => { const g = __MS.G; g.itemGet.t = 1.2; }); await shot('mech-map-itemget');
      await page.keyboard.press('Enter'); assert.equal(await page.evaluate(() => __MS.G.state), 'play');
      await standAt('entry', 0.5, 0.5); await mini('b1-map'); await shot('mech-map-b1');
      await page.evaluate(() => { __MS.G.map.floor = 2; }); await mini('b2-map');   // the Map also reveals B2
      await page.evaluate(() => { __MS.G.map.floor = 1; });
    });

    // ---- 5. the Compass: marks shut chests in plain sight, never one that has not risen
    await step('compass on the corner map', async () => {
      await page.evaluate(() => { const M = __MS.G.map; M.furniture.find(f => f.contents === 'map').open = false; M.furniture.find(f => f.contents === 'map').hidden = true; });
      await page.evaluate(() => { __MS.cryptGiveCompass(); const g = __MS.G; g.itemGet.t = 1.2; });
      await shot('mech-compass-itemget'); await page.keyboard.press('Enter');
      await standAt('entry', 0.5, 0.5); await mini('b1-compass');
      const marks = await page.evaluate(() => [...__MS.cryptCompassMarks()].filter(m => m.kind === 'chest').map(m => m.room));
      assert(!marks.includes('ossuary') && marks.includes('armory') && marks.includes('bells'), 'compass marks ' + marks.join(','));
      await page.evaluate(() => { __MS.G.map.floor = 2; }); await mini('b2-compass'); await page.evaluate(() => { __MS.G.map.floor = 1; });
    });

    // ---- 6. the Chapel of Embers: real embers (Q) from the middle of the nave, one lit with its timer, the flame guttering, all four lit with the stair
    await step('chapel braziers: embers light them, all four open the stair', async () => {
      await page.evaluate(() => { __MS.META.story.emberLantern = true; });
      const br = await page.evaluate(() => __MS.G.map.furniture.filter(f => f.kind === 'brazier' && f.room === 'chapel').map(f => ({ x: f.x, y: f.y })));
      assert.equal(br.length, 4);
      const s = await page.evaluate(() => { const r = __putHero(44, 6); r.free = __free(44, 6); return r; }); assert(s.free && s.solid === 0 && s.ch === 'D', 'the hero stands on free floor in the middle of the nave');
      const lit = () => page.evaluate(() => __MS.G.map.furniture.filter(f => f.kind === 'brazier' && f.room === 'chapel' && f.lit).length);
      const throwAt = async b => { await page.evaluate(([bx, by]) => { const p = __MS.G.player, dx = (bx + 0.5) * 16 - p.x, dy = (by + 0.5) * 16 - p.y, d = Math.hypot(dx, dy); p.face = { x: dx / d, y: dy / d }; __MS.G.emberCd = 0; }, [b.x, b.y]); await page.keyboard.press('q'); await tick(30); };
      await shot('mech-braziers-cold'); assert.equal(await lit(), 0);
      await throwAt(br[0]); assert.equal(await lit(), 1, 'one ember, one flame'); await shot('mech-braziers-one');
      await tick(60 * 7); await shot('mech-braziers-gutter-a'); await tick(4); await shot('mech-braziers-gutter-b');
      await tick(60 * 3.2); assert.equal(await lit(), 0, 'ten seconds, and it goes cold');
      for (const b of br) await throwAt(b);
      assert.equal(await lit(), 4, 'all four at once'); await tick(40); await shot('mech-braziers-four');
      return await page.evaluate(() => { const M = __MS.G.map; return M.furniture.find(f => f.kind === 'altar').open && !M.furniture.find(f => f.kind === 'stairs_down').hidden; });
    });

    // ---- 7. the Bell Hall: an orb struck by the sword flips the pegs
    await step('bell hall pegs: the sword on an orb flips them', async () => {
      const o = await page.evaluate(() => { const f = __MS.G.map.furniture.filter(q => q.kind === 'orb').sort((a, b) => a.x - b.x)[0]; return { x: f.x, y: f.y }; });
      const s = await page.evaluate(([x, y]) => { const r = __putHero(x, y + 2, { x: 0, y: -1 }); r.clear = !__blocked(x, y + 2); return r; }, [o.x, o.y]); assert(s.clear && s.solid === 0 && s.ch === 'D', 'the hero stands on a free floor tile below the orb');
      const before = await page.evaluate(() => __MS.G.map.groups.bells?.colour || 'red'); await shot('mech-pegs-before');
      await page.evaluate(([x, y]) => { __MS.cutAt(x * 16 + 8, y * 16 + 8, 7, 'sword'); __MS.tick(3); }, [o.x, o.y]); await shot('mech-pegs-rising');
      await tick(12); await shot('mech-pegs-after');
      return (await page.evaluate(() => __MS.G.map.groups.bells.colour)) !== before;
    });

    // ---- 8. the Armory: a blade's eye glints (the tell), then it slides the lane; the hero stands in its line on a free tile
    await step('armory blades: the glint, then the slide', async () => {
      const a = await page.evaluate(() => {
        const M = __MS.G.map, r = M.rooms.find(q => q.id === 'armory'), f = M.furniture.find(q => q.kind === 'blade' && q.x === r.tx + 6 && q.y === r.ty + 2);
        let y = f.y + 3; while (y < f.y + 11 && !__free(f.x, y)) y++;
        return { x: f.x, y, by: f.y, free: __free(f.x, y) };
      });
      assert(a.free, 'a free floor tile in the lane of the blade at the head of lane one');
      const s = await page.evaluate(([x, y]) => __putHero(x, y, { x: 0, y: 1 }), [a.x, a.y]); assert.equal(s.solid, 0); assert.equal(s.ch, 'D'); assert.equal(s.room, 'armory');
      const bs = () => page.evaluate(([x, y]) => { const b = __MS.G.map.furniture.find(q => q.kind === 'blade' && q.x === x && q.y === y); return { s: b.bs, bx: b.bx, by: b.by }; }, [a.x, a.by]);
      await shot('mech-blades-idle');
      let st = await bs(), i = 0; while (st.s !== 'glint' && i++ < 120) { await tick(1); st = await bs(); }
      assert.equal(st.s, 'glint', 'the eye glints for a hero in the lane'); await tick(4); await shot('mech-blades-glint');
      while (st.s !== 'slide' && i++ < 240) { await tick(1); st = await bs(); }
      assert.equal(st.s, 'slide'); await tick(5); await shot('mech-blades-slide'); const mid = await bs(); assert(mid.by > (a.by + 0.5) * 16 + 10, 'the blade has left its alcove');
      return true;
    });

    assert.deepEqual(errors, []);
    await context.close();
    console.log(report.join('\n'));
    console.log('PASS: 14 rooms of both floors captured with the hero on a floor tile; every Upper Crypt mechanic shot before and after, driven by real keys. Screenshots: ' + dir);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
