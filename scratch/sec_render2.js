// ------------------------------------------------------------ render (run)
function drawMap(camx, camy) {
  const M = G.map;
  const x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS));
  const x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS));
  const wf = sheets.water.frame('flow', G.time * 1000);
  const imgs = TSHEETS.map(n => sheets[n].img);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * M.tw + tx, px = tx * TS - camx, py = ty * TS - camy, s = M.gs[i];
    ctx.drawImage(imgs[s], (s === TS_WATER ? wf : M.gf[i]) * 16, 0, 16, 16, px, py, 16, 16);
    if (M.deco[i] >= 0) ctx.drawImage(imgs[0], M.deco[i] * 16, 0, 16, 16, px, py, 16, 16);
  }
}
function propShadow(p) {
  const k = p.d.shadow;
  if (!k) return;
  sheets.shadow.draw('idle', 0, p.x, (p.ty + 1) * TS - 4, { scale: k, alpha: 0.85 });
}
function drawProp(p) {
  const s = sheets[p.d.s], t = p.t + G.time * 1000;
  if (p.d.anchor === 'base') s.draw(p.d.a, t, p.x, (p.ty + 1) * TS - s.h / 2);
  else s.draw(p.d.a, t, p.x, p.y);
}
function render() {
  const p = G.player, M = G.map;
  let camx = Math.round(clamp(p.x - W / 2, 0, M.pw - W)), camy = Math.round(clamp(p.y - H / 2 + 6, 0, M.ph - H));
  if (G.shake > 0) { camx += irnd(-2, 2); camy += irnd(-2, 2); }
  ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, H);
  drawMap(camx, camy);
  ctx.save(); ctx.translate(-camx, -camy);
  const sh = sheets.shadow;
  const vis = it => it.x > camx - 90 && it.x < camx + W + 90 && it.y > camy - 150 && it.y < camy + H + 60;
  const list = [];
  for (const q of M.props) if (vis(q)) { propShadow(q); list.push({ sy: q.sy, prop: q }); }
  for (const k of M.keepers) if (k.npc && vis(k)) { sh.draw('idle', 0, k.x, k.y + 7); list.push({ sy: k.y + 8, keeper: k }); }
  for (const e of G.enemies) { const d = ETYPES[e.type]; if (e.boss) sh.draw('idle', 0, e.x, e.y + 14, { scale: 2 }); else sh.draw('idle', 0, e.x, e.y + (d.fly ? 10 : 7), { alpha: d.fly ? 0.5 : 1 }); list.push({ sy: e.y, e }); }
  if (G.state !== 'over') { sh.draw('idle', 0, p.x, p.y + 7); list.push({ sy: p.y, player: true }); }
  for (const pk of G.pickups) list.push({ sy: pk.kind === 'chest' ? pk.y + 6 : pk.y - 1000, pk });
  list.sort((a, b) => a.sy - b.sy);
  for (const it of list) {
    if (it.prop) drawProp(it.prop);
    else if (it.keeper) sheets[it.keeper.npc].draw(HUB.menu && HUB.menu.t === it.keeper ? 'talk' : 'idle', it.keeper.at + G.time * 1000, it.keeper.x, it.keeper.y, { flip: p.x < it.keeper.x - 2 });
    else if (it.e) {
      const e = it.e, d = ETYPES[e.type], s = sheets[e.type];
      const bob = d.fly ? Math.sin(e.at / 150) * 2 : 0, frozen = G.freeze > 0 && !e.boss;
      if (e.tele > 0) s.drawFrame(s.anim('walk').to, e.x, e.y + bob, { flip: e.flip, alpha: d.alpha });
      else s.draw('walk', frozen ? 0 : e.at, e.x, e.y - (e.boss ? 4 : 0) + bob, { flip: e.flip, white: e.flash > 0, alpha: frozen ? 0.7 : d.alpha });
      if (e.slow > 0 || frozen) { ctx.fillStyle = 'rgba(44,232,245,0.35)'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 6, 12, 12); }
      if (e.burn > 0) { ctx.fillStyle = 'rgba(247,118,34,0.35)'; ctx.fillRect(Math.round(e.x) - 5, Math.round(e.y) - 7 + Math.round(Math.sin(G.time * 20)), 10, 12); }
      if (e.boss) { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(e.x) - 17, Math.round(e.y) + 14, 34, 4); ctx.fillStyle = e.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(Math.round(e.x) - 16, Math.round(e.y) + 15, Math.max(0, Math.round(32 * e.hp / e.maxHp)), 2); }
    } else if (it.player) {
      const shown = p.inv <= 0 || (G.frame % 6) < 3;
      if (shown) sheets[G.hero.sheet].draw(p.anim, p.at, p.x, p.y, { flip: p.flip });
      if (G.mods.guardCd && p.guard <= 0) sheets.ui_glyph.draw('star', 0, p.x + 7, p.y - 9);
    } else if (it.pk) {
      const pk = it.pk, s = sheets[pk.kind];
      const by = pk.kind === 'chest' ? 0 : Math.sin(pk.t * 5) * 1.5;
      s.draw(pk.kind === 'chest' ? 'closed' : s.first.name, pk.t * 1000, pk.x, pk.y + by);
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
  for (const e of G.enemies) if (e.aim) {
    const k = 1 - e.aimT / 0.4, ax = Math.round(e.aim.x), ay = Math.round(e.aim.y);
    ctx.strokeStyle = 'rgba(228,59,68,' + (0.7 + k * 0.3) + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(Math.round(e.x), Math.round(e.y) + 3); ctx.lineTo(ax, ay + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax, ay + 3, 12 - k * 5, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(228,59,68,' + (0.3 + k * 0.5) + ')'; ctx.beginPath(); ctx.arc(ax, ay + 3, 3, 0, 6.283); ctx.fill();
  }
  // a cleared waystone glows: it is the way home
  if (curReg().state === 'cleared' && M.stone) {
    ctx.strokeStyle = `rgba(44,232,245,${0.4 + Math.sin(G.time * 4) * 0.3})`;
    ctx.beginPath(); ctx.arc(M.stone.x, M.stone.y + 4, 16 + Math.sin(G.time * 4) * 2, 0, 6.283); ctx.stroke();
  }
  for (const f of G.fx) sheets[f.sheet].draw(f.anim, f.t, f.x, f.y);
  for (const t of G.texts) text(t.str, Math.round(t.x), Math.round(t.y), t.color, 8, 'center');
  ctx.restore();
  if (curReg().night) { ctx.fillStyle = 'rgba(20,16,70,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (G.begun && curReg().state !== 'cleared' && curReg().T < 60) { ctx.fillStyle = `rgba(60,20,80,${(60 - curReg().T) / 60 * 0.3})`; ctx.fillRect(0, 0, W, H); }
  drawHud();
  if (HUB.menu) drawMenu(HUB.menu, 1 / 60);
  else if (G.state === 'levelup') drawLevelUp();
  else if (G.state === 'choice') drawChoice();
  else if (G.state === 'map') drawMapOverlay();
  else if (G.state === 'pause') { dim(); text('PAUSED', W / 2, H / 2 - 12, '#fee761', 16, 'center'); text('P TO RESUME   M FOR THE MAP', W / 2, H / 2 + 14, '#c0cbdc', 8, 'center'); text(G.risk ? 'Q TO GIVE UP. EVERYTHING AT STAKE IS LOST.' : 'Q TO GIVE UP AND WALK BACK TO THE WARD', W / 2, H / 2 + 30, G.risk ? '#e43b44' : '#8b9bb4', 6, 'center'); }
  else if (G.state === 'over') drawOver();
  else if (G.state === 'clear') drawClear();
  if (touch && G.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 24, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(d, 24);
    ctx.beginPath(); ctx.arc(touch.ox + dx / d * l, touch.oy + dy / d * l, 8, 0, 6.283); ctx.fill();
  }
}
function iconFrame(name) { return name === 'slash' || name === 'lightning' ? 1 : 0; }
function drawIcon(name, x, y, scale) {
  const s = sheets[name], f = iconFrame(name), w = name === 'whip' ? 32 : s.w;
  s.drawFrame(f, x, y, { scale: (scale || 1) * (w >= 24 ? 0.65 : w === 8 ? 1.6 : 1) });
}
function drawPassiveIcon(def, x, y, scale) { if (def.stat) sheets.ui_stat.draw(def.stat, 0, x, y, { scale: (scale || 1) * 1.6 }); else drawIcon(def.icon, x, y, scale); }
function drawHud() {
  const p = G.player, hs = sheets.ui_heart, M = G.map, R = curReg(), ward = inWard(p.x, p.y);
  for (let i = 0; i < p.maxHp / 2; i++) { const v = p.hp - i * 2; hs.draw(v >= 2 ? 'full' : v === 1 ? 'half' : 'empty', 0, 10 + i * 10, 12); }
  const bs = sheets.ui_bar, bx = 6, by = 20, bw = 120;
  bs.draw('left', 0, bx + 4, by + 4); for (let x = bx + 8; x < bx + bw - 8; x += 8) bs.draw('mid', 0, x + 4, by + 4); bs.draw('right', 0, bx + bw - 4, by + 4);
  const fw = Math.round((bw - 4) * clamp(G.xp / G.xpNext, 0, 1));
  if (fw > 0) { ctx.fillStyle = '#2ce8f5'; ctx.fillRect(bx + 2, by + 2, fw, 1); ctx.fillStyle = '#0099db'; ctx.fillRect(bx + 2, by + 3, fw, 2); ctx.fillStyle = '#124e89'; ctx.fillRect(bx + 2, by + 5, fw, 1); }
  text('LV ' + G.level, bx + bw + 6, by, '#fee761');
  const cleared = R.state === 'cleared';
  const qc = !G.begun ? '#8b9bb4' : cleared ? '#63c74d' : R.night ? '#b55088' : R.T < 60 ? '#e43b44' : '#fee761';
  sheets.ui_icons.draw('clock', 0, W / 2 - 34, 12);
  text(!G.begun ? '--:--' : cleared ? 'DAWN' : R.night ? 'NIGHT' : fmtTime(R.T), W / 2 - 26, 8, qc, 10);
  text(G.begun ? fmtTime(G.time) : 'THE WARD', W / 2 - 26, 20, '#c0cbdc', 6);
  if (G.risk && (G.frame / 20 | 0) % 2 === 0) text('ALL AT STAKE', W / 2 + 40, 10, '#e43b44', 6);
  sheets.ui_icons.draw('skull', 0, W - 60, 12); text(String(G.kills), W - 52, 8, '#ffffff');
  sheets.coin.drawFrame(0, W - 60, 24); text(String(G.coins), W - 52, 20, '#fee761');
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 36); text(String(G.acorns), W - 52, 32, '#b86f50');
  // the corner map: the region at one pixel per tile, with where you are and what matters
  const mw = Math.round(M.tw / 3), mh = Math.round(M.th / 3), gx = 6, gy = 32;
  ctx.fillStyle = 'rgba(24,20,37,0.65)'; ctx.fillRect(gx - 1, gy - 1, mw + 2, mh + 2);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, gx, gy, mw, mh);
  const mx = t => gx + t / M.tw * mw, my = t => gy + t / M.th * mh;
  if (M.stone) { ctx.fillStyle = cleared ? '#2ce8f5' : R.state === 'awake' ? '#b55088' : '#e43b44'; ctx.fillRect(mx(M.stone.tx) - 1, my(M.stone.ty) - 1, 3, 3); }
  for (const bc of M.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(mx(bc.tx), my(bc.ty), 2, 2); }
  for (const g of M.gates) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(mx(g.tx) - 1, my(g.ty) - 1, 3, 3); }
  if ((G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(mx(p.x / TS) - 1, my(p.y / TS) - 1, 3, 3); }
  text('M', gx + mw + 3, gy + mh - 6, '#8b9bb4', 6);
  // weapon slots (left, empty ones shown) and items (right)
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
  if (G.questShow > 0 && !bosses.length) text(`${REGION_DEFS[G.regionKey].quest.toUpperCase()}  -  M: MAP`, W / 2, 56, '#fee761', 6, 'center');
  // the prompt line at the foot of the screen
  let prompt = null, pc = '#fee761';
  if (ward && !G.begun) prompt = 'THE OUTER WARD OF CASTLE LUMEN. WALK SOUTH THROUGH THE GATE TO SET OUT.';
  if (HUB.near) prompt = `ENTER: ${HUB.near.who === 'NOTICE BOARD' ? 'READ THE BESTIARY' : 'TALK TO ' + HUB.near.who}`;
  else if (G.nearHome) { prompt = 'ENTER: STEP INTO THE WAYSTONE AND GO HOME'; pc = (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff'; }
  else if (G.nearGate) {
    const g = G.nearGate, r = REGION_DEFS[g.to];
    prompt = g.open ? `${g.label || 'THE GATE'} STANDS OPEN` : `${g.label || 'THE GATE'}: ${r ? r.name : 'BEYOND'} LIES BEYOND`;
    pc = '#8b9bb4';
    if (r && r.future) text('(NOT BUILT YET: ' + r.hint + ')', W / 2, H - 40, '#5a6988', 5, 'center');
  }
  if (prompt && G.state === 'play') text(prompt, W / 2, H - 30, pc, 6, 'center');
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
}
// The region map: the whole of Willow Meadows at two pixels per tile, with everything that matters.
function drawMapOverlay() {
  dim(0.85);
  const M = G.map, p = G.player, R = curReg();
  const sc = Math.max(1, Math.min(Math.floor(456 / M.tw), Math.floor(196 / M.th)));
  const mw = M.tw * sc, mh = M.th * sc, ox = Math.round(W / 2 - mw / 2), oy = 30;
  text(M.name || 'THE REGION', W / 2, 8, '#fee761', 10, 'center');
  text(R.state === 'cleared' ? 'CLEARED. THE WAYSTONE LEADS HOME.' : REGION_DEFS[G.regionKey].quest.toUpperCase(), W / 2, 20, '#c0cbdc', 6, 'center');
  ctx.fillStyle = '#181425'; ctx.fillRect(ox - 2, oy - 2, mw + 4, mh + 4);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, ox, oy, mw, mh);
  const mx = t => ox + t * sc, my = t => oy + t * sc;
  if (M.ward) { ctx.strokeStyle = '#fee761'; ctx.lineWidth = 1; ctx.strokeRect(mx(M.ward.x0 / TS) + 0.5, my(M.ward.y0 / TS) + 0.5, (M.ward.x1 - M.ward.x0) / TS * sc, (M.ward.y1 - M.ward.y0) / TS * sc); }
  for (const bc of M.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(mx(bc.tx) - 1, my(bc.ty) - 1, sc + 2, sc + 2); }
  for (const g of M.gates) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(mx(g.tx) - 1, my(g.ty) - 1, sc + 2, sc + 2); }
  if (M.camp) { ctx.fillStyle = META.camps.ford ? '#feae34' : '#5a6988'; ctx.fillRect(mx(M.camp.tx) - 1, my(M.camp.ty) - 1, sc + 2, sc + 2); }
  for (const q of M.props) if ((q.name === 'chest' || q.name === 'vault') && !q.taken) sheets.chest.draw('closed', 0, mx(q.tx), my(q.ty), { scale: 0.75 });
  if (M.runegate && !M.runegate.open) sheets.rune_gate.draw('closed', 0, mx(M.runegate.tx), my(M.runegate.ty), { scale: 0.75 });
  if (M.stone) sheets.waystone.draw('glow', G.frame * 16, mx(M.stone.tx), my(M.stone.ty));
  if (M.objects.great_gate) { const o = M.objects.great_gate; sheets.ui_lock.draw('locked', 0, mx(o.x), my(o.y)); }
  for (const e of G.enemies) if (e.boss) sheets.ui_glyph.draw('cross', 0, mx(e.x / TS), my(e.y / TS));
  if ((G.frame / 12 | 0) % 2 === 0) sheets.portrait.draw(G.hero.portrait, 0, mx(p.x / TS), my(p.y / TS));
  const y2 = oy + mh + 8;
  text(!G.begun ? 'THE WARD IS SAFE. THE CLOCK STARTS WHEN YOU LEAVE IT.' : R.state === 'cleared' ? 'DAWN. THIS REGION IS YOURS.' : R.night ? 'NIGHT HAS FALLEN' : `${fmtTime(R.T)} UNTIL NIGHTFALL`,
    W / 2, y2, !G.begun ? '#8b9bb4' : R.state === 'cleared' ? '#63c74d' : R.night ? '#b55088' : '#fee761', 8, 'center');
  text(`BEACONS ${R.beacons}/${M.beacons.length} OPEN THE VAULT      GOLD RING = THE WARD      LOCK = THE GREAT GATE`, W / 2, y2 + 14, '#8b9bb4', 6, 'center');
  text('M / ESC: BACK', W / 2, H - 12, '#8b9bb4', 6, 'center');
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
function drawChoice() {
  dim(0.8);
  const c = G.choice, st = runStake(), before = clearedRegions();
  text(c.atStone ? 'THE WAYSTONE HUMS. GO HOME?' : 'THE WAY HOME OPENS', W / 2, 22, '#2ce8f5', 14, 'center');
  drawPanel9('ui_panel_gold', 'gold', W / 2 - 200, 44, 400, 100);
  text('WHAT THIS RUN IS WORTH RIGHT NOW', W / 2, 52, '#fee761', 8, 'center');
  sheets.acorn.draw('idle', G.frame * 16, W / 2 - 96, 70); text(`${st.total} ACORNS  (QUEST BONUS ${st.bonus}, GREED x${G.mods.greed.toFixed(2)})`, W / 2 - 86, 66, '#ffffff', 6);
  const lines = [];
  for (const k of G.cleared) lines.push(`${REGION_DEFS[k].name} CLEARED${regionClears(k) ? '' : ' (FIRST TIME: CHARTED)'}`);
  const newLands = REGION_ORDER.filter(k => !regionClears(k) && G.cleared.includes(k)).length;
  if (newLands) lines.push(`SHRINE BLESSINGS WOULD REACH LV ${Math.min(5, 1 + before + newLands)}`);
  const hc = Object.assign({}, META.heroClears[G.heroKey] || {}); let gain = 0;
  for (const k of G.cleared) if (!hc[k]) { hc[k] = 1; gain++; }
  if (gain) lines.push(`${G.hero.name.toUpperCase()} MASTERY +${gain}`);
  if (G.cleared.includes('meadow') && !heroOpen('violet')) lines.push('VIOLET WOULD JOIN THE HALL OF HEROES');
  lines.slice(0, 5).forEach((l, i) => text(l, W / 2 - 96, 80 + i * 10, '#63c74d', 6));
  if (!c.confirm) {
    text('GO HOME: BANK ALL OF IT IN THE WARD.   PRESS ON: THE GATES OPEN AND ALL OF IT IS AT STAKE.', W / 2, 152, '#c0cbdc', 5, 'center');
    const b0 = choiceBtnRect(0), b1 = choiceBtnRect(1);
    drawPanel(b0.x, b0.y, b0.w, b0.h, c.sel === 0); text('GO HOME', b0.x + b0.w / 2, b0.y + 8, c.sel === 0 ? '#fee761' : '#ffffff', 10, 'center'); text('KEEP EVERYTHING', b0.x + b0.w / 2, b0.y + 26, '#63c74d', 6, 'center');
    drawPanel(b1.x, b1.y, b1.w, b1.h, c.sel === 1); text('PRESS ON', b1.x + b1.w / 2, b1.y + 8, c.sel === 1 ? '#fee761' : '#ffffff', 10, 'center'); text('RISK EVERYTHING', b1.x + b1.w / 2, b1.y + 26, '#e43b44', 6, 'center');
    if (c.sel === 1) text('IF YOU DIE OUT THERE YOU LOSE EVERYTHING ABOVE. NO ACORNS. NO CLEARS. NOTHING.', W / 2, 216, (G.frame / 15 | 0) % 2 ? '#e43b44' : '#ffffff', 6, 'center');
    else text('NIGHT KEEPS COMING AND THE BEASTS KEEP GROWING. ONLY THE WAYSTONE LEADS HOME.', W / 2, 216, '#8b9bb4', 6, 'center');
    sheets.ui_cursor.draw('bounce', G.frame * 16, (c.sel === 0 ? b0.x : b1.x) - 8, b0.y + 20);
    text(`LEFT / RIGHT   ENTER: CHOOSE${c.atStone ? '   ESC: NOT YET' : ''}`, W / 2, H - 14, '#8b9bb4', 6, 'center');
  } else {
    ctx.fillStyle = 'rgba(228,59,68,0.2)'; ctx.fillRect(0, 148, W, 92);
    text('ARE YOU SURE?', W / 2, 150, '#e43b44', 14, 'center');
    text('DIE OUT THERE AND YOU WALK HOME WITH NOTHING.', W / 2, 168, '#ffffff', 6, 'center');
    text(`NOT THE ${st.total} ACORNS. NOT THE CLEARS. NOT THE MASTERY.`, W / 2, 178, (G.frame / 15 | 0) % 2 ? '#e43b44' : '#ffffff', 6, 'center');
    const b0 = { x: W / 2 - 200, y: 192, w: 190, h: 34 }, b1 = { x: W / 2 + 10, y: 192, w: 190, h: 34 };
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
  text(`${REGION_DEFS[G.regionKey].name}   SURVIVED ${fmtTime(G.time)}`, W / 2, 80, '#ffffff', 8, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}   COINS ${G.coins}`, W / 2, 96, '#fee761', 8, 'center');
  sheets[G.hero.sheet].drawFrame(6, W / 2, 132, { scale: 3 });
  if (lost) {
    text(`YOU PRESSED ON WITH ${lost.total} ACORNS AT STAKE. THEY ARE GONE.`, W / 2, 160, '#e43b44', 6, 'center');
    text('WHAT YOU LEARNED STAYS: THE BESTIARY, THE CAMPS YOU LIT, THE RECORDS.', W / 2, 176, '#8b9bb4', 6, 'center');
  } else {
    sheets.acorn.draw('idle', G.time * 1000, W / 2 - 60, 168); text(`+${G.earned} ACORNS CARRIED HOME`, W / 2 - 50, 164, '#b86f50');
    const tips = ['THE SHRINE MAKES EVERY RUN A LITTLE STRONGER.', 'FARM THE MEADOWS, THEN GO FOR KINGSHILL.', 'PRESS M FOR THE MAP. PLAN THE ROUTE BEFORE NIGHT.', 'LIGHT THE THREE BEACONS AND THE VAULT OPENS.', 'LIGHT THE FORD CAMP AND YOU CAN SET OUT FROM IT.', 'BEASTS FEAR DIFFERENT THINGS. THE NOTICE BOARD REMEMBERS.', 'A LV 5 WEAPON AND ITS PARTNER ITEM EVOLVE INTO SOMETHING FEARSOME.'];
    text(tips[META.runs % tips.length], W / 2, 186, '#8b9bb4', 6, 'center');
  }
  G.notes.forEach((n, i) => text(n, W / 2, 200 + i * 10, '#63c74d', 6, 'center'));
  if ((G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE WARD', W / 2, 240, '#c0cbdc', 8, 'center');
}
function drawClear() {
  dim(Math.min(0.75, G.clearT * 0.5));
  if (G.clearT < 0.6) return;
  text('HOME SAFE!', W / 2, 40, '#fee761', 18, 'center');
  text(G.cleared.length ? `${G.cleared.map(k => REGION_DEFS[k].name).join(', ')} IN ${fmtTime(G.time)}` : `WALKED HOME AFTER ${fmtTime(G.time)}`, W / 2, 72, '#ffffff', 6, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}`, W / 2, 86, '#c0cbdc', 8, 'center');
  sheets.shadow.draw('idle', 0, W / 2, 134, { scale: 3 }); sheets[G.hero.sheet].draw('walk', G.clearT * 1000, W / 2, 120, { scale: 3 });
  sheets.acorn.draw('idle', G.clearT * 1000, W / 2 - 84, 158); text(`+${G.earned} ACORNS  (QUEST BONUS ${G.bonus})`, W / 2 - 74, 154, '#b86f50');
  G.notes.forEach((n, i) => text(n, W / 2, 176 + i * 10, '#63c74d', 6, 'center'));
  if (G.clearT > 1 && (G.frame / 30 | 0) % 2 === 0) text('PRESS ENTER TO RETURN TO THE WARD', W / 2, 240, '#c0cbdc', 8, 'center');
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
  text('2.0 THE REALM', W / 2 + 128, 92, '#c0cbdc', 8, 'center');
  if ((title.t * 2 | 0) % 2 === 0) text('PRESS ENTER OR TAP TO ENTER THE OUTER WARD', W / 2, 126, '#c0cbdc', 8, 'center');
  text('WASD / ARROWS TO MOVE  -  WEAPONS FIRE ON THEIR OWN  -  M FOR THE MAP', W / 2, 148, '#8b9bb4', 6, 'center');
  text('CASTLE LUMEN STANDS SEALED. CLEAR THE MEADOWS, THEN GO HOME RICH OR RISK IT ALL.', W / 2, 160, '#8b9bb4', 6, 'center');
}


