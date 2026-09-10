// ------------------------------------------------------------ render (run)
function drawMap(camx, camy, list) {
  const M = G.map, TP = sheets.tiles_pond, TW = sheets.water, TGs = M.sheets.map(n => sheets[n]), TDs = M.decoSheets.map(n => sheets[n]);
  const x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS) - 1), x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS) + 1);
  const wf = TW.frame('flow', G.time * 1000);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * M.tw + tx, px = tx * TS - camx, py = ty * TS - camy, gs = M.gsheet[i], ri = Math.max(0, M.region[i] - 1);
    if (gs === 0) ctx.drawImage(TGs[ri].img, M.ground[i] * 16, 0, 16, 16, px, py, 16, 16);
    else if (gs === 1) ctx.drawImage(TP.img, M.ground[i] * 16, 0, 16, 16, px, py, 16, 16);
    else ctx.drawImage(TW.img, wf * 16, 0, 16, 16, px, py, 16, 16);
    if (M.deco[i] >= 0) ctx.drawImage(TDs[M.deco[i] >> 8].img, (M.deco[i] & 255) * 16, 0, 16, 16, px, py, 16, 16);
    if (M.prop[i]) { const pd = PROP_DEFS[PROP_LIST[M.prop[i] - 1]]; list.push({ y: ty * TS + 14, prop: pd, x: tx * TS + 8, ty }); }
  }
}
function drawProp(it) {
  const pd = it.prop, s = sheets[pd.s];
  if (pd.big) s.drawFrame(s.anim(pd.a).from, it.x, it.ty * TS - 8);
  else s.draw(pd.a, G.time * 1000, it.x, it.ty * TS + 8);
}
function render() {
  const p = G.player, M = G.map;
  let camx = Math.round(clamp(p.x - W / 2, 0, M.pw - W)), camy = Math.round(clamp(p.y - H / 2 + 6, 0, M.ph - H));
  if (G.shake > 0) { camx += irnd(-2, 2); camy += irnd(-2, 2); }
  ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, H);
  const list = [];
  drawMap(camx, camy, list);
  ctx.save(); ctx.translate(-camx, -camy);
  const sh = sheets.shadow;
  for (const e of G.enemies) { const d = ETYPES[e.type]; if (e.boss) sh.draw('idle', 0, e.x, e.y + 14, { scale: 2 }); else sh.draw('idle', 0, e.x, e.y + (d.fly ? 10 : 7), { alpha: d.fly ? 0.5 : 1 }); }
  if (G.state !== 'over') sh.draw('idle', 0, p.x, p.y + 7);
  for (const pk of G.pickups) if (pk.kind === 'chest') sh.draw('idle', 0, pk.x, pk.y + 6);
  for (const e of G.enemies) list.push({ y: e.y, e });
  if (G.state !== 'over') list.push({ y: p.y, player: true });
  for (const pk of G.pickups) list.push({ y: pk.kind === 'chest' ? pk.y + 6 : pk.y - 1000, pk });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.prop) drawProp(it);
    else if (it.e) {
      const e = it.e, d = ETYPES[e.type], s = sheets[e.type];
      const bob = d.fly ? Math.sin(e.at / 150) * 2 : 0, frozen = G.freeze > 0 && !e.boss;
      if (e.tele > 0) s.drawFrame(s.anim('walk').to, e.x, e.y + bob, { flip: e.flip, alpha: d.alpha });
      else s.draw('walk', frozen ? 0 : e.at, e.x, e.y - (e.boss ? 4 : 0) + bob, { flip: e.flip, white: e.flash > 0, alpha: frozen ? 0.7 : d.alpha });
      if (e.slow > 0 || frozen) { ctx.fillStyle = 'rgba(44,232,245,0.35)'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 6, 12, 12); }
      if (e.burn > 0) { ctx.fillStyle = 'rgba(247,118,34,0.35)'; ctx.fillRect(Math.round(e.x) - 5, Math.round(e.y) - 7 + Math.round(Math.sin(G.time * 20)), 10, 12); }
      if (e.boss) { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(e.x) - 17, Math.round(e.y) + 14, 34, 4); ctx.fillStyle = e.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(Math.round(e.x) - 16, Math.round(e.y) + 15, Math.max(0, Math.round(32 * e.hp / e.maxHp)), 2); }
    } else if (it.player) {
      const vis = p.inv <= 0 || (G.frame % 6) < 3;
      if (vis) sheets[G.hero.sheet].draw(p.anim, p.at, p.x, p.y, { flip: p.flip });
      if (G.mods.guardCd && p.guard <= 0) sheets.ui_glyph.draw('star', 0, p.x + 7, p.y - 9);
    } else if (it.pk) {
      const pk = it.pk, s = sheets[pk.kind];
      const by = pk.kind === 'chest' ? 0 : Math.sin(pk.t * 5) * 1.5;
      s.draw(pk.kind === 'chest' ? 'closed' : s.first.name, pk.t * 1000, pk.x, pk.y + by);
      if (pk.vault) sheets.ui_glyph.draw('star', 0, pk.x, pk.y - 12 + Math.round(Math.sin(G.time * 4) * 2));
    }
  }
  for (const pr of G.projectiles) {
    if (pr.delay > 0) continue;
    const s = sheets[pr.type];
    if (pr.type === 'slash') s.draw('swing', pr.t * 1000, pr.x, pr.y, { rot: pr.rot, scale: pr.scale });
    else if (pr.type === 'whip') s.draw('swing', pr.t * 1000, pr.x, pr.y, { flip: pr.flip, scale: pr.scale });
    else if (pr.type === 'fireball' || pr.type === 'ice_shard') s.draw('fly', pr.t * 1000, pr.x, pr.y, { rot: pr.rot });
    else if (pr.type === 'lightning') s.draw('strike', pr.t * 1000, pr.x, pr.y);
    else s.draw(s.first.name, pr.t * 1000, pr.x, pr.y);
  }
  if (G.starPos) for (let i = 0; i < G.starPos.length; i++) sheets.star.draw('fly', G.frame * 16 + i * 100, G.starPos[i].x, G.starPos[i].y);
  if (G.bookPos) for (let i = 0; i < G.bookPos.length; i++) sheets.holy_book.draw('idle', G.frame * 16 + i * 100, G.bookPos[i].x, G.bookPos[i].y);
  for (const e of G.enemies) if (e.tele > 0) { ctx.strokeStyle = 'rgba(254,231,52,0.8)'; ctx.beginPath(); ctx.arc(e.bolt.x, e.bolt.y, 10 + Math.sin(G.time * 30) * 2, 0, 6.283); ctx.stroke(); }
  for (const e of G.enemies) if (e.aim) {   // charge telegraph: dashed path + pulsing ring where the roll ends
    const k = 1 - e.aimT / 0.4, ax = Math.round(e.aim.x), ay = Math.round(e.aim.y);
    ctx.strokeStyle = 'rgba(228,59,68,' + (0.7 + k * 0.3) + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(Math.round(e.x), Math.round(e.y) + 3); ctx.lineTo(ax, ay + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax, ay + 3, 12 - k * 5, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(228,59,68,' + (0.3 + k * 0.5) + ')'; ctx.beginPath(); ctx.arc(ax, ay + 3, 3, 0, 6.283); ctx.fill();
  }
  // a cleared waystone glows: it is the way home
  if (G.risk || G.cleared.length) for (const k of G.cleared) { const RM = M.regions[k], wx = RM.mark.x * TS + 8, wy = (RM.mark.y - 1) * TS + 8; ctx.strokeStyle = `rgba(44,232,245,${0.4 + Math.sin(G.time * 4) * 0.3})`; ctx.beginPath(); ctx.arc(wx, wy + 4, 14 + Math.sin(G.time * 4) * 2, 0, 6.283); ctx.stroke(); }
  for (const f of G.fx) sheets[f.sheet].draw(f.anim, f.t, f.x, f.y);
  for (const t of G.texts) text(t.str, Math.round(t.x), Math.round(t.y), t.color, 8, 'center');
  ctx.restore();
  if (M.regions[G.regionKey].def.tint) { ctx.fillStyle = M.regions[G.regionKey].def.tint; ctx.fillRect(0, 0, W, H); }
  if (G.night) { ctx.fillStyle = 'rgba(20,16,70,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (curReg().state !== 'cleared' && G.questT < 60) { ctx.fillStyle = `rgba(60,20,80,${(60 - G.questT) / 60 * 0.3})`; ctx.fillRect(0, 0, W, H); }
  drawHud();
  if (G.state === 'levelup') drawLevelUp();
  if (G.state === 'choice') drawChoice();
  if (G.state === 'map') drawMapOverlay();
  if (G.state === 'pause') { dim(); text('PAUSED', W / 2, H / 2 - 12, '#fee761', 16, 'center'); text('P TO RESUME   M FOR THE MAP', W / 2, H / 2 + 14, '#c0cbdc', 8, 'center'); text(G.risk ? 'Q TO GIVE UP. EVERYTHING AT STAKE IS LOST.' : 'Q TO GIVE UP AND WALK BACK TO THE VILLAGE', W / 2, H / 2 + 30, G.risk ? '#e43b44' : '#8b9bb4', 6, 'center'); }
  if (G.state === 'over') drawOver();
  if (G.state === 'clear') drawClear();
  if (touch && G.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 24, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(d, 24);
    ctx.beginPath(); ctx.arc(touch.ox + dx / d * l, touch.oy + dy / d * l, 8, 0, 6.283); ctx.fill();
  }
}
function iconFrame(name) { return name === 'slash' || name === 'lightning' ? 1 : 0; }
function drawIcon(name, x, y, scale) {   // weapon / passive icon centred at x,y, scaled to roughly `scale` * 16px
  const s = sheets[name], f = iconFrame(name), w = name === 'whip' ? 32 : s.w;
  s.drawFrame(f, x, y, { scale: (scale || 1) * (w >= 24 ? 0.65 : w === 8 ? 1.6 : 1) });
}
function drawPassiveIcon(def, x, y, scale) { if (def.stat) sheets.ui_stat.draw(def.stat, 0, x, y, { scale: (scale || 1) * 1.6 }); else drawIcon(def.icon, x, y, scale); }
function drawHud() {
  const p = G.player, hs = sheets.ui_heart, M = G.map, R = curReg(), RM = M.regions[G.regionKey];
  for (let i = 0; i < p.maxHp / 2; i++) { const v = p.hp - i * 2; hs.draw(v >= 2 ? 'full' : v === 1 ? 'half' : 'empty', 0, 10 + i * 10, 12); }
  const bs = sheets.ui_bar, bx = 6, by = 20, bw = 120;
  bs.draw('left', 0, bx + 4, by + 4); for (let x = bx + 8; x < bx + bw - 8; x += 8) bs.draw('mid', 0, x + 4, by + 4); bs.draw('right', 0, bx + bw - 4, by + 4);
  const fw = Math.round((bw - 4) * clamp(G.xp / G.xpNext, 0, 1));
  if (fw > 0) { ctx.fillStyle = '#2ce8f5'; ctx.fillRect(bx + 2, by + 2, fw, 1); ctx.fillStyle = '#0099db'; ctx.fillRect(bx + 2, by + 3, fw, 2); ctx.fillStyle = '#124e89'; ctx.fillRect(bx + 2, by + 5, fw, 1); }
  text('LV ' + G.level, bx + bw + 6, by, '#fee761');
  // quest clock of the region you stand in (counts down), run clock, kills, coins, acorns
  const cleared = R.state === 'cleared', qc = cleared ? '#63c74d' : R.night ? '#b55088' : R.T < 60 ? '#e43b44' : '#fee761';
  sheets.ui_icons.draw('clock', 0, W / 2 - 34, 12); text(cleared ? 'DAWN' : R.night ? 'NIGHT' : fmtTime(R.T), W / 2 - 26, 8, qc, 10);
  text(fmtTime(G.time), W / 2 - 26, 20, '#c0cbdc', 6);
  if (G.risk && (G.frame / 20 | 0) % 2 === 0) text('ALL AT STAKE', W / 2 + 40, 10, '#e43b44', 6);
  sheets.ui_icons.draw('skull', 0, W - 60, 12); text(String(G.kills), W - 52, 8, '#ffffff');
  sheets.coin.drawFrame(0, W - 60, 24); text(String(G.coins), W - 52, 20, '#fee761');
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 36); text(String(G.acorns), W - 52, 32, '#b86f50');
  // Zelda-style screen grid of the whole realm: where you are, where the waystones are, which regions are yours
  const cw = 5, chh = 4, gx = 6, gy = 32;
  ctx.fillStyle = 'rgba(24,20,37,0.7)'; ctx.fillRect(gx - 1, gy - 1, M.cols * cw + 2, M.rows * chh + 2);
  for (const k of REGION_ORDER) {
    const Rg = M.regions[k], st = G.reg[k], col = st.state === 'cleared' ? '#3e8948' : st.entered ? '#3a4466' : '#262b44';
    for (let sy = 0; sy < Rg.rows; sy++) for (let sx = 0; sx < Rg.cols; sx++) { ctx.fillStyle = col; ctx.fillRect(gx + (REGIONS[k].at[0] + sx) * cw, gy + (REGIONS[k].at[1] + sy) * chh, cw - 1, chh - 1); }
    if (st.entered || regionOpen(k)) { ctx.fillStyle = st.state === 'cleared' ? '#2ce8f5' : st.state === 'awake' ? '#b55088' : '#e43b44'; ctx.fillRect(gx + Math.floor(Rg.mark.x / SCR_W) * cw + 1, gy + Math.floor(Rg.mark.y / SCR_H) * chh + 1, cw - 3, chh - 3); }
  }
  for (const g of M.gates) if (!g.sealed) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(gx + Math.floor(g.tx / SCR_W) * cw + (g.a === 'meadow' && g.b === 'dunes' || g.a === 'dunes' && g.b === 'frost' ? 0 : 0), gy + Math.floor(g.ty / SCR_H) * chh, 2, 2); }
  const psx = Math.floor(p.x / TS / SCR_W), psy = Math.floor(p.y / TS / SCR_H);
  if ((G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#fee761'; ctx.fillRect(gx + psx * cw, gy + psy * chh, cw - 1, chh - 1); }
  text('M', gx + M.cols * cw + 4, gy + 12, '#8b9bb4', 6);
  // weapon slots (left, empty slots shown) and passives (right)
  const slots = maxWeapons(); let i = 0;
  for (const k in G.weapons) {
    const x = 6 + i * 22, y = H - 28, evo = G.weapons[k] >= 6;
    drawPanel(x, y, 22, 22, evo); drawIcon(WEAPONS[k].icon, x + 11, y + 11);
    text(evo ? 'EV' : String(G.weapons[k]), x + 18 - (evo ? 4 : 0), y + 14, evo ? '#f77622' : G.weapons[k] >= 5 ? '#2ce8f5' : '#fee761', 6); i++;
  }
  for (; i < slots; i++) { drawPanel(6 + i * 22, H - 28, 22, 22, false); ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(6 + i * 22 + 3, H - 25, 16, 16); }
  let j = 0;
  for (const k in G.passives) {
    const x = W - 28 - j * 22, y = H - 28;
    drawPanel(x, y, 22, 22, false); drawPassiveIcon(PASSIVES[k], x + 11, y + 11);
    if (G.passives[k] > 1) text(String(G.passives[k]), x + 18, y + 14, '#fee761', 6); j++;
  }
  for (; j < MAX_PASSIVES; j++) { drawPanel(W - 28 - j * 22, H - 28, 22, 22, false); ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(W - 28 - j * 22 + 3, H - 25, 16, 16); }
  let rx = 6; for (const e in G.res) { text(RESONANCE[e].name, rx, H - 36, ELEMENTS[e].color, 5); rx += RESONANCE[e].name.length * 5 + 6; }
  const bosses = G.enemies.filter(e => e.boss);
  bosses.forEach((b, n) => { text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, 30 + n * 14, b.enraged ? '#b55088' : '#e43b44', 6, 'center'); ctx.fillStyle = '#181425'; ctx.fillRect(W / 2 - 61, 38 + n * 14, 122, 6); ctx.fillStyle = b.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(W / 2 - 60, 39 + n * 14, Math.max(0, Math.round(120 * b.hp / b.maxHp)), 4); });
  if (G.banner) { ctx.save(); ctx.globalAlpha = Math.min(1, G.banner.t * 2); text(G.banner.msg, W / 2, 72, G.banner.color, 10, 'center'); ctx.restore(); }
  if (G.questShow > 0 && !bosses.length) text(cleared ? `${REGIONS[G.regionKey].name}: CLEARED. THE WAYSTONE IS THE WAY HOME.` : `${REGIONS[G.regionKey].name}: ${REGIONS[G.regionKey].quest.toUpperCase()}  -  M: MAP`, W / 2, 56, '#fee761', 6, 'center');
  if (G.nearHome && G.state === 'play') text('E: STAND AT THE WAYSTONE AND GO HOME', W / 2, H - 40, (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff', 6, 'center');
  if (G.sealedNear) { const F = REGIONS[G.sealedNear.b]; text(`SEALED. ${F.name} LIES BEYOND.`, W / 2, H - 52, '#8b9bb4', 6, 'center'); text(`(A FUTURE REGION: ${F.quest.toUpperCase()})`, W / 2, H - 42, '#8b9bb4', 5, 'center'); }
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
}
// The realm map: every region's terrain (fogged until you have set foot in it or charted it), gates, waystones, beacons
// of the region you are in, and the two future regions as boxes so the shape of what is coming is visible.
function drawMapOverlay() {
  dim(0.85);
  const M = G.map, p = G.player, sc = 1, ox = 12, oy = 40, mw = M.tw * sc, mh = M.th * sc;
  text('THE REALM', W / 2, 8, '#fee761', 10, 'center');
  const R = curReg(), Rd = REGIONS[G.regionKey];
  text(`${Rd.name}: ${R.state === 'cleared' ? 'CLEARED' : Rd.quest.toUpperCase()}`, W / 2, 24, '#c0cbdc', 6, 'center');
  ctx.fillStyle = '#181425'; ctx.fillRect(ox - 2, oy - 2, mw + 4, mh + 4);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, ox, oy, mw, mh);
  for (const k of REGION_ORDER) {
    const Rg = M.regions[k], st = G.reg[k], x = ox + Rg.x0 * sc, y = oy + Rg.y0 * sc, w = (Rg.x1 - Rg.x0 + 1) * sc, h = (Rg.y1 - Rg.y0 + 1) * sc;
    const known = st.entered || regionOpen(k);
    if (!known) { ctx.fillStyle = 'rgba(24,20,37,0.92)'; ctx.fillRect(x, y, w, h); text(regionSeen(k) ? REGIONS[k].name : '? ? ?', x + w / 2, y + h / 2 - 8, '#8b9bb4', 6, 'center'); text(regionSeen(k) ? 'BEYOND A GATE' : 'UNKNOWN', x + w / 2, y + h / 2 + 4, '#5a6988', 5, 'center'); }
    else if (!st.entered) { ctx.fillStyle = 'rgba(24,20,37,0.55)'; ctx.fillRect(x, y, w, h); }
    ctx.strokeStyle = st.state === 'cleared' ? '#63c74d' : k === G.regionKey ? '#fee761' : 'rgba(24,20,37,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    if (known) text(REGIONS[k].name + (st.state === 'cleared' ? ' - CLEARED' : ''), x + 4, y + 3, st.state === 'cleared' ? '#63c74d' : '#ffffff', 5);
    if (known) sheets.waystone.draw('glow', G.frame * 16, ox + (Rg.mark.x + 0.5) * sc, oy + (Rg.mark.y - 0.5) * sc);
    if (st.entered) for (const bc of Rg.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(ox + bc.x / TS * sc - 1, oy + bc.y / TS * sc - 1, 3, 3); }
    if (st.entered) for (const ch of G.pickups) if (ch.kind === 'chest' && regionKeyAt(ch.x, ch.y) === k) sheets.chest.draw('closed', 0, ox + ch.x / TS * sc, oy + ch.y / TS * sc, { scale: 0.75 });
  }
  for (const g of M.gates) if (!g.sealed) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(ox + g.tx * sc - 2, oy + g.ty * sc - 2, 5, 5); }
  // future regions: boxes off the east edge
  FUTURE_REGIONS.forEach((k, i) => {
    const F = REGIONS[k], x = ox + mw + 6, y = oy + i * (mh / 2 + 4), w = W - x - 10, h = mh / 2 - 4;
    ctx.fillStyle = 'rgba(24,20,37,0.9)'; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#3a4466'; ctx.setLineDash([2, 2]); ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); ctx.setLineDash([]);
    text(F.name, x + w / 2, y + h / 2 - 12, '#8b9bb4', 6, 'center'); text('SEALED', x + w / 2, y + h / 2, '#5a6988', 6, 'center'); text('SOMEDAY', x + w / 2, y + h / 2 + 10, '#5a6988', 5, 'center');
  });
  for (const e of G.enemies) if (e.boss) sheets.ui_glyph.draw('cross', 0, ox + e.x / TS * sc, oy + e.y / TS * sc);
  if ((G.frame / 12 | 0) % 2 === 0) sheets.portrait.draw(G.hero.portrait, 0, ox + p.x / TS * sc, oy + p.y / TS * sc);
  const y2 = oy + mh + 8;
  const left = R.state === 'cleared' ? 'DAWN. THIS REGION IS YOURS.' : R.night ? 'NIGHT HAS FALLEN HERE' : `${fmtTime(R.T)} UNTIL NIGHTFALL HERE`;
  text(left, W / 2, y2, R.state === 'cleared' ? '#63c74d' : R.night ? '#b55088' : '#fee761', 8, 'center');
  const RM = M.regions[G.regionKey];
  text(R.state === 'cleared' ? (G.risk ? 'ALL AT STAKE. A CLEARED WAYSTONE TAKES YOU HOME.' : 'STAND AT THE WAYSTONE TO GO HOME.') : R.state === 'awake' ? 'THE BOSS IS AWAKE. FINISH IT.' : `WAKE THE BOSS AT THE WAYSTONE. BEACONS ${R.beacons}/${RM.beacons.length} OPEN THE VAULT.`, W / 2, y2 + 14, '#8b9bb4', 6, 'center');
  text('RED GATES OPEN WHEN YOU CLEAR A REGION AND PRESS ON      M / ESC: BACK', W / 2, H - 12, '#8b9bb4', 6, 'center');
}
function drawLevelUp() {
  dim();
  text(G.vaultRoll ? 'VAULT TREASURE!' : 'LEVEL UP!', W / 2, 26, '#fee761', 16, 'center');
  text(`CHOOSE A POWER     WEAPONS ${Object.keys(G.weapons).length}/${maxWeapons()}   ITEMS ${Object.keys(G.passives).length}/${MAX_PASSIVES}`, W / 2, 46, '#c0cbdc', 6, 'center');
  for (let i = 0; i < 3; i++) {
    const c = G.choices[i], r = choiceRect(i), sel = i === G.sel;
    drawPanel(r.x, r.y, r.w, r.h, sel);
    const def = c.type === 'evo' ? EVOS[c.key] : c.type === 'weapon' ? WEAPONS[c.key] : PASSIVES[c.key];
    const rarity = c.type === 'evo' ? 'legendary' : c.type === 'weapon' ? (c.lv === 0 ? 'epic' : c.lv === 4 ? 'legendary' : 'rare') : 'common';
    sheets.ui_slot.draw(rarity, 0, r.x + 24, r.y + 23, { scale: 2 });
    if (c.type === 'passive') drawPassiveIcon(def, r.x + 24, r.y + 23, 1.2); else drawIcon(WEAPONS[c.key].icon, r.x + 24, r.y + 23, 1.2);
    const tag = c.type === 'evo' ? 'EVOLVE!' : c.type === 'weapon' ? (c.lv === 0 ? 'NEW!' : c.lv === 4 ? 'MAX' : 'LV ' + (c.lv + 1)) : (c.lv === 0 || def.once ? '' : 'LV ' + (c.lv + 1));
    text(def.name.toUpperCase(), r.x + 50, r.y + 8, c.type === 'evo' ? '#f77622' : sel ? '#fee761' : '#ffffff');
    if (tag) text(tag, r.x + r.w - 12, r.y + 8, tag === 'NEW!' ? '#63c74d' : tag === 'EVOLVE!' ? '#f77622' : '#2ce8f5', 8, 'right');
    text(def.desc, r.x + 50, r.y + 22, '#c0cbdc', 6);
    if (c.type !== 'passive') {
      const el = ELEMENTS[WEAPONS[c.key].elem || 'steel']; text(el.name, r.x + r.w - 12, r.y + 23, el.color, 6, 'right');
      const ev = EVOS[c.key], hasP = ev && G.passives[ev.with];
      if (c.type === 'weapon' && ev) text(`EVOLVES AT LV 5 WITH ${PASSIVES[ev.with].name.toUpperCase()}${hasP ? ' (OWNED!)' : ''}`, r.x + 50, r.y + 34, hasP ? '#63c74d' : '#5a6988', 5);
      const sameEl = Object.keys(G.weapons).filter(k => k !== c.key && (WEAPONS[k].elem || 'steel') === (WEAPONS[c.key].elem || 'steel')).length;
      if (c.type === 'weapon' && c.lv === 0 && sameEl) text(`${el.name} RESONANCE!`, r.x + r.w - 12, r.y + 34, el.color, 5, 'right');
    } else {
      const partner = Object.keys(EVOS).filter(k => EVOS[k].with === c.key && G.weapons[k] && G.weapons[k] < 6);
      if (partner.length) text(`EVOLVES ${partner.map(k => WEAPONS[k].name.toUpperCase()).join(', ')}`, r.x + 50, r.y + 34, '#63c74d', 5);
    }
    if (sel) sheets.ui_cursor.draw('bounce', G.frame * 16, r.x - 8, r.y + 22);
  }
  const rr = rerollRect(); drawPanel(rr.x, rr.y, rr.w, rr.h, G.rerolls > 0);
  text(G.rerolls > 0 ? `R: REROLL (${G.rerolls} LEFT)` : 'NO REROLLS (SHRINE)', rr.x + rr.w / 2, rr.y + 6, G.rerolls > 0 ? '#fee761' : '#5a6988', 6, 'center');
  text('1 2 3 / ARROWS + ENTER / TAP', W / 2, H - 20, '#8b9bb4', 6, 'center');
}
// The choice after a region's boss falls (and again at any cleared waystone): bank the run, or press on and put it all
// at stake. Pressing on asks twice, in red.
function drawChoice() {
  dim(0.8);
  const c = G.choice, st = runStake(), before = clearedRegions(), heroesNow = HERO_ORDER.filter(heroOpen).length;
  text(c.atStone ? 'THE WAYSTONE HUMS. GO HOME?' : 'THE WAY HOME OPENS', W / 2, 22, '#2ce8f5', 14, 'center');
  drawPanel9('ui_panel_gold', 'gold', W / 2 - 200, 44, 400, 116);
  text('WHAT THIS RUN IS WORTH RIGHT NOW', W / 2, 52, '#fee761', 8, 'center');
  sheets.acorn.draw('idle', G.frame * 16, W / 2 - 96, 70); text(`${st.total} ACORNS  (QUEST BONUS ${st.bonus}, GREED x${G.mods.greed.toFixed(2)})`, W / 2 - 86, 66, '#ffffff', 6);
  const lines = [];
  for (const k of G.cleared) lines.push(`${REGIONS[k].name} CLEARED${regionClears(k) ? '' : '  -  FIRST TIME: CHARTS IT FOR THE PORTAL'}`);
  const newLands = REGION_ORDER.filter(k => !regionClears(k) && G.cleared.includes(k)).length;
  if (newLands) lines.push(`SHRINE BLESSINGS WOULD REACH LV ${Math.min(5, 1 + before + newLands)}`);
  const hc = Object.assign({}, META.heroClears[G.heroKey] || {}); let gain = 0; for (const k of G.cleared) if (!hc[k]) { hc[k] = 1; gain++; }
  if (gain) lines.push(`${G.hero.name.toUpperCase()} MASTERY +${gain}`);
  if (G.cleared.includes('meadow') && !heroOpen('violet')) lines.push('VIOLET WOULD JOIN THE HALL OF HEROES');
  if (G.cleared.includes('hollow') && !heroOpen('fern')) lines.push('FERN WOULD JOIN THE HALL OF HEROES');
  lines.slice(0, 6).forEach((l, i) => text(l, W / 2 - 96, 80 + i * 10, '#63c74d', 6));
  if (!c.confirm) {
    text('GO HOME: THE PORTAL TAKES ALL OF IT TO THE VILLAGE.   PRESS ON: THE GATES OPEN, AND ALL OF IT IS AT STAKE.', W / 2, 150, '#c0cbdc', 5, 'center');
    const b0 = choiceBtnRect(0), b1 = choiceBtnRect(1);
    drawPanel(b0.x, b0.y, b0.w, b0.h, c.sel === 0); text('GO HOME', b0.x + b0.w / 2, b0.y + 8, c.sel === 0 ? '#fee761' : '#ffffff', 10, 'center'); text('KEEP EVERYTHING', b0.x + b0.w / 2, b0.y + 26, '#63c74d', 6, 'center');
    drawPanel(b1.x, b1.y, b1.w, b1.h, c.sel === 1); text('PRESS ON', b1.x + b1.w / 2, b1.y + 8, c.sel === 1 ? '#fee761' : '#ffffff', 10, 'center'); text('RISK EVERYTHING', b1.x + b1.w / 2, b1.y + 26, '#e43b44', 6, 'center');
    if (c.sel === 1) text('IF YOU DIE OUT THERE YOU LOSE EVERYTHING ABOVE. NO ACORNS. NO CLEARS. NOTHING.', W / 2, 216, (G.frame / 15 | 0) % 2 ? '#e43b44' : '#ffffff', 6, 'center');
    else text('THE REGIONS BEYOND ARE HARDER. ONLY A CLEARED WAYSTONE LEADS HOME.', W / 2, 216, '#8b9bb4', 6, 'center');
    sheets.ui_cursor.draw('bounce', G.frame * 16, (c.sel === 0 ? b0.x : b1.x) - 8, b0.y + 20);
    text(`LEFT / RIGHT   ENTER: CHOOSE${c.atStone ? '   ESC: NOT YET' : ''}`, W / 2, H - 14, '#8b9bb4', 6, 'center');
  } else {
    ctx.fillStyle = 'rgba(228,59,68,0.18)'; ctx.fillRect(0, 140, W, 96);
    text('ARE YOU SURE?', W / 2, 146, '#e43b44', 14, 'center');
    text(`DIE OUT THERE AND YOU WALK HOME WITH NOTHING: NOT THE ${st.total} ACORNS, NOT THE CLEARS, NOT THE MASTERY.`, W / 2, 166, '#ffffff', 6, 'center');
    const b0 = { x: W / 2 - 200, y: 180, w: 190, h: 34 }, b1 = { x: W / 2 + 10, y: 180, w: 190, h: 34 };
    drawPanel(b0.x, b0.y, b0.w, b0.h, c.sel === 0); text('NO, TAKE ME HOME', b0.x + b0.w / 2, b0.y + 8, c.sel === 0 ? '#fee761' : '#ffffff', 8, 'center'); text('BANK IT ALL', b0.x + b0.w / 2, b0.y + 22, '#63c74d', 6, 'center');
    drawPanel(b1.x, b1.y, b1.w, b1.h, c.sel === 1); text('YES, RISK IT ALL', b1.x + b1.w / 2, b1.y + 8, c.sel === 1 ? '#e43b44' : '#ffffff', 8, 'center'); text('I KNOW WHAT I AM DOING', b1.x + b1.w / 2, b1.y + 22, '#e43b44', 6, 'center');
    sheets.ui_cursor.draw('bounce', G.frame * 16, (c.sel === 0 ? b0.x : b1.x) - 8, b0.y + 17);
    text('LEFT / RIGHT   ENTER: CHOOSE   ESC: BACK', W / 2, H - 14, '#8b9bb4', 6, 'center');
  }
}
function drawOver() {
  dim();
  const lost = G.lost;
  text(lost ? 'FALLEN. EVERYTHING LOST.' : 'GAME OVER', W / 2, 44, '#e43b44', lost ? 16 : 20, 'center');
  text(`${REGIONS[G.regionKey].name}   SURVIVED ${fmtTime(G.time)}`, W / 2, 80, '#ffffff', 8, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}   COINS ${G.coins}`, W / 2, 96, '#fee761', 8, 'center');
  sheets[G.hero.sheet].drawFrame(6, W / 2, 132, { scale: 3 });
  if (lost) {
    text(`YOU PRESSED ON WITH ${lost.total} ACORNS AT STAKE. THEY ARE GONE.`, W / 2, 160, '#e43b44', 6, 'center');
    text(lost.regions.length ? `UNBANKED: ${lost.regions.map(k => REGIONS[k].name).join(', ')}` : '', W / 2, 172, '#e43b44', 6, 'center');
    text('WHAT YOU LEARNED STAYS: THE BESTIARY, THE MAP IN YOUR HEAD, THE RECORDS.', W / 2, 186, '#8b9bb4', 6, 'center');
  } else {
    sheets.acorn.draw('idle', G.time * 1000, W / 2 - 60, 168); text(`+${G.earned} ACORNS CARRIED HOME`, W / 2 - 50, 164, '#b86f50');
    const tips = ['THE SHRINE MAKES EVERY RUN A LITTLE STRONGER.', 'FARM THE FIRST MINUTES, THEN GO FOR THE WAYSTONE.', 'PRESS M FOR THE MAP. PLAN THE ROUTE BEFORE NIGHT.', 'LIGHT THE THREE BEACONS AND THE VAULT OPENS.', 'ONE-RUN BOOSTS FROM BRANN AND MORREL ARE CHEAP INSURANCE.', 'BEASTS FEAR DIFFERENT THINGS. THE NOTICE BOARD REMEMBERS WHAT YOU LEARN.', 'A LV 5 WEAPON AND ITS PARTNER ITEM EVOLVE INTO SOMETHING FEARSOME.'];
    text(tips[META.runs % tips.length], W / 2, 186, '#8b9bb4', 6, 'center');
  }
  G.notes.forEach((n, i) => text(n, W / 2, 200 + i * 10, '#63c74d', 6, 'center'));
  if ((G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE VILLAGE', W / 2, 240, '#c0cbdc', 8, 'center');
}
function drawClear() {
  dim(Math.min(0.75, G.clearT * 0.5));
  if (G.clearT < 0.6) return;
  text('HOME SAFE!', W / 2, 40, '#fee761', 18, 'center');
  text(`${G.cleared.length} REGION${G.cleared.length === 1 ? '' : 'S'} CLEARED IN ${fmtTime(G.time)}: ${G.cleared.map(k => REGIONS[k].name).join(', ')}`, W / 2, 72, '#ffffff', 6, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}`, W / 2, 86, '#c0cbdc', 8, 'center');
  sheets.shadow.draw('idle', 0, W / 2, 134, { scale: 3 }); sheets[G.hero.sheet].draw('walk', G.clearT * 1000, W / 2, 120, { scale: 3 });
  sheets.acorn.draw('idle', G.clearT * 1000, W / 2 - 84, 158); text(`+${G.earned} ACORNS  (QUEST BONUS ${G.bonus})`, W / 2 - 74, 154, '#b86f50');
  G.notes.forEach((n, i) => text(n, W / 2, 176 + i * 10, '#63c74d', 6, 'center'));
  if (G.clearT > 1 && (G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE VILLAGE', W / 2, 240, '#c0cbdc', 8, 'center');
}
// title screen
const title = { t: 0, parade: [] };
function renderTitle(dt) {
  title.t += dt;
  drawTitleWorld(Math.round(title.t * 20), 0);
  dim();
  if (title.parade.length === 0) { ['shroomp', 'slime', 'bat', 'ghost', 'skeleton', 'spiny', 'crab', 'beetle', 'imp'].forEach((n, i) => title.parade.push({ n, x: 300 + i * 36, at: i * 137 })); }
  for (const e of title.parade) {
    e.x -= dt * 24; e.at += dt * 1000; if (e.x < -20) e.x = W + 60;
    sheets.shadow.draw('idle', 0, e.x, 214);
    sheets[e.n].draw('walk', e.at, e.x, 207 + (ETYPES[e.n].fly ? Math.sin(e.at / 150) * 2 : 0), { flip: true, alpha: ETYPES[e.n].alpha });
  }
  sheets.shadow.draw('idle', 0, 120, 216, { scale: 2 });
  sheets.hero.draw('walk', title.t * 1000, 120, 200, { scale: 2 });
  sheets.king_shroomp.draw('walk', title.t * 1000, W - 60, 190, { flip: true });
  sheets.ui_logo.draw('logo', 0, W / 2, 62, { scale: 3 });
  sheets.star.draw('fly', title.t * 1000, W / 2 - 160, 62); sheets.star.draw('fly', title.t * 1000 + 100, W / 2 + 160, 62);
  text('2.0 REALM', W / 2 + 140, 92, '#c0cbdc', 8, 'center');
  if ((title.t * 2 | 0) % 2 === 0) text('PRESS ENTER OR TAP TO VISIT THE VILLAGE', W / 2, 126, '#c0cbdc', 8, 'center');
  text('WASD / ARROWS TO MOVE  -  WEAPONS FIRE ON THEIR OWN  -  M FOR THE MAP', W / 2, 148, '#8b9bb4', 6, 'center');
  text('ONE REALM. CLEAR A REGION, THEN GO HOME RICH OR PRESS ON AND RISK IT ALL.', W / 2, 160, '#8b9bb4', 6, 'center');
}


