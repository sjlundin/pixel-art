// ------------------------------------------------------------ braziers and the dark
// The ember (Q) lights a `brazier` (it reaches this fragment through cryptHit with by 'fire'; nothing else does). A brazier
// with `burn` seconds (the chapel's, 10) burns that long, and a second ember refreshes it; its flame sputters for the last
// two seconds (the tell) and the timer shows as a bar above it. When every brazier of a group is lit at once and the group
// guards something (an altar, a hidden chest) the group is solved: cryptSolve('chapel') grinds the altar aside and the stair
// shows, and the braziers stay lit. A brazier with burn 0 (the Lightless Vault's, phase 3) stays lit for good and opens a
// pool of light: `lit(x, y)` is what wakes a pack that sleeps in the dark (crypt.js cryptWake), `light(pool)` cuts the gloom.
// Without the lantern a cold brazier says so on the message row. Drawn through f.draw (sortables); a bowl and a flame are
// drawn when crypt_brazier has no sheet yet.
const BRAZIER_TELL = 3, BRAZIER_REACH = 70;   // seconds of sputtering before a flame dies; how far a lit brazier wakes a sleeper
const cryptBraziers = (M = G.map) => M.furniture.filter(f => f.kind === 'brazier' && !f.hidden);
function cryptLightBrazier(f, forever) {
  const was = f.lit, cx = (f.x + 0.5) * TS, cy = (f.y + 0.5) * TS;
  if (was && f.burnT === Infinity) return;   // a flame that stays lit is not set back by the ember that is still flying past it
  f.lit = true; f.burnT = forever || !(f.burn > 0) ? Infinity : f.burn;
  if (was) return;
  SFX.pickup(); addFx('poof', 'poof', cx, cy - 4);
  for (let i = 0; i < 7; i++) addBit(cx + rnd(-4, 4), cy - 2, rnd(-25, 25), rnd(-80, -30), i % 2 ? '#feae34' : '#f77622', rnd(0.4, 0.8), i % 3 ? 1 : 2, 60);
}
function cryptDouseBrazier(f) {
  if (!f.lit) return;
  f.lit = false; f.burnT = 0;
  const cx = (f.x + 0.5) * TS, cy = (f.y + 0.5) * TS;
  for (let i = 0; i < 4; i++) addBit(cx + rnd(-3, 3), cy - 2, rnd(-15, 15), rnd(-40, -15), '#5a6988', rnd(0.4, 0.7), 1, 20);
}
// the room's darkness (the Lightless Vault: its braziers never go out); the hero's own light is half as wide there
const cryptRoomDark = r => !!r && G.map.furniture.some(f => f.kind === 'brazier' && f.room === r.id && !(f.burn > 0));
const cryptHeroLight = (r, full = 116) => cryptRoomDark(r) ? full / 2 : full;
// how deep the gloom is, its colour and the hero's own light, by room: the upper crypt is violet dusk, the vaults the
// green-black of deep water, the Lightless Vault all but black until its braziers burn. A slide between rooms blends them.
function cryptGloomOf(r) {
  const dark = cryptRoomDark(r), two = r?.floor === 2;
  return { a: dark ? 0.94 : two ? 0.66 : 0.6, r: two ? 3 : 14, g: two ? 20 : 10, b: two ? 24 : 32, hero: cryptHeroLight(r), tint: two ? 0.1 : 0 };
}
function cryptGloom() {
  const M = G.map, s = G.roomShift, A = cryptGloomOf(M.room);
  if (!s) return A;
  const B = cryptGloomOf(s.room), u = clamp(s.t / CRYPT.shift, 0, 1), out = {};
  for (const k in A) out[k] = A[k] + (B[k] - A[k]) * u;
  return out;
}
function cryptDrawBrazier(f) {
  const t = G.time, dying = f.lit && f.burnT < BRAZIER_TELL, hide = dying && Math.floor(t * 9) % 2 === 0;   // a sputtering flame blinks out and back
  const was = f.lit; if (hide) f.lit = false;
  const bx = (f.x + 0.5) * TS, by = (f.y + 1) * TS;
  if (sheets.crypt_brazier) cryptDrawThing(f);
  else {   // a stone bowl on a foot, ash in it when cold
    const x = Math.round(bx);
    ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(x - 6, by - 1, 13, 3);
    ctx.fillStyle = '#181425'; ctx.fillRect(x - 5, by - 14, 11, 14);
    ctx.fillStyle = '#5a6988'; ctx.fillRect(x - 3, by - 7, 7, 6); ctx.fillStyle = '#3a4466'; ctx.fillRect(x - 4, by - 2, 9, 1);
    ctx.fillStyle = '#8b9bb4'; ctx.fillRect(x - 4, by - 13, 9, 5); ctx.fillStyle = f.lit ? '#f77622' : '#3a4466'; ctx.fillRect(x - 3, by - 12, 7, 3);
    if (f.lit) {
      const fl = Math.floor(t * 12 + f.id) % 3;
      ctx.fillStyle = '#e43b44'; ctx.fillRect(x - 3, by - 16 - fl, 7, 4 + fl);
      ctx.fillStyle = '#feae34'; ctx.fillRect(x - 2, by - 18 - fl, 5, 5 + fl);
      ctx.fillStyle = '#fee761'; ctx.fillRect(x - 1, by - 17 - fl, 3, 3);
    }
  }
  f.lit = was;
  if (f.lit && f.burnT !== Infinity && f.burn > 0) {   // how long it has left
    const u = clamp(f.burnT / f.burn, 0, 1), top = by - (sheets.crypt_brazier ? sheets.crypt_brazier.h : 18) - 4;
    ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(bx) - 8, top - 1, 16, 5);
    ctx.fillStyle = dying ? '#e43b44' : '#feae34'; ctx.fillRect(Math.round(bx) - 7, top, Math.max(1, Math.round(14 * u)), 3);
  }
}
CRYPT_MECH.push({ id: 'fire',
  setup(M) {
    M.fireHint = 0;
    for (const f of M.furniture) if (f.kind === 'brazier') { f.lit = false; f.burnT = 0; f.draw = () => cryptDrawBrazier(f); }
  },
  update(dt) {
    const M = G.map, p = G.player, groups = {};
    M.fireHint = Math.max(0, M.fireHint - dt);
    for (const f of cryptBraziers()) {
      if (f.lit && f.burnT !== Infinity) { f.burnT -= dt; if (f.burnT <= 0) cryptDouseBrazier(f); }
      (groups[f.group] || (groups[f.group] = [])).push(f);
      if (!f.lit && !META.story.emberLantern && M.fireHint <= 0 && Math.hypot(p.x - (f.x + 0.5) * TS, p.y - (f.y + 0.5) * TS) < 46) {
        M.fireHint = 7; banner('THE BRAZIERS STAND COLD. ONLY A FLAME THROWN FROM A LANTERN WOULD REACH THEM.', '#f77622');
      }
    }
    // a group that guards something opens when all its braziers burn at the same moment
    for (const id in groups) {
      const g = M.groups[id] || (M.groups[id] = {});
      if (g.solved || !groups[id].every(f => f.lit)) continue;
      if (M.furniture.some(q => q.group === id && (q.kind === 'altar' || (q.hidden && q.kind !== 'brazier')))) cryptSolve(id);
    }
  },
  hit(x, y, r, by) {
    if (by !== 'fire') return;
    for (const f of cryptBraziers()) if (cryptNear(x, y, r, f.x, f.y)) cryptLightBrazier(f);
  },
  leave(r) {   // an unsolved timed brazier goes cold behind you; a stay-lit one and a solved group keep their fire
    for (const f of cryptBraziers()) if (f.room === r.id && f.burn > 0 && !G.map.groups[f.group]?.solved) cryptDouseBrazier(f);
  },
  solve(id) { for (const f of G.map.furniture) if (f.kind === 'brazier' && f.group === id) cryptLightBrazier(f, true); },
  lit(x, y) { return cryptBraziers().some(f => f.lit && Math.hypot(x - (f.x + 0.5) * TS, y - (f.y + 0.5) * TS) < BRAZIER_REACH); },
  light(pool) {   // a wide soft pool round every flame, shrinking as a timed one gutters (the bright core is drawn by render_crypt)
    for (const f of cryptBraziers()) if (f.lit) {
      const k = f.burnT < BRAZIER_TELL ? 0.55 + 0.45 * f.burnT / BRAZIER_TELL : 1;
      pool((f.x + 0.5) * TS, (f.y + 0.5) * TS, (96 + Math.sin(HUB.t * 8 + f.id * 1.3) * 3) * k, 0.55);
    }
  } });
