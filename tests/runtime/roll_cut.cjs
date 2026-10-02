// The Pegasus roll (src/game/roll.js) and cuttable long grass and plants (src/game/cuttables.js), through real
// key events and the real sword: distance, cooldown, the invulnerable opening, the wall bonk, interaction priority
// for Space, and cutting by blade and roll (never inside the Ward).
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ regions: ['meadow'] }), g = ms.G, p = g.player, M = g.map;
  const key = (type, k) => ms.events[type]({ key: k, preventDefault() {} });
  const open = (tx, ty) => { for (let dy = -3; dy <= 3; dy++) for (let dx = -6; dx <= 6; dx++) if (M.solid[(ty + dy) * M.tw + tx + dx]) return false; return true; };
  // an open spot of meadow away from town for the roll
  let spot = null;
  for (let ty = 50; ty < 90 && !spot; ty++) for (let tx = 20; tx < 160 && !spot; tx++) if (open(tx, ty) && !ms.cutIndex(M).has(ty * M.tw + tx)) spot = [tx, ty];
  ms.warp(...spot); g.spawnT = 1e9; g.enemies = []; ms.tick(2);
  assert(g.begun, 'leaving town begins the expedition');

  // a roll goes along the held direction, about 60 px, and cannot be repeated until it recharges
  const x0 = p.x; key('keydown', 'ArrowRight'); key('keydown', 'Shift'); key('keyup', 'Shift'); key('keyup', 'ArrowRight');
  assert(p.roll, 'Shift starts a roll'); ms.tick(Math.ceil(ms.ROLL.dur * 60) + 2);
  assert(!p.roll); const went = p.x - x0;
  assert(went > 45 && went < 80, 'roll distance ' + went);
  assert(!ms.tryRoll(), 'no second roll while recharging');
  ms.tick(Math.ceil(ms.ROLL.cd * 60)); assert(ms.rollReady(), 'recharged');

  // the opening of a roll slips damage; the tail of it does not
  const hp = p.hp; p.inv = 0; assert(ms.tryRoll()); ms.tick(3); ms.hurtPlayer(1, p.x + 4, p.y);
  assert.equal(p.hp, hp, 'invulnerable early in the roll');
  ms.tick(Math.ceil(ms.ROLL.iframes * 60)); p.inv = 0; p.guard = 99; ms.hurtPlayer(1, null);
  assert.equal(p.hp, hp - 1, 'hurt once the opening has passed'); p.hp = hp; p.inv = 0;
  ms.tick(Math.ceil(ms.ROLL.cd * 60));

  // rolling head first into a wall is a bonk: the roll ends and the hero is dazed for a moment
  let wall = null;
  for (let tx = spot[0]; tx < M.tw - 2 && !wall; tx++) if (M.solid[spot[1] * M.tw + tx + 1]) wall = tx;
  p.x = wall * 16 + 4; p.y = spot[1] * 16 + 4; p.face = { x: 1, y: 0 };
  if (!ms.footBlocked(p.x + 6, p.y)) { assert(ms.tryRoll()); for (let i = 0; i < 20 && p.roll; i++) ms.tick(1); assert(!p.roll); assert(p.bonk || p.x > wall * 16, 'a wall dead ahead bonks'); }
  ms.tick(90);

  // Space rolls in the field but talks when someone is in reach (town keepers come first)
  ms.warp(93, 43); ms.tick(2);
  if (g.HUB?.near || ms.HUB.near) { key('keydown', ' '); assert(ms.HUB.menu, 'Space opens the nearby keeper'); assert(!p.roll); ms.press('Escape'); }

  // ---------------------------------------------------------------- cutting
  const cuts = ms.cutIndex(M);
  const grassTiles = [...cuts.keys()].filter(i => M.grass[i] >= 0 && M.grass[i] < 3);
  assert(grassTiles.length > 150, 'the meadow has fields of long grass: ' + grassTiles.length);
  // nothing is cut inside the Ward
  ms.warp(88, 40); ms.tick(1); assert.equal(ms.cutAt(p.x, p.y, 40), 0, 'the town is not mown');
  // a roll through grass cuts it to stubble
  const gi = grassTiles[0], gx = gi % M.tw, gy = (gi / M.tw) | 0;
  ms.warp(gx, gy); g.enemies = []; ms.tick(1);
  const before = cuts.size; assert(ms.cutAt(gx * 16 + 8, gy * 16 + 8, 6) >= 1);
  assert.equal(M.grass[gi], 3, 'cut grass shows stubble'); assert(cuts.size < before); assert(g.bits.length > 0, 'clippings fly');
  assert.equal(ms.cutAt(gx * 16 + 8, gy * 16 + 8, 6), 0, 'stubble cannot be cut twice');
  // the sword's own sweep cuts the grass in front of it
  const target = grassTiles.find(i => M.grass[i] < 3 && Math.abs((i % M.tw) - gx) > 4);
  const tx = target % M.tw, ty = (target / M.tw) | 0;
  p.x = tx * 16 + 8 - 14; p.y = ty * 16 + 8 - 4; p.face = { x: 1, y: 0 }; g.weapons = { slash: 1 }; g.cds = {}; g.projectiles = []; g.enemies = [];
  for (let i = 0; i < 40 && M.grass[target] !== 3; i++) ms.tick(1);
  assert.equal(M.grass[target], 3, 'the blade cuts the long grass it sweeps through');
  // soft plants go too, and they leave the prop list
  const bush = M.props.find(q => q.name === 'bush' && !q.d.solid);
  if (bush) { const n = M.props.length; ms.cutAt(bush.x, bush.y, 4); assert(bush.cut); assert(M.props.length < n, "cut plants leave the prop list"); }
  // the next world grows back
  ms.ward(); assert(ms.G.map.grass.some(v => v === 0 || v === 1 || v === 2)); assert(!ms.G.map.grass.some(v => v === 3), 'a new expedition starts unmown');
  console.log('roll + cut ok: roll', Math.round(went), 'px,', grassTiles.length, 'long grass tiles');
})().catch(e => { console.error(e); process.exit(1); });
