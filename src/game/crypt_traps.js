// ------------------------------------------------------------ the Armory's blade traps
// A `blade` (home tile f.x, f.y; f.dir 'e'|'w'|'s'|'n' is the way it slides) rests in its alcove between weapon racks. When the
// hero stands on its axis, ahead of it and with a clear line (no wall, door, rack, pot or block between), its eye glints for
// 0.25 s (the tell), then it slides fast to the first wall and, after a beat, creeps back. Moving, it costs 2 through
// hurtPlayer (a roll's dodge window or the invulnerability after a hit protects as ever); resting in its alcove it is
// harmless. It cannot fire again until it is home and has rested a moment, so the slow return is the safe window. The lane is
// drawn as a groove in the floor so the danger is readable before anything moves. The room's mechanic hooks run only while the
// hero is in the blade's room; leaving or entering a room sends every blade home.
// Art: crypt_blade (idle, spin x2), drawn centred on its position; until the sheet exists a stand-in saw is drawn here.
const BLADE = { glint: 0.25, slide: 300, creep: 52, hold: 0.45, rest: 0.7, hurt: 2, line: 11, hit: 8 };
const BLADE_DIR = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] };
// a doorway is a wall to a blade (open or not): a lane never carries one into the next room
const bladeSolid = (M, tx, ty) => !!M.solid[ty * M.tw + tx] || isCryptWall(M.get(tx, ty)) || M.doorTiles.has(ty * M.tw + tx);
// the last free tile along a blade's lane, and how many tiles it can travel
function bladeLane(f, M = G.map) {
  const [dx, dy] = f.dv; let n = 0;
  while (n < 40 && !bladeSolid(M, f.x + dx * (n + 1), f.y + dy * (n + 1))) n++;
  return { n, ex: (f.x + 0.5 + dx * n) * TS, ey: (f.y + 0.5 + dy * n) * TS };
}
// is the hero where this blade would hit: on its axis, ahead of it, with every tile between them open
function bladeSees(f) {
  const M = G.map, p = G.player, [dx, dy] = f.dv, px = p.x, py = p.y + 4;
  const along = dx ? (px - f.bx) * dx : (py - f.by) * dy, lat = Math.abs(dx ? py - f.by : px - f.bx);
  if (along < 10 || lat > BLADE.line) return false;
  for (let k = 1; k * TS - TS / 2 < along; k++) if (bladeSolid(M, f.x + dx * k, f.y + dy * k)) return false;
  return true;
}
function bladeHome(f, M = G.map) {
  f.bx = (f.x + 0.5) * TS; f.by = (f.y + 0.5) * TS; f.bs = 'rest'; f.bt = 0; f.cool = BLADE.rest; f.lane = bladeLane(f, M);
}
function bladeHurts(f) {
  const p = G.player;
  if (Math.abs(p.x - f.bx) >= BLADE.hit || Math.abs(p.y + 4 - f.by) >= BLADE.hit) return;
  const [dx, dy] = f.dv;   // shoved sideways out of the lane, never along it
  hurtPlayer(BLADE.hurt, dx ? p.x : f.bx + (p.x >= f.bx ? -1 : 1), dy ? p.y : f.by + (p.y >= f.by ? -1 : 1));
}
function updateBlade(f, dt) {
  const [dx, dy] = f.dv, p = G.player;
  if (f.bs === 'rest') {
    f.cool -= dt;
    if (f.cool <= 0 && p.hp > 0 && bladeSees(f)) { f.bs = 'glint'; f.bt = BLADE.glint; beep(1500, 0.07, 'square', 0.03, 400); }
  } else if (f.bs === 'glint') {
    f.bt -= dt;
    if (f.bt <= 0) { f.bs = 'slide'; f.lane = bladeLane(f); beep(180, 0.2, 'sawtooth', 0.04, -80); }
  } else if (f.bs === 'slide') {
    const L = f.lane, step = BLADE.slide * dt, left = Math.abs(dx ? L.ex - f.bx : L.ey - f.by);
    if (step >= left) {
      f.bx = L.ex; f.by = L.ey; f.bs = 'hold'; f.bt = BLADE.hold; G.shake = Math.max(G.shake, 0.1); beep(110, 0.1, 'square', 0.04, -50);
      for (let i = 0; i < 5; i++) addBit(f.bx + dx * 6 + rnd(-3, 3), f.by + dy * 6 + rnd(-3, 3), -dx * rnd(20, 60) + rnd(-30, 30), -dy * rnd(20, 60) + rnd(-30, 10), i % 2 ? '#c0cbdc' : '#feae34', rnd(0.2, 0.4), 1, 120);
    } else { f.bx += dx * step; f.by += dy * step; }
    bladeHurts(f);
  } else if (f.bs === 'hold') {
    f.bt -= dt; if (f.bt <= 0) f.bs = 'return';
    bladeHurts(f);
  } else if (f.bs === 'return') {
    const hx = (f.x + 0.5) * TS, hy = (f.y + 0.5) * TS, step = BLADE.creep * dt, left = Math.abs(dx ? hx - f.bx : hy - f.by);
    if (step >= left) { f.bx = hx; f.by = hy; f.bs = 'rest'; f.cool = BLADE.rest; } else { f.bx -= dx * step; f.by -= dy * step; }
    bladeHurts(f);
  }
}
// stand-in saw: a steel disc with four spikes that turns while it moves, its eye red and flaring when it glints
function drawBladeFallback(f) {
  const x = Math.round(f.bx), y = Math.round(f.by), moving = f.bs === 'slide' || f.bs === 'hold' || f.bs === 'return' || f.bs === 'glint';
  const turn = f.bs === 'slide' ? 0.04 : f.bs === 'return' ? 0.12 : 0.2, diag = moving && f.bs !== 'glint' && Math.floor(G.time / turn) % 2 === 1;
  const body = (ox, oy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + ox, y + oy, w, h); };
  body(-6, -3, 12, 6, '#181425'); body(-3, -6, 6, 12, '#181425'); body(-5, -5, 10, 10, '#181425');   // the outline
  if (diag) { for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) body(sx < 0 ? -7 : 4, sy < 0 ? -7 : 4, 3, 3, '#181425'); }
  else { body(-1, -8, 2, 3, '#181425'); body(-1, 5, 2, 3, '#181425'); body(-8, -1, 3, 2, '#181425'); body(5, -1, 3, 2, '#181425'); }
  body(-4, -2, 8, 4, '#8b9bb4'); body(-2, -4, 4, 8, '#8b9bb4'); body(-3, -3, 6, 6, '#8b9bb4');   // the disc
  body(-3, -3, 6, 1, '#c0cbdc');
  if (diag) { for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) body(sx < 0 ? -6 : 4, sy < 0 ? -6 : 4, 2, 2, '#c0cbdc'); }
  else { body(-1, -7, 2, 2, '#c0cbdc'); body(-1, 5, 2, 2, '#c0cbdc'); body(-7, -1, 2, 2, '#c0cbdc'); body(5, -1, 2, 2, '#c0cbdc'); }
  const flare = f.bs === 'glint' && Math.floor(f.bt * 40) % 2 === 0;
  body(-1, -1, 2, 2, f.bs === 'glint' ? (flare ? '#ffffff' : '#fee761') : f.bs === 'rest' ? '#a22633' : '#e43b44');
}
function drawBlade(f) {
  if (sheets.crypt_blade) sheets.crypt_blade.draw(f.bs === 'rest' ? 'idle' : f.bs === 'glint' ? 'glint' : 'spin', G.time * 1000 + f.id * 40, Math.round(f.bx), Math.round(f.by) + 1);
  else drawBladeFallback(f);
  if (f.bs === 'glint') {   // the eye flashes: a four-point star, then the slide
    const x = Math.round(f.bx), y = Math.round(f.by), u = 1 - f.bt / BLADE.glint, r = 2 + Math.round(u * 5);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x - r, y, r * 2 + 1, 1); ctx.fillRect(x, y - r, 1, r * 2 + 1);
    ctx.fillStyle = '#fee761'; ctx.fillRect(x - 1, y - 1, 3, 3);
  }
}
CRYPT_MECH.push({ id: 'traps',
  setup(M) {
    M.doorTiles = new Set(M.doors.flatMap(d => doorTiles(d).map(([x, y]) => y * M.tw + x)));
    for (const f of M.furniture) if (f.kind === 'blade') { f.dv = BLADE_DIR[f.dir] || BLADE_DIR.s; f.draw = () => {}; bladeHome(f, M); }   // the sortable below draws it where it is
  },
  enter(r) { for (const f of G.map.furniture) if (f.kind === 'blade' && f.room === r.id) bladeHome(f); },
  leave(r) { for (const f of G.map.furniture) if (f.kind === 'blade' && f.room === r.id) bladeHome(f); },
  update(dt) {
    const r = G.map.room; if (!r || G.roomShift) return;
    for (const f of G.map.furniture) if (f.kind === 'blade' && f.room === r.id && !f.hidden) updateBlade(f, dt);
  },
  // the lane as a groove in the floor (a fire-lit red line while the eye glints), the alcove's dark slot
  drawFloor() {
    for (const f of G.map.furniture) {
      if (f.kind !== 'blade' || f.hidden) continue;
      const [dx, dy] = f.dv, L = f.lane, x0 = f.x * TS, y0 = f.y * TS, len = L.n * TS;
      ctx.fillStyle = 'rgba(24,20,37,0.5)';
      if (dx) ctx.fillRect(dx > 0 ? x0 + 8 : x0 + 8 - len, y0 + 7, len, 2); else ctx.fillRect(x0 + 7, dy > 0 ? y0 + 8 : y0 + 8 - len, 2, len);
      ctx.fillStyle = '#181425'; ctx.fillRect(x0 + 1, y0 + 1, 14, 14);   // the alcove's slot
      ctx.fillStyle = '#262b44'; ctx.fillRect(x0 + 2, y0 + 2, 12, 12);
      if (f.bs === 'glint') {
        ctx.fillStyle = `rgba(228,59,68,${0.35 + 0.35 * Math.abs(Math.sin(G.time * 40))})`;
        if (dx) ctx.fillRect(dx > 0 ? x0 + 8 : x0 + 8 - len, y0 + 6, len, 4); else ctx.fillRect(x0 + 6, dy > 0 ? y0 + 8 : y0 + 8 - len, 4, len);
      }
    }
  },
  sortables() {
    const out = [], r = G.map.room;
    for (const f of G.map.furniture) if (f.kind === 'blade' && !f.hidden && (!r || f.room === r.id)) out.push({ sy: f.by + 6, crypt: { draw: () => drawBlade(f) } });
    return out;
  } });
