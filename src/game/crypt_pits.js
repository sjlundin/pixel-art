// ------------------------------------------------------------ the Sinking Gallery: crumbling floor and the open drop
// An 'x' tile is a cracked slab over the pit. The first foot on it starts it shaking (the tell: it rattles and sheds grit for
// PIT.shake seconds), then it drops and the tile is an open 'O'. A dropped slab is not gone for good: PIT.gone seconds later a
// new one grinds out of the wall (it flickers in for the last half second), so the causeway can always be crossed again and
// nobody is stranded on an island. Standing on an 'O' is a fall: the hero drops out of sight, loses a heart and wakes on the
// last solid ground they stood on. A roll carries the hero over a gap (the fall is judged where the roll ends), so a missing
// slab can be rolled across. Leaving the room puts every slab back. Enemies never enter these rooms.
const PIT = { shake: 0.6, split: 0.22, gone: 5, back: 0.5, fall: 0.6, hurt: 2 };
const pitIdx = (M, tx, ty) => ty * M.tw + tx;
function pitRestore(M, r) {
  for (const [i, c] of M.pits) { const x = i % M.tw, y = Math.floor(i / M.tw); if (r && (x < r.tx || x >= r.tx + r.tw || y < r.ty || y >= r.ty + r.th)) continue; if (c.s === 'gone') cryptSetTile(M, x, y, 'x'); M.pits.delete(i); M.crumble.delete(i); }
}
function pitDebris(x, y, n) { for (let i = 0; i < n; i++) addBit(x + rnd(-7, 7), y + rnd(-7, 7), rnd(-30, 30), rnd(-20, 50), i % 2 ? '#5a6988' : '#3a4466', rnd(0.3, 0.6), i % 3 ? 1 : 2, 260); }
// the fall holds the world (updateCryptShift, crypt.js): the hero shrinks into the dark, then stands again on solid ground
function updatePitFall(dt) {
  const F = G.pitFall, M = G.map, p = G.player;
  F.t += dt;
  if (F.t < PIT.fall) return true;
  G.pitFall = null;
  const s = M.safe || { x: M.room.x + M.room.w / 2, y: M.room.y + M.room.h / 2 };
  p.x = s.x; p.y = s.y; p.roll = null; p.inv = 0;
  hurtPlayer(PIT.hurt);
  if (p.hp > 0) { p.inv = Math.max(p.inv, 1.2); addText('FELL!', p.x, p.y - 18, '#e43b44'); addFx('poof', 'poof', p.x, p.y); }
  return true;
}
function drawPitFallHero(p, s, y) {
  const F = G.pitFall; if (!F) return false;
  const u = clamp(F.t / PIT.fall, 0, 1), k = 1 - u * u;
  if (k > 0.08) s.draw('hurt', 0, F.x + (p.x - F.x) * (1 - u), y + u * 5, { flip: p.flip, scale: k, rot: u * 5, alpha: 1 - u * 0.5 });
  return true;
}
CRYPT_MECH.push({ id: 'crumble',
  setup(M) {
    M.pits = new Map(); M.crumble = new Map(); M.safe = null;   // pits: tile -> { s: 'shake' | 'gone', t }; crumble: the frame render_crypt draws
    for (const r of M.rooms) { r.pitted = false; for (let y = r.ty; y < r.ty + r.th && !r.pitted; y++) for (let x = r.tx; x < r.tx + r.tw; x++) if (M.get(x, y) === 'x' || M.get(x, y) === 'O') { r.pitted = true; break; } }
  },
  enter(r) { G.map.safe = null; },
  leave(r) { if (r.pitted) pitRestore(G.map, r); },
  update(dt) {
    const M = G.map, p = G.player, r = M.room;
    if (!r || !r.pitted || G.roomShift || G.state !== 'play') return;
    for (const [i, c] of M.pits) {
      const x = i % M.tw, y = Math.floor(i / M.tw), cx = x * TS + 8, cy = y * TS + 8;
      c.t -= dt;
      if (c.s === 'shake') {
        M.crumble.set(i, c.t < PIT.split ? 2 : 1);
        if (Math.random() < dt * 14) addBit(cx + rnd(-7, 7), cy + 6, rnd(-8, 8), rnd(20, 50), '#5a6988', 0.3, 1, 200);
        if (c.t <= 0) { c.s = 'gone'; c.t = PIT.gone; M.crumble.delete(i); cryptSetTile(M, x, y, 'O'); pitDebris(cx, cy, 8); beep(95, 0.16, 'square', 0.05, -45); }
      } else if (c.t <= 0) {   // a new slab is in place
        cryptSetTile(M, x, y, 'x'); M.pits.delete(i); addFx('poof', 'poof', cx, cy); beep(240, 0.07, 'triangle', 0.03, 80);
      }
    }
    const tx = Math.floor(p.x / TS), ty = Math.floor((p.y + 5) / TS), ch = M.get(tx, ty), i = pitIdx(M, tx, ty);
    if (ch === 'x' && !M.pits.has(i)) { M.pits.set(i, { s: 'shake', t: PIT.shake }); M.crumble.set(i, 1); beep(700 + Math.random() * 200, 0.05, 'square', 0.025, -300); }
    else if (ch === 'O' && !p.roll) {
      G.pitFall = { t: 0, x: tx * TS + 8, y: ty * TS + 8 }; p.roll = null; G.projectiles = G.projectiles.filter(pr => pr.type !== 'slash'); resetHeldInput();
      beep(520, PIT.fall, 'triangle', 0.05, -420);
    } else if ((ch === 'D' || ch === 'u' || ch === 'W') && !M.solid[i]) M.safe = { x: tx * TS + 8, y: ty * TS + 8 - 2 };
  },
  // a slab on its way back flickers in over the drop: the tell that the gap is about to close
  drawFloor() {
    const M = G.map, s2 = sheets.crypt2_tiles; if (!s2 || !M.pits.size) return;
    for (const [i, c] of M.pits) {
      if (c.s !== 'gone' || c.t > PIT.back || Math.floor(c.t * 16) % 2) continue;
      ctx.globalAlpha = 0.55; s2.drawFrame(s2.anim('crumble').from, (i % M.tw) * TS + 8, Math.floor(i / M.tw) * TS + 8); ctx.globalAlpha = 1;
    }
  } });
