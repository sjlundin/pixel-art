// ------------------------------------------------------------ cuttables: grass and bushes give way to the blade
// Tall grass tiles and the soft plants (bushes, ferns, brambles, grass tufts) are cut by the sword's sweep and by
// a roll passing through them, leaving clippings and now and then a gem, an acorn or (when hurt) a heart. They
// grow back with the next world, so a cut field is this expedition only. Debris (`G.bits`) is presentation:
// a handful of short-lived pixels shared with the roll's dust and the crypt's pots.
const CUT_PROPS = {
  bush: '#3e8948', fern: '#63c74d', life_plants__short_grass: '#63c74d', life_plants__tall_grass: '#3e8948',
  life_plants__fern: '#63c74d', life_plants__clover: '#63c74d', ww_understory__fern: '#3e8948', ww_understory__fern_tall: '#3e8948',
  ww_understory__bramble: '#b55088', ww_understory__sorrel: '#63c74d', ww_understory__leaf_fan: '#3e8948',
};
// the long-grass sheet's frames: three tufts, then the stubble a cut leaves (null until that art is built)
let longGrassFrames;
function LONG_GRASS_FRAMES() {
  if (longGrassFrames === undefined && sheets.long_grass) longGrassFrames = ['tuft_a', 'tuft_b', 'tuft_c', 'stubble'].map(a => tframe('long_grass', a));
  return longGrassFrames || null;
}
function cutIndex(M) {
  if (M.cuts) return M.cuts;
  M.cuts = new Map();
  for (let i = 0; i < M.tw * M.th; i++) if ((M.grass[i] >= 0 && M.grass[i] < 3) || (M.deco[i] >= 0 && M.get(i % M.tw, (i / M.tw) | 0) === "'")) M.cuts.set(i, [{ tile: i, color: '#3e8948' }]);
  for (const q of M.props) {
    const color = CUT_PROPS[q.name]; if (!color || q.d.solid) continue;
    const i = q.ty * M.tw + q.tx, list = M.cuts.get(i) || [];
    list.push({ prop: q, color }); M.cuts.set(i, list);
  }
  return M.cuts;
}
// cut everything within `r` of (x, y); returns how many things fell
function cutAt(x, y, r, by) {
  if (!G.begun || inWard(G.player.x, G.player.y)) return 0;
  if (G.map.rooms) cryptHit(x, y, r, by);   // cracked walls, orbs, levers (crypt.js)
  const M = G.map, cuts = cutIndex(M); if (!cuts.size) return 0;
  let n = 0, grass = 0;
  const x0 = Math.floor((x - r) / TS), x1 = Math.floor((x + r) / TS), y0 = Math.floor((y - r) / TS), y1 = Math.floor((y + r) / TS);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * M.tw + tx, list = cuts.get(i); if (!list) continue;
    const cx = tx * TS + 8, cy = ty * TS + 8;
    if (Math.hypot(cx - x, cy - y) > r + 8) continue;
    for (const c of list) {
      if (c.pot) { if (!c.pot.broken) { smashPot(c.pot); n++; } continue; }
      if (c.prop) { c.prop.cut = true; M.props.splice(M.props.indexOf(c.prop), 1); }
      else if (M.grass[c.tile] >= 0) M.grass[c.tile] = 3;
      else M.deco[c.tile] = -1;
      clippings(cx, cy, c.color); n++; grass++;
      cutReward(cx, cy);
    }
    cuts.delete(i);
  }
  if (grass) SFX.cut();
  return n;
}
function clippings(x, y, color) {
  for (let i = 0; i < 7; i++) addBit(x + rnd(-5, 5), y + rnd(-4, 3), rnd(-55, 55), rnd(-85, -25), i % 3 ? color : '#a8e070', rnd(0.35, 0.6), i % 2 ? 2 : 1, 260);
}
// a small, honest chance: an acorn is ordinary currency, a heart only shows when it would help
function cutReward(x, y) {
  const r = Math.random(), p = G.player;
  if (r < 0.035 && p.hp < p.maxHp) G.pickups.push({ kind: 'heart', x, y, t: 0 });
  else if (r < 0.06) G.pickups.push({ kind: 'acorn', x, y, t: 0 });
  else if (r < 0.18) dropGem(x, y, 'gem_blue', 1);
}
// the sword (and its whip cousin) cut along their real sweep, the same test that hits beasts
function updateCuttables(dt) {
  for (const pr of G.projectiles) {
    if (pr.delay > 0) continue;
    if (pr.type === 'slash') {
      const reach = SWORD.reach * pr.scale;
      if (pr.t < SWORD.windup || pr.t > SWORD.end + dt * pr.speed) continue;
      const a = swordAngle(pr, pr.t);
      cutAt(pr.x + Math.cos(a) * reach * 0.7, pr.y + Math.sin(a) * reach * 0.7 + 4, 7, 'sword');
    } else if (pr.type === 'whip' && pr.t < 0.2) cutAt(pr.x, pr.y + 4, 10, 'whip');
    else if (G.map.rooms && pr.dmg > 0) cryptHit(pr.x, pr.y, 5, 'weapon');   // a flying weapon strikes an orb or a lever (crypt.js)
  }
  updateBits(dt);
}
function addBit(x, y, vx, vy, color, life, size = 1, grav = 160) { (G.bits || (G.bits = [])).push({ x, y, vx, vy, color, life, max: life, size, grav, z: 0 }); }
function updateBits(dt) {
  if (!G.bits) return;
  for (const b of G.bits) { b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.grav * dt; b.vx *= Math.pow(0.15, dt); }
  G.bits = G.bits.filter(b => b.life > 0);
  if (G.bits.length > 400) G.bits.splice(0, G.bits.length - 400);
}
function drawBits() {
  if (!G.bits) return;
  for (const b of G.bits) { ctx.globalAlpha = clamp(b.life / b.max * 1.6, 0, 1); ctx.fillStyle = b.color; ctx.fillRect(Math.round(b.x), Math.round(b.y), b.size, b.size); }
  ctx.globalAlpha = 1;
}
