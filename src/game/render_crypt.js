// ------------------------------------------------------------ drawing the Sunken Crypt (crypt.js owns the rules)
// Ground: a wall tile with floor below shows its face, every other wall shows its top; floor under a face takes
// the face's shadow. Doors, stairs, torches and broken pots lie on the floor pass; pots, statues and chests sort
// with the actors. The rooms are dark: banded pools of torchlight and the hero's own light cut the gloom.
const CRYPT_TILES = 15;   // index of crypt_tiles in TSHEETS
function cryptGround(ch, get, x, y) {
  if (!sheets.crypt_tiles) return ch === 'B' ? [9, tframe('mw_ground', 'forest')] : [9, tframe('mw_ground', 'paving')];
  const f = a => [CRYPT_TILES, tframe('crypt_tiles', a)];
  if (ch === 'B') return get(x, y + 1) !== 'B' ? f(hash(x, y, 41) < 0.18 ? 'wall_face_b' : 'wall_face') : f('wall_top');
  if (get(x, y - 1) === 'B') return f('floor_shadow');
  const h = hash(x, y, 43);
  return f(h < 0.05 ? 'floor_crack' : h < 0.55 ? 'floor_a' : 'floor_b');   // rune floor ('u') is drawn as a circle on top
}
// a crisp outline where a wall's top meets the floor beside or below it (the art tiles seamlessly, so the code
// draws the edge, the way the old games' wall tops had a dark lip and a pale rim)
function drawCryptEdges(camx, camy) {
  const M = G.map, x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS));
  const x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS));
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (M.get(tx, ty) !== 'B' || M.get(tx, ty + 1) !== 'B') continue;
    const px = tx * TS, py = ty * TS, open = (x, y) => M.get(x, y) !== 'B';
    if (open(tx - 1, ty)) { ctx.fillStyle = '#181425'; ctx.fillRect(px, py, 1, 16); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px + 1, py, 1, 16); }
    if (open(tx + 1, ty)) { ctx.fillStyle = '#181425'; ctx.fillRect(px + 15, py, 1, 16); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px + 14, py, 1, 16); }
    if (open(tx, ty - 1)) { ctx.fillStyle = '#181425'; ctx.fillRect(px, py, 16, 1); ctx.fillStyle = '#8b9bb4'; ctx.fillRect(px, py + 1, 16, 1); }
  }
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
// floor pass, under every actor: the edges, doors, stairs, wall torches, shards, sigils and the light after the Warden
function drawCryptFloor(camx, camy) {
  const M = G.map; if (!M.rooms) return;
  drawCryptEdges(camx, camy);
  drawCryptRunes();
  for (const d of M.doors) {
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
    if (d.state === 'bigkey' && !d.shut) { const x = (d.x + 1) * TS, y = (d.y + 2) * TS + 9; ctx.fillStyle = '#181425'; ctx.fillRect(x - 9, y - 5, 18, 10); ctx.fillStyle = '#feae34'; ctx.fillRect(x - 8, y - 4, 16, 8); sheets.key?.draw('idle', 0, x, y, { scale: 0.62 }); }
  }
  for (const f of M.furniture) {
    const s = sheets['crypt_' + f.kind], x = f.x * TS, y = f.y * TS;
    if (f.kind === 'stairs') s ? s.draw('idle', 0, x + 16, y + 16) : (ctx.fillStyle = '#5a6988', ctx.fillRect(x, y, 32, 32));
    else if (f.kind === 'torch') s ? s.draw('burn', f.id * 97 + HUB.t * 1000, x + 8, y + 8) : (ctx.fillStyle = '#feae34', ctx.fillRect(x + 6, y + 4, 4, 6));
    else if (f.kind === 'pot' && f.broken) s?.draw('broken', 0, x + 8, y + 8);
  }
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
// the actors' pass: pots, statues and chests that something can stand in front of or behind
function cryptSortables() {
  const out = [];
  for (const f of G.map.furniture || []) {
    if (f.hidden || (f.kind === 'pot' && f.broken)) continue;
    if (f.kind === 'pot' || f.kind === 'chest' || f.kind === 'statue') out.push({ sy: (f.y + 1) * TS, crypt: f });
    else if (f.kind === 'bigchest') out.push({ sy: (f.y + 2) * TS - 2, crypt: f });
  }
  return out;
}
function drawCryptFurniture(f) {
  const x = f.x * TS, y = f.y * TS, s = sheets['crypt_' + f.kind];
  if (f.kind === 'pot') s ? s.draw('idle', 0, x + 8, y + 8) : (ctx.fillStyle = '#b86f50', ctx.fillRect(x + 3, y + 3, 10, 12));
  else if (f.kind === 'statue') s ? s.draw('idle', 0, x + 8, y) : (ctx.fillStyle = '#8b9bb4', ctx.fillRect(x + 2, y - 14, 12, 28));
  else if (f.kind === 'bigchest') s ? s.draw(f.open ? 'open' : 'closed', 0, x + 16, y + 16) : (ctx.fillStyle = '#feae34', ctx.fillRect(x + 2, y + 10, 28, 20));
  else if (f.kind === 'chest') sheets.chest.draw(f.open ? 'open' : 'closed', 0, x + 8, y + 8);
}
// darkness with banded pools of light: drawn at half resolution with hard steps, so it reads as pixel light
let cryptLightCv = null;
function drawCryptLight(camx, camy) {
  const M = G.map, w = W >> 1, h = H >> 1, p = G.player;
  if (!cryptLightCv) { cryptLightCv = document.createElement('canvas'); cryptLightCv.width = w; cryptLightCv.height = h; }
  const g = cryptLightCv.getContext('2d');
  if (!g?.createRadialGradient?.(0, 0, 0, 0, 0, 1)) return;   // a context without gradients (the headless harness) draws no light
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(14,10,32,0.6)'; g.fillRect(0, 0, w, h);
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
  pool(p.x, p.y, 116, 1);
  for (const f of M.furniture) if (f.kind === 'torch') pool(f.x * TS + 8, f.y * TS + 12, 66 + flick(f.id), 0.85);
  for (const s of M.sigils) pool(s.x, s.y, 34, 0.8);
  for (const pr of G.projectiles) if (pr.type === 'fireball' || pr.type === 'lightning') pool(pr.x, pr.y, 40, 0.8);
  if (M.warp) pool(M.warp.x, M.warp.y - 10, 120, 1);
  for (const pk of G.pickups) if (pk.kind === 'key' || pk.kind === 'crypt_heart') pool(pk.x, pk.y, 36, 0.7);
  ctx.save(); ctx.imageSmoothingEnabled = false; ctx.drawImage(cryptLightCv, 0, 0, W, H);
  // a warm bloom on each flame
  ctx.globalCompositeOperation = 'lighter';
  for (const f of M.furniture) if (f.kind === 'torch') {
    const x = f.x * TS + 8 - camx, y = f.y * TS + 8 - camy, r = 26 + flick(f.id);
    const gr = ctx.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(254,174,52,0.22)'); gr.addColorStop(1, 'rgba(254,174,52,0)');
    ctx.fillStyle = gr; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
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
// the corner map underground: only rooms you have seen, the one you stand in blinking, doors by state
function drawCryptMini() {
  const M = G.map, gx = 6, gy = 32, cw = 14, ch = 8, cell = r => [gx + (r.tx / 30) * (cw + 2), gy + (r.ty / 17) * (ch + 2)];
  ctx.fillStyle = 'rgba(24,20,37,0.65)'; ctx.fillRect(gx - 2, gy - 2, 3 * (cw + 2) + 2, 3 * (ch + 2) + 2);
  for (const r of M.rooms) {
    if (!r.seen) continue;
    const [x, y] = cell(r), here = r === M.room;
    ctx.fillStyle = r.trial?.state === 'done' ? '#3a4466' : r.trial ? '#68386c' : '#3a4466'; ctx.fillRect(x, y, cw, ch);
    ctx.fillStyle = '#8b9bb4'; ctx.fillRect(x, y, cw, 1);
    if (r.id === 'warden') { ctx.fillStyle = '#e43b44'; ctx.fillRect(x + 6, y + 3, 2, 2); }
    if (here && (G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 6, y + 3, 3, 3); }
  }
  for (const d of M.doors) {
    const a = M.rooms.find(r => r.id === d.rooms[0]), b = M.rooms.find(r => r.id === d.rooms[1]);
    if (!a.seen && !b.seen) continue;
    const [x, y] = cell(a);
    ctx.fillStyle = d.state === 'bigkey' ? '#feae34' : d.state === 'locked' ? '#e43b44' : '#c0cbdc';
    if (d.dir === 'v') ctx.fillRect(x + 6, y + ch, 2, 2); else ctx.fillRect(x + cw, y + 3, 2, 2);
  }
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
