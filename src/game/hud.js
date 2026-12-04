function iconFrame(name) { return name === 'lightning' ? 1 : 0; }
function drawSnowflake(x, y, radius, rotation = 0) {
  ctx.save(); ctx.translate(Math.round(x), Math.round(y));
  // Snapped pixels keep the six branching arms crisp as the flake grows.
  for (const [color, size] of [['#124e89', 3], ['#2ce8f5', 2], ['#ffffff', 1]]) {
    ctx.fillStyle = color;
    const dot = (px, py) => ctx.fillRect(Math.round(px) - Math.floor(size / 2), Math.round(py) - Math.floor(size / 2), size, size);
    for (let i = 0; i < 6; i++) {
      const a = rotation + i * Math.PI / 3, dx = Math.cos(a), dy = Math.sin(a);
      for (let n = 0; n <= radius; n++) dot(dx * n, dy * n);
      for (const side of [-1, 1]) for (let n = 0; n <= radius * 0.3; n++) {
        const b = a + side * Math.PI / 3;
        dot(dx * radius * 0.55 + Math.cos(b) * n, dy * radius * 0.55 + Math.sin(b) * n);
      }
    }
  }
  ctx.restore();
}
function drawIcon(name, x, y, scale) {
  if (name === 'ice_shard') { drawSnowflake(x, y, 7 * (scale || 1)); return; }
  const s = sheets[name], f = iconFrame(name), w = name === 'whip' ? 32 : s.w;
  s.drawFrame(f, x, y, { scale: (scale || 1) * (w >= 24 ? 0.65 : w === 8 ? 1.6 : 1) });
}
function drawPassiveIcon(def, x, y, scale) { if (def.stat) sheets.ui_stat.draw(def.stat, 0, x, y, { scale: (scale || 1) * 1.6 }); else drawIcon(def.icon, x, y, scale); }
function drawHud() {
  drawGatewayHud(); drawLanternHud();
  const p = G.player, hs = sheets.ui_heart, M = G.map, R = curReg();
  for (let i = 0; i < p.maxHp / 2; i++) { const v = p.hp - i * 2; hs.draw(v >= 2 ? 'full' : v === 1 ? 'half' : 'empty', 0, 10 + i * 10, 12); }
  const bs = sheets.ui_bar, bx = 6, by = 20, bw = 120;
  bs.draw('left', 0, bx + 4, by + 4); for (let x = bx + 8; x < bx + bw - 8; x += 8) bs.draw('mid', 0, x + 4, by + 4); bs.draw('right', 0, bx + bw - 4, by + 4);
  const fw = Math.round((bw - 4) * clamp(G.xp / G.xpNext, 0, 1));
  if (fw > 0) { ctx.fillStyle = '#2ce8f5'; ctx.fillRect(bx + 2, by + 2, fw, 1); ctx.fillStyle = '#0099db'; ctx.fillRect(bx + 2, by + 3, fw, 2); ctx.fillStyle = '#124e89'; ctx.fillRect(bx + 2, by + 5, fw, 1); }
  text('LV ' + G.level, bx + bw + 6, by, '#fee761');
  const cleared = R.state === 'cleared';
  const qc = !G.begun ? '#8b9bb4' : cleared ? '#63c74d' : R.night ? '#b55088' : R.T < 60 ? '#e43b44' : '#fee761';
  const pressure=pressureSnapshot();
  if(M.rooms)drawCryptHud();
  else if(drawFieldHud()){}   // the slice's field and King's ring (field.js)
  else {
  text(pressure.clock,W/2,2,qc,6,'center');
  text(gatewayActive()?'FILL THE RING':!G.begun ? '--:--' : cleared ? 'DAWN' : R.night ? 'NIGHT' : fmtTime(R.T),W/2,12,qc,gatewayActive()?7:10,'center');
  }
  if(!gatewayActive()&&!M.rooms&&!fieldOn())text(G.begun?'PRESSURE '+fmtTime(G.time)+(pressure.extraDamage?' +HIT':''):'SAFE IN TOWN',W/2,25,'#c0cbdc',6,'center');
  if (G.risk && (G.frame / 20 | 0) % 2 === 0) text('ALL AT STAKE', W / 2 + 40, 10, '#e43b44', 6);
  sheets.ui_icons.draw('skull', 0, W - 60, 12); text(String(G.kills), W - 52, 8, '#ffffff');
  // the bank is always the number you own; what this run has picked up rides underneath until the expedition ends (active runs cannot resume after reload)
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 24); text(String(META.acorns), W - 52, 20, '#b86f50');
  if (G.acorns > 0) text('+' + G.acorns, W - 52, 32, '#fee761', 6);
  // the corner map: the region at one pixel per tile, with where you are and what matters
  if(M.rooms)drawCryptMini();
  else if(META.journey.owned){
  const mw = Math.round(M.tw / 3), mh = Math.round(M.th / 3), gx = 6, gy = 32;
  ctx.fillStyle = 'rgba(24,20,37,0.65)'; ctx.fillRect(gx - 1, gy - 1, mw + 2, mh + 2);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, gx, gy, mw, mh);
  const mx = t => gx + t / M.tw * mw, my = t => gy + t / M.th * mh;
  if (M.stone) { ctx.fillStyle = cleared ? '#2ce8f5' : R.state === 'awake' ? '#b55088' : '#e43b44'; ctx.fillRect(mx(M.stone.tx) - 1, my(M.stone.ty) - 1, 3, 3); }
  for (const bc of M.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(mx(bc.tx), my(bc.ty), 2, 2); }
  for (const g of M.gates) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(mx(g.tx) - 1, my(g.ty) - 1, 3, 3); }
  // Match the atlas's live objectives, including all remaining collection targets.
  const points=atlasEntriesFor(M,'quests').flatMap(e=>[e.target,...e.related]);
  for(const k of M.keepers)if(keeperVisible(k)&&keeperQuestMarker(k))points.push(k);
  if(META.story.gatewayReward){const alder=M.keepers.find(k=>k.role==='alderTown');if(alder)points.push(alder);}
  const seen=new Set();
  for(const q of points){
    const x=Math.round(mx(q.x/TS)),y=Math.round(my(q.y/TS)),id=x+','+y;
    if(seen.has(id))continue;seen.add(id);
    ctx.fillStyle='#181425';ctx.fillRect(x-2,y-2,5,5);
    ctx.fillStyle='#fee761';ctx.fillRect(x-1,y-1,3,3);ctx.fillStyle='#181425';ctx.fillRect(x,y,1,1);
  }
  const dest = G.navigation && mapNavigationTarget();   // a set destination is a gold mark on the corner map, nothing more
  if (dest) { ctx.fillStyle = '#fee761'; ctx.fillRect(mx(dest.x / TS) - 1, my(dest.y / TS) - 1, 3, 3); }
  if ((G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(mx(p.x / TS) - 1, my(p.y / TS) - 1, 3, 3); }
  }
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
  const heroUnderBar = Math.abs(G.player.x - aimCamera.x - W / 2) < 72 && G.player.y - aimCamera.y < 58 + bosses.length * 14;
  if (heroUnderBar) ctx.globalAlpha = 0.3;
  bosses.forEach((b, n) => { text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, 30 + n * 14, b.enraged ? '#b55088' : '#e43b44', 6, 'center'); ctx.fillStyle = '#181425'; ctx.fillRect(W / 2 - 61, 38 + n * 14, 122, 6); ctx.fillStyle = b.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(W / 2 - 60, 39 + n * 14, Math.max(0, Math.round(120 * b.hp / b.maxHp)), 4); });
  ctx.globalAlpha = 1;
  drawMessageRow(hudMessage());
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (manualSwordAim && aimPointer && G.state === 'play' && !HUB.menu) {
    const x = Math.round(aimPointer.x), y = Math.round(aimPointer.y);
    ctx.fillStyle = '#fee761';
    ctx.fillRect(x - 5, y, 3, 1); ctx.fillRect(x + 3, y, 3, 1);
    ctx.fillRect(x, y - 5, 1, 3); ctx.fillRect(x, y + 3, 1, 3);
  }
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
  drawFieldControls();
}
// The message row: one line of words at a time, always in the same place above the slots. Whatever happened (a
// banner) speaks first, then what you stand at (a gate, the waystone home), then a new objective, then the town's
// welcome, then what a beast is weak to. A waiting objective keeps its few seconds until the row is free (update.js).
function hudMessage() {
  if (G.state !== 'play' || HUB.menu || G.bossIntro) return null;
  if (G.banner) return { kind: 'banner', msg: G.banner.msg, color: G.banner.color, alpha: Math.min(1, G.banner.t * 2) };
  const p = G.player, near = HUB.near ? null : hudPrompt();   // a keeper or sign shows its own bubble instead
  if (near) return near;
  if (G.questShow > 0 && !G.enemies.some(e => e.boss && !e.dead)) return { kind: 'quest', msg: worldObjective(), color: '#fee761', alpha: Math.min(1, G.questShow) };
  if (!HUB.near && inWard(p.x, p.y) && !G.begun) return { kind: 'ward', msg: canAdventure() ? 'MAPLE GARDEN. VISIT THE KEEPERS OR LEAVE THROUGH THE SOUTH GATE.' : 'VISIT TAM BY THE SOUTH GATE BEFORE SETTING OFF.', color: '#8b9bb4', alpha: 1 };
  const d = combatTextLayout().discoveries;
  return d.length ? { kind: 'discovery', msg: d[d.length - 1].str, color: '#c0cbdc', alpha: 1 } : null;
}
function hudPrompt() {
  if (G.nearHome) return { kind: 'prompt', msg: 'ENTER: STEP INTO THE WAYSTONE AND GO HOME', color: (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff', alpha: 1 };
  if (G.ringAsk) return { kind: 'prompt', msg: 'THE RING IS QUIET. E: CALL ' + ETYPES[REGION_DEFS[G.regionKey].bosses[0]].title + ' OUT AGAIN', color: '#c98ee6', alpha: 1 };
  const g = G.nearGate; if (!g) return null;
  const r = REGION_DEFS[g.to];
  if (SLICE && !g.open && g.to === 'woods' && heroOpen('violet')) return { kind: 'prompt', msg: META.story.gatewayLead ? 'THE FALLEN OAK IS SHUT. SEAL THE SOUTHEAST ARCH WITH ALDER FIRST.' : 'THE FALLEN OAK IS SHUT. VIOLET, IN TOWN, KNOWS WHAT STIRS BEYOND IT.', color: '#c98ee6', alpha: 1 };
  if (!g.open && g.sealed) return { kind: 'prompt', msg: g.sealed, color: '#c98ee6', alpha: 1 };
  const msg = g.open && r?.interior ? `DESCEND INTO ${r.name}` : g.open && G.map.rooms ? 'CLIMB THE STAIR BACK TO THE MEADOW' : g.open && r && !r.future ? `FOLLOW THE TRAIL TO ${r.name}` : g.open ? `${g.label || 'THE GATE'} STANDS OPEN` : `${g.label || 'THE GATE'}: ${r ? r.name : 'BEYOND'} LIES BEYOND` + (r?.future ? ' (NOT BUILT YET: ' + r.hint + ')' : '');
  return { kind: 'prompt', msg, color: '#c0cbdc', alpha: 1 };
}
function drawMessageRow(m) {
  if (!m || !m.msg) return;
  const lines = wrap(m.msg, 50).slice(0, 3), w = Math.max(...lines.map(l => l.length)) * 7 + 16, h = lines.length * 10 + 7, y = H - 40 - h;
  ctx.save(); ctx.globalAlpha = m.alpha;
  ctx.fillStyle = 'rgba(19,22,38,.9)'; ctx.fillRect(Math.round(W / 2 - w / 2), y, w, h);
  ctx.fillStyle = '#3a4466'; ctx.fillRect(Math.round(W / 2 - w / 2), y + h - 1, w, 1);
  lines.forEach((l, i) => text(l, W / 2, y + 4 + i * 10, m.color, 7, 'center'));
  ctx.restore();
}
// The full-resolution field atlas is isolated from combat and balance code.
function drawMapOverlay() { renderPixelMap(); }
function drawLevelUp() { renderPixelLevelUp(); }
function drawChoice() { renderExpeditionOutcome('choice'); }
function drawOver() { renderExpeditionOutcome('death'); }
function drawClear() {
  dim(Math.min(0.75, G.clearT * 0.5));
  if (G.clearT < 0.6) { menuReady=false; return; }
  renderExpeditionOutcome('home');
}
