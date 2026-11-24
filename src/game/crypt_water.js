// ------------------------------------------------------------ the cistern: deep water, the lever, the drain
// '~' tiles are solid deep water. The lever in the Lightless Vault (hit with the blade, a whip or a roll) opens the sluice:
// M.drained is true from that moment (the objective, the fall checkpoint and the corner map read it), but the water goes down
// where the hero can watch it, the next time they stand in the cistern. It falls away from the walls toward the grate: each
// tile stands shallow for a moment (still solid, drawn with water_low), then becomes wet floor ('W') and the way south opens
// tile by tile. A whirlpool turns over the grate while it runs. cryptDrain(true) skips the show (the debug route and tests).
// The vaults' drips live here too: slow rings on every puddle of the floor the hero is on.
const DRAIN = { wave: 2.6, low: 0.7 };   // seconds for the falling edge to cross the basin; how long a tile stands shallow
function cryptDrain(now) {
  const M = G.map; if (M.drained) return false;
  M.drained = true;
  const g = M.furniture.find(f => f.kind === 'grate'), tiles = [];
  for (let y = 0; y < M.th; y++) for (let x = 0; x < M.tw; x++) if (M.get(x, y) === '~') tiles.push({ x, y, d: g ? Math.hypot(x - g.x - 0.5, y - g.y - 0.5) : 0 });
  const far = Math.max(1, ...tiles.map(t => t.d));
  for (const t of tiles) t.at = (1 - t.d / far) * DRAIN.wave;   // the far corners go first, the water round the grate last
  M.drain = { t: 0, tiles, seen: false, gurgle: 0, grate: g ? { x: (g.x + 1) * TS, y: (g.y + 1) * TS } : null };
  M.lowWater = new Set();
  SFX.unlock(); G.shake = Math.max(G.shake, 0.4);
  if (now || M.room?.id === 'cistern') { if (now) cryptDrainStep(1e9); }
  else banner('A SLUICE GROANS OPEN. SOMEWHERE EAST, WATER BEGINS TO MOVE.', '#2ce8f5');
  cryptMech('solve', 'cistern');
  return true;
}
function cryptDrainStep(dt) {
  const M = G.map, D = M.drain; if (!D) return;
  if (!D.seen) { D.seen = true; if (dt < 1e8) { banner('THE WATER FALLS AWAY.', '#2ce8f5'); G.shake = Math.max(G.shake, 0.25); } }
  D.t += dt; D.gurgle -= dt;
  if (D.gurgle <= 0 && dt < 1e8) { D.gurgle = 0.16 + Math.random() * 0.12; beep(70 + Math.random() * 60, 0.14, 'triangle', 0.035, -30); }
  for (const t of D.tiles) {
    if (t.done) continue;
    const i = t.y * M.tw + t.x;
    if (D.t >= t.at + DRAIN.low) { t.done = true; M.lowWater.delete(i); cryptSetTile(M, t.x, t.y, 'W'); if (dt < 1e8 && Math.random() < 0.25) addBit(t.x * TS + 8, t.y * TS + 8, rnd(-12, 12), rnd(-34, -14), '#0099db', rnd(0.3, 0.5), 1, 90); }
    else if (D.t >= t.at) M.lowWater.add(i);
  }
  if (D.tiles.every(t => t.done)) {
    M.drain = null; M.lowWater = null;
    if (dt < 1e8) { SFX.solved(); banner('THE CISTERN IS DRY. THE WAY SOUTH IS OPEN.', '#2ce8f5'); }
  }
}
// a ring that opens and fades on a puddle: (x, y) centre, u 0..1
function cryptRipple(x, y, u) {
  const r = 1 + Math.round(u * 4);
  ctx.fillStyle = `rgba(0,153,219,${0.7 * (1 - u)})`;
  ctx.fillRect(x - r, y, 1, 1); ctx.fillRect(x + r, y, 1, 1); ctx.fillRect(x - r + 1, y - 1, r * 2 - 1, 1); ctx.fillRect(x - r + 1, y + 1, r * 2 - 1, 1);
}
CRYPT_MECH.push({ id: 'water',
  update(dt) { const M = G.map; if (M.drain && M.room?.id === 'cistern' && !G.roomShift) cryptDrainStep(dt); },
  drawFloor(camx, camy) {
    const M = G.map, r = M.room; if (!r || r.floor !== 2) return;
    // drips: every puddle tile takes a drop now and then, each on its own clock
    for (let ty = r.ty; ty < r.ty + r.th; ty++) for (let tx = r.tx; tx < r.tx + r.tw; tx++) {
      if (M.get(tx, ty) !== 'W') continue;
      const h = hash(tx, ty, 61); if (h > 0.45) continue;
      const period = 2.4 + h * 6, u = ((G.time + h * 40) % period) / 0.7;
      if (u < 1) cryptRipple(tx * TS + 4 + Math.floor(hash(tx, ty, 67) * 8), ty * TS + 5 + Math.floor(hash(tx, ty, 71) * 7), u);
    }
    const D = M.drain;
    if (D?.seen && D.grate) {   // the whirlpool over the grate: three arms turning inward
      const left = 1 - clamp(D.t / (DRAIN.wave + DRAIN.low), 0, 1), R = 10 + 22 * left;
      for (let arm = 0; arm < 3; arm++) for (let k = 0; k < 9; k++) {
        const a = G.time * 5 + arm * 2.094 + k * 0.32, rr = R * (1 - k / 10);
        ctx.fillStyle = k % 3 ? 'rgba(0,153,219,0.75)' : 'rgba(255,255,255,0.8)';
        ctx.fillRect(Math.round(D.grate.x + Math.cos(a) * rr), Math.round(D.grate.y + Math.sin(a) * rr * 0.7), 2, 1);
      }
    }
  },
  hit(x, y, r, by) {
    if (by === 'fire') return;
    for (const f of G.map.furniture) if (f.kind === 'lever' && !f.pulled && cryptNear(x, y, r, f.x, f.y)) { f.pulled = true; cryptDrain(); }
  } });
