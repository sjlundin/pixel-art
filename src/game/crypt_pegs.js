// ------------------------------------------------------------ the Bell Hall: an orb and its pegs
// Any hit on an `orb` (cryptHit, every `by`: sword, whip, roll, ember and the hero's thrown or fired weapons) flips every
// `peg` of its group: red raised <-> blue raised. A peg's `up` flag is its solidity (cryptSyncSolid; furnitureSolid reads
// it). Red starts raised (set in setupCrypt). The orb shows the colour now raised (group.colour). A sword sweep calls
// cryptHit every frame it is live, so a flip waits out a short cooldown. A peg never rises under the hero or a walking
// enemy: that flip is refused whole (nothing moves; the orb answers with a dull thunk) until they step off. The hall's
// skeleton pack wakes with the room (hand-placed spawns, crypt.js cryptWake) and its chest holds the second small key.
// Art: crypt_orb (red, blue), crypt_peg (red_up, red_down, blue_up, blue_down); until a sheet exists a readable stand-in
// is drawn here (a red or blue crystal on a plinth; a raised pillar against a flat inlaid square).
const PEG_CD = 0.45, PEG_RISE = 0.16;
const PEG_INK = { red: { lit: '#e43b44', mid: '#a22633', hi: '#f6757a' }, blue: { lit: '#0099db', mid: '#124e89', hi: '#2ce8f5' } };
// would a peg standing on tile (tx, ty) overlap the hero's feet or a walking enemy right now
function pegBlocked(tx, ty) {
  const p = G.player, x0 = tx * TS, y0 = ty * TS;
  if (p.x + 5 > x0 && p.x - 5 < x0 + TS && p.y + 9 > y0 && p.y < y0 + TS) return true;   // the hero's foot box (footBlocked) with a pixel to spare
  for (const e of G.enemies) {
    if (e.dead || ETYPES[e.type]?.fly) continue;
    const r = (e.r || 6) * 0.6;
    if (e.x + r > x0 && e.x - r < x0 + TS && e.y + 3 + r > y0 && e.y + 3 - r < y0 + TS) return true;
  }
  return false;
}
function cryptFlipPegs(id, force) {
  const M = G.map, g = M.groups[id] || (M.groups[id] = {}), pegs = M.furniture.filter(f => f.kind === 'peg' && f.group === id);
  if (!pegs.length) return false;
  const next = (g.colour || 'red') === 'red' ? 'blue' : 'red';
  if (!force) for (const f of pegs) if (f.colour === next && pegBlocked(f.x, f.y)) { g.cd = PEG_CD; g.refused = 0.5; SFX.locked(); return false; }
  g.colour = next; g.cd = PEG_CD;
  for (const f of pegs) {
    const was = f.up; f.up = f.colour === next; cryptSyncSolid(f);
    if (f.up !== was) { f.flipT = G.time; addFx('poof', 'poof', (f.x + 0.5) * TS, (f.y + 0.5) * TS, { scale: 0.6 }); }
  }
  for (const o of M.furniture) if (o.kind === 'orb' && o.group === id) o.flash = 0.25;
  SFX.unlock(); beep(660, 0.12, 'triangle', 0.04, 200); G.shake = Math.max(G.shake, 0.12);
  return true;
}
// stand-ins for the sheets that are not built yet (a sheet, once built, always wins)
function drawOrbFallback(f) {
  const M = G.map, g = M.groups?.[f.group] || {}, ink = g.solved ? { lit: '#5a6988', mid: '#3a4466', hi: '#8b9bb4' } : PEG_INK[g.colour || 'red'];
  const x = f.x * TS + 8, y = (f.y + 1) * TS, bob = g.solved ? 0 : Math.round(Math.sin(HUB.t * 3 + f.id) * 1);
  ctx.fillStyle = '#181425'; ctx.fillRect(x - 6, y - 5, 12, 5); ctx.fillStyle = '#5a6988'; ctx.fillRect(x - 5, y - 4, 10, 3); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(x - 5, y - 4, 10, 1);   // the plinth
  const cy = y - 11 + bob;
  ctx.fillStyle = '#181425'; ctx.fillRect(x - 5, cy - 4, 10, 8); ctx.fillRect(x - 4, cy - 5, 8, 10);
  ctx.fillStyle = ink.mid; ctx.fillRect(x - 4, cy - 3, 8, 6); ctx.fillRect(x - 3, cy - 4, 6, 8);
  ctx.fillStyle = ink.lit; ctx.fillRect(x - 3, cy - 3, 5, 5);
  ctx.fillStyle = ink.hi; ctx.fillRect(x - 2, cy - 3, 2, 2);
  if (f.flash > 0) { ctx.globalAlpha = Math.min(1, f.flash * 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 6, cy - 1, 12, 2); ctx.fillRect(x - 1, cy - 6, 2, 12); ctx.globalAlpha = 1; }
}
function drawPegFallback(f) {
  const ink = PEG_INK[f.colour], x = f.x * TS, y = f.y * TS;
  if (f.up) {
    const u = f.flipT == null ? 1 : clamp((G.time - f.flipT) / PEG_RISE, 0, 1), h = Math.round(11 * u);
    ctx.fillStyle = '#181425'; ctx.fillRect(x + 1, y + 14 - h - 5, 14, h + 6);
    ctx.fillStyle = ink.mid; ctx.fillRect(x + 2, y + 14 - h, 12, h);   // the face
    ctx.fillStyle = ink.lit; ctx.fillRect(x + 2, y + 14 - h - 4, 12, 5);   // the top
    ctx.fillStyle = ink.hi; ctx.fillRect(x + 3, y + 14 - h - 4, 10, 1);
  } else {   // lowered: a flat inlaid square, dim, so the player can see where it will stand
    ctx.fillStyle = '#181425'; ctx.fillRect(x + 2, y + 2, 12, 12);
    ctx.fillStyle = '#262b44'; ctx.fillRect(x + 3, y + 3, 10, 10);
    ctx.fillStyle = ink.mid; ctx.fillRect(x + 3, y + 3, 10, 1); ctx.fillRect(x + 3, y + 12, 10, 1); ctx.fillRect(x + 3, y + 3, 1, 10); ctx.fillRect(x + 12, y + 3, 1, 10);
  }
}
CRYPT_MECH.push({ id: 'pegs',
  setup(M) {
    for (const f of M.furniture) {
      if (f.kind === 'orb') f.draw = () => (sheets.crypt_orb ? cryptDrawThing(f) : drawOrbFallback(f));
      else if (f.kind === 'peg') f.draw = () => (sheets.crypt_peg ? cryptDrawThing(f) : drawPegFallback(f));
    }
  },
  update(dt) {
    const M = G.map;
    for (const k in M.groups) { const g = M.groups[k]; if (g.cd > 0) g.cd -= dt; if (g.refused > 0) g.refused -= dt; }
    for (const f of M.furniture) if (f.flash > 0) f.flash -= dt;
  },
  hit(x, y, r) {
    for (const f of G.map.furniture) {
      if (f.kind !== 'orb' || f.hidden || !cryptNear(x, y, r, f.x, f.y)) continue;
      const g = G.map.groups[f.group] || (G.map.groups[f.group] = {});
      if (g.cd > 0 || g.solved) continue;
      cryptFlipPegs(f.group);
    }
  },
  // a refused flip shakes the orb a little (the thunk's picture); a solved group holds every peg lowered for good
  drawFloor() {
    for (const f of G.map.furniture) if (f.kind === 'orb' && G.map.groups[f.group]?.refused > 0 && !f.hidden) {
      ctx.fillStyle = 'rgba(228,59,68,0.5)'; ctx.fillRect(f.x * TS + 2, (f.y + 1) * TS - 2, 12, 2);
    }
  },
  // a solved group holds every peg lowered for good (the debug route: __MS.cryptSolve('bells'))
  solve(id) {
    const M = G.map, pegs = M.furniture.filter(f => f.kind === 'peg' && f.group === id);
    for (const f of pegs) { f.up = false; cryptSyncSolid(f); }
    if (pegs.length) { const g = M.groups[id]; g.colour = 'blue'; g.cd = 1e9; }
  } });
