// ------------------------------------------------------------ the Ossuary: sarcophagi and plates
// Walk into a `sarcophagus` and keep walking: after PUSH_T seconds it slides one tile away from you (M.solid follows it, so
// the hero, the beasts and the next block all stop at it). A block goes nowhere a wall, a pot, a chest, another block, a door,
// a stair or an enemy already is; that is a dull thunk and a short shake, not a push. A `plate` is pressed by the hero standing
// on it or by a block on it (it draws down either way), but only a block HOLDS it: when every plate of a group is held, the group
// is solved (cryptSolve: the ossuary's map chest rises) and stays solved. Leaving the room unsolved (a door, a stair, a fall)
// puts every block back where the layout set it. Drawn through f.draw (sortables) and the drawFloor hook (a flat plate when
// the sheet is missing); crypt_sarcophagus / crypt_plate carry the final art.
const PUSH_T = 0.35, PUSH_SLIDE = 0.16, PUSH_FREE = new Set(['plate', 'bones']);   // furniture a block may slide over
let cryptPush = null;   // { f, dx, dy, t }: the block being leaned on
const cryptBlocks = (M = G.map) => M.furniture.filter(f => f.kind === 'sarcophagus' && !f.hidden);
// the way the arrow keys lean (one axis only: a diagonal slides along the block instead)
function cryptLean() {
  const { mx, my } = moveDir(), ax = Math.abs(mx), ay = Math.abs(my);
  if (ax > 0.5 && ay < 0.35) return [Math.sign(mx), 0];
  if (ay > 0.5 && ax < 0.35) return [0, Math.sign(my)];
  return null;
}
// the block the hero's feet are pressed against on that side, if any
function cryptBlockAhead(dx, dy) {
  const p = G.player, x0 = p.x - 3, x1 = p.x + 3, y0 = p.y + 2, y1 = p.y + 7;   // the same foot box footBlocked uses
  let best = null, bestO = 1.9;
  for (const f of cryptBlocks()) {
    if (f.slide > 0.4) continue;
    const bx = f.x * TS, by = f.y * TS;
    const gap = dx > 0 ? bx - x1 : dx < 0 ? x0 - (bx + TS) : dy > 0 ? by - y1 : y0 - (by + TS);
    if (gap < -0.6 || gap > 3) continue;
    const o = dx ? Math.min(y1, by + TS) - Math.max(y0, by) : Math.min(x1, bx + TS) - Math.max(x0, bx);
    if (o > bestO) { best = f; bestO = o; }
  }
  return best;
}
function cryptCanPush(f, dx, dy) {
  const M = G.map, tx = f.x + dx, ty = f.y + dy, r = cryptRoomById(f.room);
  if (tx < r.tx || ty < r.ty || tx >= r.tx + r.tw || ty >= r.ty + r.th || M.solid[ty * M.tw + tx] || isCryptWall(M.get(tx, ty)) || M.get(tx, ty) === '~' || M.get(tx, ty) === 'O') return false;
  if (M.doors.some(d => doorTiles(d).some(t => t[0] === tx && t[1] === ty))) return false;
  if (M.furniture.some(q => q !== f && !PUSH_FREE.has(q.kind) && cryptFoot(q).some(t => t[0] === tx && t[1] === ty))) return false;   // hidden things too: a chest that has yet to rise keeps its tile
  const cx = (tx + 0.5) * TS, cy = (ty + 0.5) * TS;
  if (G.enemies.some(e => !e.dead && Math.abs(e.x - cx) < 11 && Math.abs(e.y + 3 - cy) < 11)) return false;
  return cryptExitStays(f, tx, ty, r);
}
// no push may leave the hero walled in: the way to a doorway of this room has to stay open on foot (a block parked in front of
// the only door would be a softlock; the reset only runs when you leave; an unbroken crack is no door). The hero's own pocket is checked, so a room that is
// already cut off (a debug teleport) is left alone.
function cryptExitStays(f, tx, ty, r) {
  const M = G.map, p = G.player, door = [];
  for (const d of M.doors) if (d.rooms.includes(r.id) && d.state !== 'secret') for (const [x, y] of doorTiles(d)) door.push(y * M.tw + x);
  if (!door.length) return true;
  const open = (x, y, moved) => {
    if (x < r.tx || y < r.ty || x >= r.tx + r.tw || y >= r.ty + r.th) return false;
    if (moved && x === tx && y === ty) return false;
    if (moved && x === f.x && y === f.y) return true;
    return !M.solid[y * M.tw + x] && !isCryptWall(M.get(x, y)) && M.get(x, y) !== '~' && M.get(x, y) !== 'O';
  };
  const reach = moved => {
    const sx = Math.floor(p.x / TS), sy = Math.floor((p.y + 4) / TS), seen = new Set([sy * M.tw + sx]), q = [[sx, sy]];
    while (q.length) {
      const [x, y] = q.pop();
      if (door.includes(y * M.tw + x)) return true;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, k = ny * M.tw + nx;
        if (seen.has(k) || (!door.includes(k) && !open(nx, ny, moved))) continue;
        seen.add(k); q.push([nx, ny]);
      }
    }
    return false;
  };
  return !reach(false) || reach(true);
}
function cryptMoveBlock(f, dx, dy, animate) {
  const M = G.map, old = f.y * M.tw + f.x;
  if (!isCryptWall(M.get(f.x, f.y))) M.solid[old] = 0;
  f.x += dx; f.y += dy;
  cryptSyncSolid(f);
  if (animate) { f.sdx = dx; f.sdy = dy; f.slide = 1; }
  else f.slide = 0;
}
function cryptShoveBlock(f, dx, dy) {
  const cx = (f.x + 0.5) * TS, cy = (f.y + 0.5) * TS;
  cryptMoveBlock(f, dx, dy, true);
  SFX.bonk(); G.shake = Math.max(G.shake, 0.1);
  for (let i = 0; i < 6; i++) addBit(cx - dx * 6 + rnd(-5, 5), cy + 6 - dy * 6 + rnd(-2, 2), rnd(-25, 25) - dx * 20, rnd(-30, -8), i % 2 ? '#8b9bb4' : '#5a6988', rnd(0.3, 0.5), i % 3 ? 1 : 2, 200);
}
function cryptResetBlocks(roomId) {
  const M = G.map;
  for (const f of M.furniture) {
    if (f.kind !== 'sarcophagus' || f.room !== roomId || M.groups[f.group]?.solved || (f.x === f.ox && f.y === f.oy)) continue;   // a solved puzzle stays as it was left
    if (!isCryptWall(M.get(f.x, f.y))) M.solid[f.y * M.tw + f.x] = 0;
    f.x = f.ox; f.y = f.oy; f.slide = 0; cryptSyncSolid(f);
  }
  cryptPush = null;
}
// a stone coffin, tall: the lid, its carved cross, the dark side below (the stand-in until crypt_sarcophagus is drawn)
function cryptDrawBlock(f) {
  const t = G.time, jolt = f.jolt > 0 ? Math.sin(t * 90) * 1.2 : 0, k = f.slide > 0 ? f.slide * f.slide : 0;
  const bx = (f.x + 0.5) * TS - (f.sdx || 0) * TS * k + jolt, by = (f.y + 1) * TS - (f.sdy || 0) * TS * k;
  ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(Math.round(bx - 7), Math.round(by - 1), 15, 3);   // the shadow it casts
  const s = sheets.crypt_sarcophagus;
  if (s) { s.draw('idle', 0, bx, by - s.h / 2); return; }
  const x = Math.round(bx - 6), y = Math.round(by - 18);
  ctx.fillStyle = '#181425'; ctx.fillRect(x - 1, y - 1, 14, 20);                      // outline
  ctx.fillStyle = '#5a6988'; ctx.fillRect(x, y + 11, 12, 7);                          // the side, in shade
  ctx.fillStyle = '#8b9bb4'; ctx.fillRect(x, y, 12, 11);                              // the lid
  ctx.fillStyle = '#c0cbdc'; ctx.fillRect(x + 1, y + 1, 10, 1); ctx.fillRect(x + 1, y + 1, 1, 9);   // its lit edge
  ctx.fillStyle = '#3a4466'; ctx.fillRect(x + 5, y + 2, 2, 8); ctx.fillRect(x + 3, y + 4, 6, 2);    // the carved cross
  ctx.fillStyle = '#3a4466'; ctx.fillRect(x + 1, y + 13, 10, 1);
}
// a stone slab let into the floor, flat: the stand-in until crypt_plate is drawn (the sheet's own art draws it otherwise)
function cryptDrawPlate(f) {
  const x = f.x * TS, y = f.y * TS, d = f.pressed;
  ctx.fillStyle = '#181425'; ctx.fillRect(x + 1, y + 1, 14, 14);
  ctx.fillStyle = d ? '#3a4466' : '#5a6988'; ctx.fillRect(x + 2, y + 2, 12, 12);
  if (!d) { ctx.fillStyle = '#8b9bb4'; ctx.fillRect(x + 2, y + 2, 12, 1); ctx.fillRect(x + 2, y + 2, 1, 12); }
  ctx.fillStyle = f.held ? '#2ce8f5' : d ? '#262b44' : '#3a4466'; ctx.fillRect(x + 6, y + 6, 4, 4);   // the rune in its heart wakes when a block holds it
}
CRYPT_MECH.push({ id: 'blocks',
  setup(M) {
    for (const f of M.furniture) {
      if (f.kind === 'sarcophagus') { f.ox = f.x; f.oy = f.y; f.slide = 0; f.jolt = 0; f.draw = () => cryptDrawBlock(f); }
      else if (f.kind === 'plate') { f.pressed = false; f.held = false; }
    }
    cryptPush = null;
  },
  update(dt) {
    const M = G.map, p = G.player, blocks = cryptBlocks();
    for (const f of blocks) { if (f.slide > 0) f.slide = Math.max(0, f.slide - dt / PUSH_SLIDE); if (f.jolt > 0) f.jolt -= dt; }
    // the plates: a block (once it has settled) holds one; the hero's weight only presses it down
    const groups = {};
    for (const f of M.furniture) {
      if (f.kind !== 'plate') continue;
      const held = blocks.some(b => b.x === f.x && b.y === f.y && !(b.slide > 0));
      const hero = Math.abs(p.x - (f.x + 0.5) * TS) < 8 && Math.abs(p.y + 4 - (f.y + 0.5) * TS) < 8;
      if ((held || hero) !== f.pressed) { SFX.select(); if (held && !f.held) addFx('poof', 'poof', (f.x + 0.5) * TS, (f.y + 0.5) * TS); }
      f.pressed = held || hero; f.held = held;
      (groups[f.group] || (groups[f.group] = [])).push(f);
    }
    for (const id in groups) {
      const g = M.groups[id] || (M.groups[id] = {});
      if (!g.solved && groups[id].every(f => f.held)) cryptSolve(id, 'THE PLATES SETTLE. SOMETHING RISES IN THE WEST ALCOVE.');
    }
    // leaning on a block
    const lean = !p.roll && G.state === 'play' && !G.floorFade && !G.roomShift ? cryptLean() : null;
    const f = lean ? cryptBlockAhead(lean[0], lean[1]) : null;
    if (!f) { cryptPush = null; return; }
    if (!cryptPush || cryptPush.f !== f || cryptPush.dx !== lean[0] || cryptPush.dy !== lean[1]) cryptPush = { f, dx: lean[0], dy: lean[1], t: 0 };
    cryptPush.t += dt;
    if (cryptPush.t < PUSH_T) return;
    if (cryptCanPush(f, cryptPush.dx, cryptPush.dy)) { cryptShoveBlock(f, cryptPush.dx, cryptPush.dy); cryptPush = null; }
    else { f.jolt = 0.12; SFX.locked(); cryptPush.t = -0.4; }   // it will not budge: a thunk, then a pause before it tries again
  },
  leave(r) { cryptResetBlocks(r.id); },
  solve(id) {
    // a solved group (also the debug route, __MS.cryptSolve('ossuary')) shows both plates carrying a block
    const M = G.map, blocks = M.furniture.filter(f => f.kind === 'sarcophagus' && f.group === id);
    for (const pl of M.furniture.filter(f => f.kind === 'plate' && f.group === id)) {
      if (blocks.some(b => b.x === pl.x && b.y === pl.y)) continue;
      const b = blocks.filter(b => !M.furniture.some(q => q.kind === 'plate' && q.x === b.x && q.y === b.y)).sort((a, c) => Math.hypot(a.x - pl.x, a.y - pl.y) - Math.hypot(c.x - pl.x, c.y - pl.y))[0];
      if (b) { if (!isCryptWall(M.get(b.x, b.y))) M.solid[b.y * M.tw + b.x] = 0; b.x = pl.x; b.y = pl.y; b.slide = 0; cryptSyncSolid(b); }
    }
  },
  drawFloor() {
    if (sheets.crypt_plate) return;
    for (const f of G.map.furniture) if (f.kind === 'plate' && !f.hidden) cryptDrawPlate(f);
  } });
