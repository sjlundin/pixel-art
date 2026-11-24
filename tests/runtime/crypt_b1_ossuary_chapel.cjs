// B1's two furniture puzzles, driven with real key presses (src/game/crypt_blocks.js, crypt_fire.js):
//  * the Ossuary: three sarcophagi, two plates. Lean on a block for 0.35 s and it slides a tile; a wall, another block, a
//    doorway, a chest that has yet to rise or a beast stop it; both plates carrying a block raises the map chest; leaving
//    the room unsolved puts the blocks back, leaving it solved keeps them.
//  * the Chapel of Embers: the ember (Q) lights a cold brazier for 10 s; all four at once opens the altar onto the stair down.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = ms.G, p = g.player;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const walk = (k, until, max = 600) => { key('keydown', k); let i = 0; while (i < max && !until()) { ms.tick(1); i++; } key('keyup', k); ms.tick(14); return i; };
  const room = id => g.map.rooms.find(r => r.id === id);
  const at = (tx, ty, dx = 8, dy = 8) => { p.x = tx * 16 + dx; p.y = ty * 16 + dy; g.map.room = ms.cryptRoomAt(p.x, p.y + 4); g.enemies = []; ms.tick(1); };
  const solidAt = (x, y) => g.map.solid[y * g.map.tw + x];
  assert(ms.SLICE, 'the default game');

  g.reg.meadow.state = 'cleared'; ms.tick(1);
  ms.travelGate(g.map.gates.find(q => q.to === 'crypt'));
  assert.equal(g.regionKey, 'crypt'); p.hp = p.maxHp = 60;
  const M = g.map, oss = room('ossuary'), oy = oss.ty;
  room('hall').trial.state = 'done';   // the hall is not under test: no shutters when we walk through it
  const blocks = M.furniture.filter(f => f.kind === 'sarcophagus'), plates = M.furniture.filter(f => f.kind === 'plate' && f.room === 'ossuary');
  const chest = M.furniture.find(f => f.kind === 'chest' && f.group === 'ossuary');
  assert.equal(blocks.length, 3); assert.equal(plates.length, 2); assert(chest.hidden && solidAt(chest.x, chest.y) === 0, 'the map chest waits');
  const bA = blocks.find(f => f.ox === 10 && f.oy === oy + 4), bB = blocks.find(f => f.ox === 10 && f.oy === oy + 12), bC = blocks.find(f => f.ox === 13);
  const plateA = plates.find(f => f.y === oy + 6), plateB = plates.find(f => f.y === oy + 10), laneA = oy + 6, laneB = oy + 10;
  assert(blocks.every(f => solidAt(f.x, f.y) === 1), 'a block is solid');
  // a test helper, not a game path: stand a block somewhere (the solid table follows, as it does in the game)
  const place = (f, x, y) => { M.solid[f.y * M.tw + f.x] = 0; f.x = x; f.y = y; f.slide = 0; M.solid[y * M.tw + x] = 1; ms.markSolidDirty(); };
  const lean = (k, frames) => { key('keydown', k); ms.tick(frames); key('keyup', k); ms.tick(1); };

  // ---- leaning is not pushing: a quarter second against a block moves nothing; a third of a second moves it one tile
  at(10, oy + 3);
  lean('ArrowDown', 14); assert.equal(bA.y, oy + 4, '0.23 s of leaning does not move it');
  at(10, oy + 3);
  key('keydown', 'ArrowDown'); let i = 0; while (bA.y === oy + 4 && i++ < 90) ms.tick(1); key('keyup', 'ArrowDown');
  assert.equal(bA.y, oy + 5, 'a pushed block slides one tile'); assert(i >= 19 && i <= 32, 'after about a third of a second (' + i + ' frames)');
  assert.equal(solidAt(10, oy + 4), 0, 'its old tile is free'); assert.equal(solidAt(10, oy + 5), 1, 'and its new one is solid');
  ms.tick(30); assert.equal(bA.y, oy + 5, 'letting go leaves it where it is');
  at(10, oy + 4); walk('ArrowDown', () => bA.y === laneA, 200); assert.equal(bA.y, laneA, 'the block comes down into the push lane');
  assert.equal(p.y > bA.y * 16 - 4 ? 'no overlap' : 'ok', 'ok', 'the hero stays behind it');

  // ---- walls, blocks, doorways, a hidden chest and a beast all stop a block: it jolts, thunks and stays
  const stays = (f, x, y, why) => { assert(f.x === x && f.y === y, why + ' (block at ' + f.x + ',' + f.y + ')'); };
  place(bC, 9, oy + 8); at(12, oy + 8); lean('ArrowLeft', 50); stays(bC, 8, oy + 8, 'the pillar wall at x 7 stops it');   // 9 -> 8, then the wall
  place(bB, 15, oy + 8); place(bC, 13, oy + 8); at(16, oy + 8); lean('ArrowLeft', 50); stays(bB, 14, oy + 8, 'another block stops it');
  place(bB, 28, oy + 8); at(27, oy + 8); lean('ArrowRight', 60); stays(bB, 28, oy + 8, 'a doorway stops it');
  place(bB, 3, oy + 8); at(4, oy + 8); lean('ArrowLeft', 60); stays(bB, 3, oy + 8, 'a chest that has not yet risen keeps its tile');
  place(bB, 20, oy + 8); const e = ms.spawnEnemy('skeleton', 19 * 16 + 8, (oy + 8) * 16 + 5); e.x = 19 * 16 + 8; e.y = (oy + 8) * 16 + 5; e.speed = 0; at(21, oy + 8); g.enemies.push(e);
  key('keydown', 'ArrowLeft'); for (let k = 0; k < 60; k++) { e.x = 19 * 16 + 8; e.y = (oy + 8) * 16 + 5; ms.tick(1); } key('keyup', 'ArrowLeft'); stays(bB, 20, oy + 8, 'a beast in the way stops it'); g.enemies = [];
  place(bB, 10, oy + 12); place(bC, 13, oy + 8);
  // ---- no softlock: one block may park in front of the east door, the second may not seal the way out (the reset only runs on leaving)
  place(bC, 27, oy + 8); at(26, oy + 8); lean('ArrowRight', 40); stays(bC, 28, oy + 8, 'the first block may park by the door');
  place(bB, 27, oy + 9); at(26, oy + 9); lean('ArrowRight', 60); stays(bB, 27, oy + 9, 'a second block may not close the other tile of the doorway');
  { const seen = new Set(), q = [[26, oy + 9]], door = M.doors.find(d => d.id === 'ossuary-hall'); seen.add((oy + 9) * M.tw + 26);
    while (q.length) { const [x, y] = q.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * M.tw + nx; if (seen.has(k) || (solidAt(nx, ny) && !(nx >= door.x && nx < door.x + 2 && ny >= door.y && ny < door.y + 2))) continue; seen.add(k); q.push([nx, ny]); } }
    assert(seen.has(door.y * M.tw + door.x - 0) || seen.has((door.y + 1) * M.tw + door.x), 'the doorway can still be reached on foot'); }
  place(bB, 10, oy + 12); place(bC, 13, oy + 8);

  // ---- the lane: block A west through the gap in the pillar wall onto the northern plate, where the wall behind holds it
  at(11, laneA); walk('ArrowLeft', () => bA.x === 4, 600);
  assert.equal(bA.x, 4); assert.equal(bA.y, laneA); assert(plateA.held && plateA.pressed, 'a block holds the plate');
  assert(!M.groups.ossuary?.solved, 'one plate is not the puzzle');
  at(5, laneA); lean('ArrowLeft', 60); stays(bA, 4, laneA, 'the wall behind the plate stops it');

  // ---- the hero's weight presses a plate down but does not hold it
  at(plateB.x, plateB.y); ms.tick(2);
  assert(plateB.pressed && !plateB.held, 'standing on a plate presses it; only a block holds it'); at(14, oy + 2); ms.tick(2); assert(!plateB.pressed);

  // ---- leaving the room unsolved puts every block back, on the floor as well
  M.keys = 1; at(27, oy + 8); walk('ArrowRight', () => M.room.id === 'hall' && !g.roomShift, 400);
  assert.equal(M.room.id, 'hall', 'out through the hall door'); assert.equal(M.doors.find(d => d.id === 'ossuary-hall').state, 'open');
  for (const f of blocks) assert(f.x === f.ox && f.y === f.oy, 'the blocks are back where the layout put them');
  assert(!plateA.held && solidAt(4, laneA) === 0 && blocks.every(f => solidAt(f.x, f.y) === 1), 'and the floor knows it');
  walk('ArrowLeft', () => M.room.id === 'ossuary' && !g.roomShift, 400); assert.equal(M.room.id, 'ossuary');
  ms.tick(60);

  // ---- solve it with the keyboard: A to the northern plate, B (pushed north into its lane) to the southern one
  at(10, oy + 3); walk('ArrowDown', () => bA.y === laneA, 200); at(11, laneA); walk('ArrowLeft', () => bA.x === 4, 600); assert(plateA.held);
  at(10, oy + 13); walk('ArrowUp', () => bB.y === laneB, 200); assert.equal(bB.y, laneB, 'the southern block pushed north into its lane');
  assert(chest.hidden && !M.groups.ossuary?.solved);
  at(11, laneB); walk('ArrowLeft', () => bB.x === 4, 600); ms.tick(10);
  assert(plateB.held && plateA.held); assert(M.groups.ossuary.solved, 'both plates held: solved'); assert(!chest.hidden, 'the map chest rises');
  assert.match(g.banner.msg, /PLATES/, 'it says so'); assert.equal(solidAt(chest.x, chest.y), 1, 'the chest is solid');
  assert(blocks.filter(f => f !== bC).every(f => f.x === 4), 'the two blocks sit on the plates'); assert(bC.x === 13 && bC.y === oy + 8, 'the spare is where it stood');
  // a solved puzzle stays solved: out and back in, the blocks are as left
  at(27, oy + 8); walk('ArrowRight', () => M.room.id === 'hall' && !g.roomShift, 400);
  assert(bA.x === 4 && bB.x === 4 && M.groups.ossuary.solved, 'a solved puzzle keeps its blocks'); walk('ArrowLeft', () => M.room.id === 'ossuary' && !g.roomShift, 400);
  at(chest.x + 1, chest.y); walk('ArrowLeft', () => g.state === 'itemget', 80); assert.equal(g.state, 'itemget'); assert(M.hasMap, 'the Map chest pays the Map'); ms.tick(70); ms.press('Enter');

  // ---- the debug route lands both blocks on the plates too
  { const ms2 = await load({ search: '?dbg=1' }), g2 = ms2.G; g2.reg.meadow.state = 'cleared'; ms2.tick(1); ms2.travelGate(g2.map.gates.find(q => q.to === 'crypt'));
    assert(ms2.cryptSolve('ossuary')); const pl = g2.map.furniture.filter(f => f.kind === 'plate'), bk = g2.map.furniture.filter(f => f.kind === 'sarcophagus');
    assert(pl.every(pp => bk.some(b => b.x === pp.x && b.y === pp.y)), 'cryptSolve(ossuary) shows a block on each plate'); }
  ms.render();

  // ================================================================ the Chapel of Embers
  const braz = M.furniture.filter(f => f.kind === 'brazier' && f.room === 'chapel'), altar = M.furniture.find(f => f.kind === 'altar'), stair = M.furniture.find(f => f.kind === 'stairs_down');
  assert.equal(braz.length, 4); assert(braz.every(f => !f.lit && f.burn === 10), 'four cold braziers, ten seconds each');
  const lit = () => braz.filter(f => f.lit).length;
  // a real ember from the middle of the nave: face the brazier (one step toward it), press Q
  const throwAt = f => {
    at(44, 6); const dx = (f.x + 0.5) * 16 - p.x, dy = (f.y + 0.5) * 16 - p.y, d = Math.hypot(dx, dy);
    p.face = { x: dx / d, y: dy / d }; g.emberCd = 0; ms.press('q'); ms.tick(30);
  };

  // without the lantern: cold, a line on the message row, and Q does nothing
  ms.META.story.emberLantern = false; g.banner = null; g.bannerQ = [];
  at(41, 5); ms.tick(3); assert(g.banner && /BRAZIERS STAND COLD/.test(g.banner.msg), 'a line when the braziers are cold and you have no flame');
  p.face = { x: 0, y: -1 }; g.emberCd = 0; ms.press('q'); ms.tick(30); assert.equal(lit(), 0, 'no lantern, no fire');

  // with it: one ember lights one brazier, which burns ten seconds and not a second more
  ms.META.story.emberLantern = true;
  throwAt(braz[0]); assert(braz[0].lit && braz[0].burnT > 9 && braz[0].burnT <= 10, 'the ember lights a brazier'); assert.equal(lit(), 1); assert(!altar.open);
  // the tell: from three seconds out the flame sputters (the sheet's `cold` frame cuts in), before that it burns steadily
  const anims = n => { const out = new Set(), sh = ms.sheets.crypt_brazier, orig = sh.draw, bx = (braz[0].x + 0.5) * 16, by = (braz[0].y + 1) * 16 - sh.h / 2; sh.draw = function (a, t, x, y, ...r) { if (x === bx && y === by) out.add(a); return orig.call(this, a, t, x, y, ...r); }; try { for (let i = 0; i < n; i++) { ms.tick(1); ms.render(); } } finally { sh.draw = orig; } return out; };
  ms.tick(60 * 4); assert([...anims(30)].join() === 'burn' && braz[0].burnT > 4, 'five seconds from the end it burns steadily');
  ms.tick(60 * 2); const late = anims(60); assert(late.has('cold') && late.has('burn') && braz[0].burnT > 1.5 && braz[0].burnT < 3.1, 'the last three seconds flicker (' + [...late] + ', ' + braz[0].burnT.toFixed(2) + ' s left)');
  assert(braz[0].lit, 'still burning');
  ms.tick(60 * 3.1); assert(!braz[0].lit, 'ten seconds, and it is cold again');
  // the puzzle is simultaneity: three at once is not enough, and each dies on its own clock
  throwAt(braz[0]); throwAt(braz[1]); throwAt(braz[2]); assert.equal(lit(), 3); assert(!altar.open, 'three are not four');
  ms.tick(60 * 11); assert.equal(lit(), 0, 'they all die');
  throwAt(braz[0]); ms.tick(60 * 9); throwAt(braz[1]); throwAt(braz[2]); throwAt(braz[3]);
  assert(!braz[0].lit && !altar.open, 'if the first has died by the time the fourth is lit, nothing opens');
  ms.tick(60 * 11);
  // a second ember tops a clock up
  throwAt(braz[3]); ms.tick(60 * 8); const left = braz[3].burnT; throwAt(braz[3]); assert(braz[3].burnT > left + 5, 'a second ember refreshes it'); ms.tick(60 * 11);
  // the real thing: the ember recharges in 0.7 s, so ten seconds are enough for four
  M.groups.chapel.hint = 0;
  for (const f of braz) throwAt(f);
  assert.equal(lit(), 4); assert(altar.open, 'all four lit at once: the altar grinds aside'); assert(M.groups.chapel.solved);
  assert(!stair.hidden && solidAt(44, 3) === 0, 'the stair shows and the way is open'); assert.match(g.banner.msg, /ALTAR GRINDS ASIDE/);
  ms.tick(60 * 15); assert.equal(lit(), 4, 'a solved chapel stays lit');
  ms.render();

  // light and darkness: a lit brazier cuts a pool, and its reach wakes a pack that sleeps in the dark
  const fire = ms.CRYPT_MECH.find(m => m.id === 'fire'), pools = []; fire.light((x, y, r, a) => pools.push([x, y, r, a]));
  assert.equal(pools.length, 4, 'one pool of light per lit brazier'); assert(pools.every(q => q[2] > 64), 'wider than a torch');
  const bx = (braz[0].x + 0.5) * 16, by = (braz[0].y + 0.5) * 16;
  assert(fire.lit(bx + 30, by) && !fire.lit(bx + 200, by), 'lit(x, y): a lit brazier\'s reach, for the packs that wake in light');

  // a stay-lit brazier (burn 0, the vault's) never goes out, and a group with nothing to open is not solved by lighting it
  { const f = { kind: 'brazier', x: 3, y: 3, room: 'entry', group: 'vault', burn: 0, id: 99, hidden: false, lit: false }; M.furniture.push(f);
    fire.hit(3 * 16 + 8, 3 * 16 + 8, 10, 'fire'); ms.tick(60 * 30); assert(f.lit, 'burn 0 stays lit'); assert(!M.groups.vault?.solved); M.furniture.pop(); }
  // leaving an unsolved chapel douses its timed braziers (a fresh crypt: solved chapels keep their fire)
  { const ms3 = await load({ search: '?dbg=1' }), g3 = ms3.G, p3 = g3.player; g3.reg.meadow.state = 'cleared'; ms3.tick(1); ms3.travelGate(g3.map.gates.find(q => q.to === 'crypt'));
    ms3.META.story.emberLantern = true; const b = g3.map.furniture.find(f => f.kind === 'brazier' && f.room === 'chapel');
    p3.x = 44 * 16 + 8; p3.y = 6 * 16 + 8; g3.map.room = ms3.cryptRoomAt(p3.x, p3.y + 4); ms3.tick(1);
    ms3.CRYPT_MECH.find(m => m.id === 'fire').hit(b.x * 16 + 8, b.y * 16 + 8, 10, 'fire'); assert(b.lit);
    ms3.CRYPT_MECH.forEach(m => m.leave?.(g3.map.room)); assert(!b.lit, 'leaving the chapel puts its fires out'); }
  console.log('crypt b1 ossuary + chapel ok');
})().catch(e => { console.error(e); process.exit(1); });
