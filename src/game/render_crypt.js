// ------------------------------------------------------------ drawing the Sunken Crypt (crypt.js owns the rules)
// Ground: a wall tile with floor below shows its face, every other wall shows its top; floor under a face takes the
// face's shadow. B1 is slate (crypt_tiles), B2 wet green-teal stone (crypt2_tiles); water, pits, crumbling floor and
// the cracked-wall hairline are drawn over the static ground each frame. Doors, stairs, torches and broken pots lie on
// the floor pass; pots, statues, chests and furniture sort with the actors. The rooms are dark: banded pools of torchlight
// and the hero's own light cut the gloom. A kind whose sheet is not built yet draws a plain placeholder box.
const CRYPT_TILES = 15;   // index of crypt_tiles in TSHEETS
const CRYPT2_TILES = TSHEETS.indexOf('crypt2_tiles');
let cryptSplitRow = null;
function cryptFloorOf(y) {   // B2's rooms start below B1's last: the tileset follows the row
  if (cryptSplitRow === null) {
    const o = window.__REGIONS.crypt.objects, ys = Object.entries(o.rooms).filter(([id]) => o.floors?.[id] === 2).map(([, r]) => r[1]);
    cryptSplitRow = ys.length ? Math.min(...ys) : 1e9;
  }
  return y >= cryptSplitRow ? 2 : 1;
}
let cryptBasin = null;
const inCryptBasin = (x, y) => {   // the cistern's tiles: drained, they are a sunken bed; a wet tile elsewhere is only a puddle
  if (!cryptBasin) cryptBasin = window.__REGIONS.crypt.objects.rooms.cistern;
  return x >= cryptBasin[0] && x < cryptBasin[0] + cryptBasin[2] && y >= cryptBasin[1] && y < cryptBasin[1] + cryptBasin[3];
};
function cryptGround(ch, get, x, y) {
  if (!sheets.crypt_tiles) return isCryptWall(ch) ? [9, tframe('mw_ground', 'forest')] : [9, tframe('mw_ground', 'paving')];
  const two = cryptFloorOf(y) === 2 && !!sheets.crypt2_tiles, name = two ? 'crypt2_tiles' : 'crypt_tiles', f = a => [two ? CRYPT2_TILES : CRYPT_TILES, tframe(name, a)];
  const th = window.__REGIONS.crypt.h, wallAt = (xx, yy) => yy >= th || isCryptWall(get(xx, yy));   // past the last row is stone, not floor: the Warden's south wall must not draw as a lit face
  if (isCryptWall(ch)) return !wallAt(x, y + 1) ? f(hash(x, y, 41) < 0.18 ? 'wall_face_b' : 'wall_face') : f('wall_top');
  if (isCryptWall(get(x, y - 1))) return f('floor_shadow');
  if (ch === 'W' && two) {   // wet stone: a drained basin is a darker bed with small dark puddles, thickest along its old rim; elsewhere a wet patch of puddles
    const basin = inCryptBasin(x, y), rim = basin && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => get(x + dx, y + dy) !== 'W' && !isCryptWall(get(x + dx, y + dy)));
    const h = hash(x, y, 47), v = hash(x, y, 53);
    return h < (basin ? (rim ? 0.22 : 0.07) : 1) ? f(v < 0.4 ? 'wet_floor' : v < 0.75 ? 'wet_floor_b' : 'wet_floor_c') : f('drained');
  }
  const h = hash(x, y, 43);
  return f(h < 0.05 ? 'floor_crack' : h < 0.55 ? 'floor_a' : 'floor_b');   // rune floor ('u') is drawn as a circle on top; '~', 'O', 'x' are drawn over this
}
// a crisp outline where a wall's top meets the floor beside or below it (the art tiles seamlessly, so the code
// draws the edge, the way the old games' wall tops had a dark lip and a pale rim)
function drawCryptEdges(camx, camy) {
  const M = G.map, x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS));
  const x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!isCryptWall(M.get(tx, ty)) || !isCryptWall(M.get(tx, ty + 1))) continue;
    const px = tx * TS, py = ty * TS, open = (x, y) => !isCryptWall(M.get(x, y));
    if (open(tx - 1, ty)) { ctx.fillStyle = '#181425'; ctx.fillRect(px, py, 1, 16); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px + 1, py, 1, 16); }
    if (open(tx + 1, ty)) { ctx.fillStyle = '#181425'; ctx.fillRect(px + 15, py, 1, 16); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px + 14, py, 1, 16); }
    if (open(tx, ty - 1)) { ctx.fillStyle = '#181425'; ctx.fillRect(px, py, 16, 1); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px, py + 1, 16, 1); }
  }
}
// the terrain that moves or hides something: deep water, the drop, crumbling floor, the hairline on a cracked wall
function drawCryptTerrain(camx, camy) {
  const M = G.map, s2 = sheets.crypt2_tiles, t = G.time * 1000, x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS));
  const x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS));
  if (s2) for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const ch = M.get(tx, ty);
    if (ch === 'W' && inCryptBasin(tx, ty)) {   // the basin's old rim: a dark kerb line where the drained bed meets dry floor
      const px = tx * TS, py = ty * TS; ctx.fillStyle = 'rgba(24,20,37,0.7)';
      if (M.get(tx, ty - 1) !== 'W' && !isCryptWall(M.get(tx, ty - 1))) ctx.fillRect(px, py, 16, 1);
      if (M.get(tx - 1, ty) !== 'W' && !isCryptWall(M.get(tx - 1, ty))) ctx.fillRect(px, py, 1, 16);
      if (M.get(tx + 1, ty) !== 'W' && !isCryptWall(M.get(tx + 1, ty))) ctx.fillRect(px + 15, py, 1, 16);
      if (M.get(tx, ty + 1) !== 'W' && !isCryptWall(M.get(tx, ty + 1))) ctx.fillRect(px, py + 15, 16, 1);
      continue;
    }
    if (ch !== '~' && ch !== 'O' && ch !== 'x') continue;
    const above = M.get(tx, ty - 1), cx = tx * TS + 8, cy = ty * TS + 8;
    if (ch === '~') s2.draw(M.lowWater?.has(ty * M.tw + tx) && s2.anims.water_low ? 'water_low' : above !== '~' ? 'water_edge' : 'water', t, cx, cy);
    else if (ch === 'O') s2.draw(above !== 'O' && !isCryptWall(above) ? 'pit_edge' : 'pit', 0, cx, cy);
    else { const fr = M.crumble?.get(ty * M.tw + tx) || 0; s2.drawFrame(s2.anim('crumble').from + fr, cx + (fr ? (Math.floor(G.time * 30) % 2 ? 1 : -1) : 0), cy); }   // a tile about to go shakes
  }
  for (const d of M.doors) if (d.crack && d.state === 'secret' && sheets.crypt_cracked) sheets.crypt_cracked.draw('b' + cryptFloorOf(d.crack[1]), 0, d.crack[0] * TS + 8, d.crack[1] * TS + 8);
}
// the rune inlays ('u' tiles): a ritual circle where they make a square, a glowing seam where they make a line.
// Quiet teal at rest; while the room's trial runs it burns red, so the sealed state is visible on the floor too.
function cryptRunes(M) {
  if (M.runes) return M.runes;
  M.runes = [];
  for (const r of M.rooms) {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
    for (let y = r.ty; y < r.ty + r.th; y++) for (let x = r.tx; x < r.tx + r.tw; x++) if (M.get(x, y) === 'u') { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    if (x1 >= 0) M.runes.push({ room: r, x: (x0 + x1 + 1) / 2 * TS, y: (y0 + y1 + 1) / 2 * TS, w: (x1 - x0 + 1) * TS, h: (y1 - y0 + 1) * TS });
  }
  return M.runes;
}
function drawCryptRunes() {
  const M = G.map;
  for (const u of cryptRunes(M)) {
    const t = u.room.trial, live = t && ['sealing', 'waves', 'mop', 'boss'].includes(t.state), pulse = 0.5 + Math.sin(HUB.t * (live ? 7 : 2)) * 0.5;
    const col = live ? `rgba(228,59,68,${0.45 + pulse * 0.35})` : `rgba(44,232,245,${0.16 + pulse * 0.1})`, dark = live ? 'rgba(104,56,108,0.55)' : 'rgba(18,78,137,0.35)';
    ctx.lineWidth = 1;
    if (u.w >= 3 * TS && u.h >= 3 * TS) {
      const R = Math.max(u.w, u.h) / 2 + 6;
      for (const [rr, c] of [[R, dark], [R - 1, col], [R - 7, col], [R - 8, dark]]) { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(u.x, u.y, rr, 0, 6.283); ctx.stroke(); }
      ctx.strokeStyle = col;   // two crossed squares: an eight-pointed warden's star
      for (const off of [0, Math.PI / 4]) { ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = off + i * Math.PI / 2, x = u.x + Math.cos(a) * (R - 8), y = u.y + Math.sin(a) * (R - 8); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.closePath(); ctx.stroke(); }
      ctx.fillStyle = col;
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + HUB.t * (live ? 0.6 : 0.1); ctx.fillRect(Math.round(u.x + Math.cos(a) * (R - 4)) - 1, Math.round(u.y + Math.sin(a) * (R - 4)) - 1, 2, 2); }
    } else { ctx.fillStyle = dark; ctx.fillRect(u.x - u.w / 2, u.y - 2, u.w, 4); ctx.fillStyle = col; ctx.fillRect(u.x - u.w / 2 + 2, u.y - 1, u.w - 4, 1); }
  }
}
const doorAnim = d => d.shut ? 'closed' : d.state === 'open' ? 'open' : 'locked';
// furniture: kinds drawn on the floor pass, kinds that sort with the actors, the animation a state picks, and the box a
// kind wears until its sheet is built (colour, width, height)
const CRYPT_FLAT = new Set(['stairs', 'stairs_down', 'stairs_up', 'plate', 'grate', 'bones', 'spring', 'torch', 'banner', 'lamp', 'vine', 'rubble']);
const CRYPT_SORT = new Set(['pot', 'chest', 'bigchest', 'statue', 'brazier', 'orb', 'lever', 'tablet', 'rack', 'pew', 'shelf', 'bell', 'sarcophagus', 'altar', 'peg', 'blade', 'crystal']);
const CRYPT_BOX = { stairs: ['#5a6988', 28, 28], stairs_up: ['#5a6988', 28, 28], stairs_down: ['#262b44', 28, 28], altar: ['#8b9bb4', 28, 24], brazier: ['#8b9bb4', 10, 12], plate: ['#5a6988', 12, 12], sarcophagus: ['#c0cbdc', 14, 14],
  orb: ['#e43b44', 10, 10], peg: ['#e43b44', 12, 12], blade: ['#e43b44', 12, 12], lever: ['#feae34', 6, 12], grate: ['#262b44', 12, 12], tablet: ['#8b9bb4', 10, 14], spring: ['#2ce8f5', 28, 28],
  rack: ['#743f39', 14, 12], pew: ['#743f39', 14, 10], shelf: ['#5a6988', 14, 14], bell: ['#feae34', 10, 12], bones: ['#c0cbdc', 8, 4], banner: ['#b55088', 10, 14], torch: ['#feae34', 4, 6],
  statue: ['#8b9bb4', 12, 28], pot: ['#b86f50', 10, 12], bigchest: ['#feae34', 28, 20], lamp: ['#2ce8f5', 4, 6], vine: ['#3e8948', 8, 10], rubble: ['#5a6988', 10, 5], crystal: ['#2ce8f5', 8, 12] };
function cryptAnim(f) {
  const M = G.map;
  switch (f.kind) {
    case 'brazier': return f.lit ? 'burn' : 'cold';
    case 'plate': return f.pressed ? 'down' : 'up';
    case 'lever': return f.pulled ? 'down' : 'up';
    case 'orb': return M.groups?.[f.group]?.colour || 'red';
    case 'peg': return f.colour + (f.up ? '_up' : '_down');
    case 'altar': case 'bigchest': return f.open ? 'open' : 'closed';
    case 'statue': return f.variant && f.variant !== 'owl' && sheets.crypt_statue_b ? f.variant : 'idle';
    case 'torch': case 'lamp': return 'burn';
    case 'spring': return f.used ? 'still' : 'glow';
    default: {   // decor variants: a piece names its drawing (bones b / c, shelf skulls / urns); bones with no name are mixed by where they lie
      const a = sheets['crypt_' + f.kind]?.anims;
      if (f.variant && a?.[f.variant]) return f.variant;
      if ((f.kind === 'bones' || f.kind === 'vine' || f.kind === 'rubble') && a?.b && a?.c) { const h = hash(f.x, f.y, 7); return h < 0.34 ? 'idle' : h < 0.67 ? 'b' : 'c'; }
      return 'idle';
    }
  }
}
// bottom-anchored on its footprint, so a sheet taller than its tile stands behind what is in front of it
function cryptDrawThing(f) {
  const s = (f.kind === 'statue' && f.variant && f.variant !== 'owl' && sheets.crypt_statue_b) ? sheets.crypt_statue_b : sheets['crypt_' + f.kind] || (f.kind === 'stairs_up' ? sheets.crypt_stairs : f.kind === 'chest' ? sheets.chest : null);
  const [fw, fh] = CRYPT_FOOT[f.kind] || [1, 1], bx = f.x * TS + fw * 8, by = (f.y + fh) * TS;
  if (s) { const v = f.kind === 'pot' && f.broken ? 'broken' : f.kind === 'chest' ? (f.open ? 'open' : 'closed') : cryptAnim(f); s.draw(v, f.id * 97 + HUB.t * 1000, bx, f.kind === 'torch' ? by - 8 : by - s.h / 2); return; }
  const [col, w, h] = CRYPT_BOX[f.kind] || ['#ff00ff', 12, 12];
  ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(bx - w / 2) - 1, by - h - 2, w + 2, h + 2); ctx.fillStyle = col; ctx.fillRect(Math.round(bx - w / 2), by - h - 1, w, h);
  if (f.kind === 'brazier' && f.lit) { ctx.fillStyle = '#feae34'; ctx.fillRect(Math.round(bx) - 2, by - h - 4, 4, 4); }
}
// floor pass, under every actor: the edges, terrain, doors, stairs, wall torches, shards, sigils and the light after the Warden
function drawCryptFloor(camx, camy) {
  const M = G.map; if (!M.rooms) return;
  drawCryptEdges(camx, camy);
  drawCryptTerrain(camx, camy);
  drawCryptRunes();
  for (const d of M.doors) {
    if (d.crack) {   // a secret door: plain wall until it breaks, then a rubble-strewn gap
      if (d.found) for (const [x, y] of doorTiles(d)) for (let i = 0; i < 3; i++) { ctx.fillStyle = hash(x, y, 70 + i) < 0.5 ? '#5a6988' : '#8b9bb4'; ctx.fillRect(x * TS + Math.floor(hash(x, y, 80 + i) * 13), y * TS + 4 + Math.floor(hash(x, y, 90 + i) * 10), 2, 2); }
      continue;
    }
    const a = doorAnim(d), blocked = doorBlocked(d);
    if (d.dir === 'v') {
      if (sheets.crypt_door_h) sheets.crypt_door_h.draw(a, 0, (d.x + 1) * TS, (d.y + 2) * TS);
      // the upper room sees the same doorway through its one-tile bottom wall
      if (blocked) {
        const x = d.x * TS, y = d.y * TS;
        ctx.fillStyle = '#181425'; ctx.fillRect(x, y + 2, 32, 14);
        ctx.fillStyle = d.shut ? '#5a6988' : '#743f39'; ctx.fillRect(x + 1, y + 3, 30, 12);
        if (d.shut) { ctx.fillStyle = '#c0cbdc'; for (let i = 3; i < 30; i += 5) ctx.fillRect(x + i, y + 3, 2, 12); }
        else { ctx.fillStyle = d.state === 'bigkey' ? '#feae34' : '#fee761'; ctx.fillRect(x + 13, y + 5, 6, 8); ctx.fillStyle = '#181425'; ctx.fillRect(x + 15, y + 7, 2, 4); }
      }
    } else if (sheets.crypt_door_v) {
      sheets.crypt_door_v.draw(a, 0, d.x * TS + 8, (d.y + 1) * TS);
      sheets.crypt_door_v.draw(a, 0, (d.x + 1) * TS + 8, (d.y + 1) * TS, { flip: true });
    }
    if (!sheets.crypt_door_h && blocked) { ctx.fillStyle = d.shut ? '#c0cbdc' : '#feae34'; for (const [x, y] of doorTiles(d)) ctx.fillRect(x * TS + 2, y * TS + 2, 12, 12); }
    // the big-key badge: an 'h' door's 2x2 footprint is centred on its middle; a 'v' door's badge sits low on its lintel
    if (d.state === 'bigkey' && !d.shut) { const x = (d.x + 1) * TS, y = d.dir === 'h' ? (d.y + 1) * TS : (d.y + 2) * TS + 9; ctx.fillStyle = '#181425'; ctx.fillRect(x - 9, y - 5, 18, 10); ctx.fillStyle = '#feae34'; ctx.fillRect(x - 8, y - 4, 16, 8); sheets.key?.draw('idle', 0, x, y, { scale: 0.62 }); }
  }
  for (const f of M.furniture) {
    if (f.hidden) continue;
    if (f.kind === 'pot' && f.broken) { sheets.crypt_pot?.draw('broken', 0, f.x * TS + 8, f.y * TS + 8); continue; }
    if (f.kind === 'altar' && f.open) { cryptDrawThing(f); continue; }   // opened, the altar is the stair: it lies on the floor, under the hero who steps onto it
    if (!CRYPT_FLAT.has(f.kind)) continue;
    if (f.kind === 'stairs_down' && M.furniture.some(q => q.kind === 'altar' && q.open && q.x === f.x && q.y === f.y)) continue;   // the opened altar is the stair
    cryptDrawThing(f);
  }
  cryptMech('drawFloor', camx, camy);
  for (const s of M.sigils) {
    const u = clamp(s.t / CRYPT.sigil, 0, 1);
    if (sheets.crypt_sigil) sheets.crypt_sigil.draw('rise', u * 400, s.x, s.y + 2, { alpha: 0.55 + 0.45 * u });
    else { ctx.strokeStyle = '#b55088'; ctx.beginPath(); ctx.arc(s.x, s.y + 3, 3 + u * 5, 0, 6.283); ctx.stroke(); }
  }
  if (M.warp) {
    M.warp.t += 1 / 60;
    const w = M.warp, a = 0.45 + Math.sin(w.t * 5) * 0.15;
    ctx.fillStyle = `rgba(44,232,245,${a * 0.35})`; ctx.fillRect(w.x - 10, w.y - 140, 20, 146);
    ctx.fillStyle = `rgba(255,255,255,${a * 0.55})`; ctx.fillRect(w.x - 4, w.y - 140, 8, 146);
    ctx.strokeStyle = `rgba(44,232,245,${a + 0.3})`; ctx.beginPath(); ctx.ellipse?.(w.x, w.y + 4, 13, 5, 0, 0, 6.283); ctx.stroke();
  }
}
// the actors' pass: pots, statues, chests and furniture that something can stand in front of or behind
function cryptSortables() {
  const out = [];
  for (const f of G.map.furniture || []) {
    if (f.hidden || (f.kind === 'pot' && f.broken) || (f.kind === 'altar' && f.open) || !CRYPT_SORT.has(f.kind)) continue;
    const h = (CRYPT_FOOT[f.kind] || [1, 1])[1];
    out.push({ sy: f.kind === 'peg' && !f.up ? f.y * TS : (f.y + h) * TS - (h > 1 ? 2 : 0), crypt: f });
  }
  for (const m of CRYPT_MECH) if (m.sortables) out.push(...m.sortables());
  return out;
}
function drawCryptFurniture(f) { if (f.draw) f.draw(); else cryptDrawThing(f); }
// darkness with banded pools of light: drawn at half resolution with hard steps, so it reads as pixel light
let cryptLightCv = null;
function drawCryptLight(camx, camy) {
  drawCryptDark(camx, camy);
  drawCryptFade();
}
function drawCryptDark(camx, camy) {
  const M = G.map, w = W >> 1, h = H >> 1, p = G.player;
  if (!cryptLightCv) { cryptLightCv = document.createElement('canvas'); cryptLightCv.width = w; cryptLightCv.height = h; }
  const g = cryptLightCv.getContext('2d');
  if (!g?.createRadialGradient?.(0, 0, 0, 0, 0, 1)) return;   // a context without gradients (the headless harness) draws no light
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  const gl = cryptGloom();   // crypt_fire.js: depth, colour and the hero's light for this room
  g.fillStyle = `rgba(${Math.round(gl.r)},${Math.round(gl.g)},${Math.round(gl.b)},${gl.a})`; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  const pool = (x, y, r, a) => {
    x = (x - camx) / 2; y = (y - camy) / 2; r /= 2;
    if (x < -r || y < -r || x > w + r || y > h + r) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a})`); gr.addColorStop(0.5, `rgba(0,0,0,${a * 0.62})`);
    gr.addColorStop(0.78, `rgba(0,0,0,${a * 0.62})`); gr.addColorStop(0.78, `rgba(0,0,0,${a * 0.3})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
  };
  const flick = i => Math.sin(HUB.t * 9 + i * 1.7) * 3 + Math.sin(HUB.t * 23 + i) * 2;
  pool(p.x, p.y, gl.hero, 1);
  for (const f of M.furniture) {
    if (f.hidden) continue;
    if (f.kind === 'torch') pool(f.x * TS + 8, f.y * TS + 12, 66 + flick(f.id), 0.85);
    else if (f.kind === 'lamp') pool(f.x * TS + 8, f.y * TS + 12, 72 + flick(f.id) * 0.5, 0.85);
    else if (f.kind === 'brazier' && f.lit) pool(f.x * TS + 8, f.y * TS + 8, 64 + flick(f.id), 0.9);
  }
  for (const s of M.sigils) pool(s.x, s.y, 34, 0.8);
  for (const e of G.enemies) if (!e.dead && (e.boss || gl.a > 0.8)) pool(e.x, e.y, e.boss ? 48 : 24, 0.55);   // a guardian, and anything that moves in the Lightless Vault, carries a pale glow: seen before it reaches you
  for (const h of G.hazards || []) pool(h.x, h.y, (h.r || 30) + 14, 0.7);
  for (const pr of G.projectiles) if (pr.type === 'fireball' || pr.type === 'lightning') pool(pr.x, pr.y, 40, 0.8);
  if (M.warp) pool(M.warp.x, M.warp.y - 10, 120, 1);
  for (const pk of G.pickups) if (pk.kind === 'key' || pk.kind === 'crypt_heart') pool(pk.x, pk.y, 36, 0.7);
  cryptMech('light', pool);
  ctx.save(); ctx.imageSmoothingEnabled = false;
  if (gl.tint > 0.005) { ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = `rgba(120,215,205,${Math.min(1, gl.tint * 4)})`; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }   // the vaults' air is green
  ctx.drawImage(cryptLightCv, 0, 0, W, H);
  // a warm bloom on each flame
  ctx.globalCompositeOperation = 'lighter';
  for (const f of M.furniture) if (f.kind === 'torch' && !f.hidden) {
    const x = f.x * TS + 8 - camx, y = f.y * TS + 8 - camy, r = 26 + flick(f.id);
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(254,174,52,0.22)'); gr.addColorStop(1, 'rgba(254,174,52,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const f of M.furniture) if (f.kind === 'lamp' && !f.hidden) {   // and a cold one on each drowned lamp
    const x = f.x * TS + 8 - camx, y = f.y * TS + 8 - camy, r = 30 + flick(f.id) * 0.4;
    if (x < -r || y < -r || x > W + r || y > H + r) continue;
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(44,232,245,0.2)'); gr.addColorStop(1, 'rgba(44,232,245,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
// the stair between floors: out to black, the teleport, back in
function drawCryptFade() {
  const F = G.floorFade; if (!F) return;
  const u = clamp(F.t / CRYPT.fade, 0, 1), a = F.phase === 'out' ? u : 1 - u;
  ctx.fillStyle = `rgba(24,20,37,${a})`; ctx.fillRect(0, 0, W, H);
}
// top centre: the room, and while a trial runs its clock; keys under the acorns on the right
function drawCryptHud() {
  const M = G.map, r = M.room, t = r?.trial;
  text(r ? r.name : M.name, W / 2, 2, '#c0cbdc', 6, 'center');
  if (t && t.state === 'waves') { text(fmtTime(t.left), W / 2, 12, t.left < 6 ? '#63c74d' : '#e43b44', 10, 'center'); text('SURVIVE THE SUMMONING', W / 2, 25, '#c0cbdc', 6, 'center'); }
  else if (t && t.state === 'sealing') text('SEALED IN', W / 2, 13, '#e43b44', 8, 'center');
  else if (t && t.state === 'mop') { const n = G.enemies.filter(e => !e.dead).length + M.sigils.length; text(n + ' LEFT', W / 2, 13, '#fee761', 8, 'center'); text('FINISH THEM', W / 2, 25, '#c0cbdc', 6, 'center'); }
  let x = W - 60;
  for (let i = 0; i < M.keys; i++) { sheets.key.draw('idle', 0, x + i * 9, 46, { scale: 0.62 }); }
  if (M.keys) x += M.keys * 9 + 2;
  if (M.bigKey) { sheets.key.draw('idle', 0, x + 4, 46, { scale: 0.9 }); text('BIG', x + 12, 43, '#feae34', 6); }
}
// the corner map underground: the floor you stand on (B1 or B2), rooms seen or known from the Map, the hero where they
// really are, doors by state, the Compass's chests and boss
function drawCryptMini() {
  const M = G.map, fl = M.floor, gx = 6, gy = 32, cw = 14, ch = 8, sx = cw + 2, sy = ch + 2, rooms = M.rooms.filter(r => r.floor === fl);
  const oy = Math.min(...rooms.map(r => r.ty)), rowsN = (Math.max(...rooms.map(r => r.ty + r.th)) - oy) / 17;
  const pt = (tx, ty) => [Math.round(gx + tx / 30 * sx), Math.round(gy + (ty - oy) / 17 * sy)];
  const pw = 3 * sx + 18, ph = Math.ceil(rowsN) * sy + 2;   // a dark backing panel under the whole map and its floor label: room decor never shows through
  const cam = cryptCamera(), hx = cam ? G.player.x - cam.x : 999, hy = cam ? G.player.y - cam.y : 999;
  if (hx < gx + pw + 12 && hy < gy + ph + 22) ctx.globalAlpha = 0.22;   // the hero, and whatever they came for, show through it
  ctx.fillStyle = '#181425'; ctx.fillRect(gx - 3, gy - 3, pw + 2, ph + 2);
  ctx.fillStyle = 'rgba(24,20,37,0.94)'; ctx.fillRect(gx - 2, gy - 2, pw, ph);
  text('B' + fl, gx + 3 * sx + 2, gy, '#8b9bb4', 6);
  for (const r of rooms) {
    if (!cryptRoomShown(r)) continue;
    const [x, y] = pt(r.tx, r.ty), w = Math.round(r.tw / 30 * sx) - 2, h = Math.round(r.th / 17 * sy) - 2;
    ctx.fillStyle = !r.seen ? '#262b44' : r.trial && r.trial.state !== 'done' ? '#68386c' : '#3a4466'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = r.seen ? '#8b9bb4' : '#3a4466'; ctx.fillRect(x, y, w, 1);
    if (r.id === 'warden' && r.seen && r.trial?.state !== 'done') { ctx.fillStyle = '#e43b44'; ctx.fillRect(x + (w >> 1) - 1, y + (h >> 1) - 1, 3, 3); }
  }
  for (const d of M.doors) {
    const a = cryptRoomById(d.rooms[0]), b = cryptRoomById(d.rooms[1]);
    if (a.floor !== fl || (d.state === 'secret') || !(cryptRoomShown(a) || cryptRoomShown(b))) continue;
    const [x, y] = d.dir === 'v' ? pt(d.x + 1, d.y) : pt(d.x, d.y + 1);
    ctx.fillStyle = d.state === 'bigkey' ? '#feae34' : d.state === 'locked' ? '#e43b44' : d.found ? '#fee761' : '#c0cbdc';
    ctx.fillRect(x - 1, y - 1, 2, 2);
  }
  for (const m of cryptCompassMarks()) {   // crypt_secrets.js: unopened chests in plain sight, and the Warden
    if (m.floor !== fl) continue;
    const [x, y] = pt(m.tx, m.ty);
    if (m.kind === 'boss') { ctx.fillStyle = '#e43b44'; ctx.fillRect(x - 1, y - 1, 3, 3); } else { ctx.fillStyle = '#181425'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fee761'; ctx.fillRect(x - 1, y - 1, 2, 2); }
  }
  if ((G.frame / 15 | 0) % 2 === 0) { const [x, y] = pt(G.player.x / TS, G.player.y / TS); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 3, 3); }
  ctx.globalAlpha = 1;
}
// the item held high: the hero faces you with the prize overhead, rays turning behind it
function drawItemGetHero(p, s, y) {
  const it = G.itemGet; if (G.state !== 'itemget' || !it) return false;
  s.draw('idle', 0, p.x, y, {});
  const rise = clamp(it.t / 0.35, 0, 1), iy = y - s.h / 2 - 2 - rise * 5;
  ctx.save(); ctx.globalAlpha = 0.5 * rise;
  for (let i = 0; i < 8; i++) {
    const a = it.t * 0.8 + i * Math.PI / 4, l = 18 + (i % 2) * 6;
    ctx.strokeStyle = i % 2 ? '#fee761' : '#ffffff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * 9, iy + Math.sin(a) * 9); ctx.lineTo(p.x + Math.cos(a) * l, iy + Math.sin(a) * l); ctx.stroke();
  }
  ctx.restore();
  const sh = sheets[it.sheet]; if (sh) sh.draw(it.anim, it.t * 1000, p.x, iy, { scale: it.scale || 1 });
  return true;
}
function drawItemGet() {
  const it = G.itemGet; if (!it) return;
  const u = clamp(it.t / 0.4, 0, 1);
  drawPanel(60, H - 82, W - 120, 66, false);
  text(it.title, W / 2, H - 74, it.gold ? '#feae34' : '#fee761', 10, 'center');
  it.lines.forEach((l, i) => text(l, W / 2, H - 56 + i * 11, '#c0cbdc', 6, 'center'));
  text(it.life, W / 2, H - 32, it.life.startsWith('UNLOCKED PERMANENTLY') ? '#63c74d' : '#2ce8f5', 6, 'center');
  if (it.t > 1 && (G.frame / 20 | 0) % 2 === 0) text('ENTER', W - 70, H - 24, '#fee761', 6, 'right');
  if (u < 1) { ctx.fillStyle = `rgba(255,255,255,${(1 - u) * 0.35})`; ctx.fillRect(0, 0, W, H); }
}
