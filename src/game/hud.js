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
  drawGatewayHud();
  const p = G.player, hs = sheets.ui_heart, M = G.map, R = curReg(), ward = inWard(p.x, p.y);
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
  else {
  text(pressure.clock,W/2,2,qc,6,'center');
  text(gatewayActive()?'FILL THE RING':!G.begun ? '--:--' : cleared ? 'DAWN' : R.night ? 'NIGHT' : fmtTime(R.T),W/2,12,qc,gatewayActive()?7:10,'center');
  }
  if(!gatewayActive()&&!M.rooms)text(G.begun?'PRESSURE '+fmtTime(G.time)+(pressure.extraDamage?' +HIT':''):'SAFE IN TOWN',W/2,25,'#c0cbdc',6,'center');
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
  bosses.forEach((b, n) => { text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, 30 + n * 14, b.enraged ? '#b55088' : '#e43b44', 6, 'center'); ctx.fillStyle = '#181425'; ctx.fillRect(W / 2 - 61, 38 + n * 14, 122, 6); ctx.fillStyle = b.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(W / 2 - 60, 39 + n * 14, Math.max(0, Math.round(120 * b.hp / b.maxHp)), 4); });
  const objective=worldObjective(),notice=G.banner&&G.banner.msg!==objective;
  if (notice) drawHudNotice(G.banner.msg,G.banner.color,Math.min(1,G.banner.t*2));
  // a new objective is announced for a few seconds and then leaves the screen; the map (M) keeps the full quest list
  if (!notice&&!bosses.length && G.state==='play'&&!HUB.menu && G.questShow>0) drawHudNotice(objective,'#fee761',Math.min(1,G.questShow));
  // the prompt line at the foot of the screen
  let prompt = null, pc = '#fee761';
  if (ward && !G.begun) prompt = canAdventure()?'MAPLE GARDEN. VISIT THE KEEPERS OR LEAVE THROUGH THE SOUTH GATE.':'VISIT TAM BY THE SOUTH GATE BEFORE SETTING OFF.';
  if (HUB.near) prompt = null; // The local bubble shows interaction range without another banner.
  else if (G.nearHome) { prompt = 'ENTER: STEP INTO THE WAYSTONE AND GO HOME'; pc = (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff'; }
  else if (G.nearGate) {
    const g = G.nearGate, r = REGION_DEFS[g.to];
    prompt = g.open && r?.interior ? `DESCEND INTO ${r.name}` : g.open && G.map.rooms ? 'CLIMB THE STAIR BACK TO THE MEADOW' : g.open && r && !r.future ? `FOLLOW THE TRAIL TO ${r.name}` : g.open ? `${g.label || 'THE GATE'} STANDS OPEN` : `${g.label || 'THE GATE'}: ${r ? r.name : 'BEYOND'} LIES BEYOND`;
    pc = '#8b9bb4';
    if (r && r.future) text('(NOT BUILT YET: ' + r.hint + ')', W / 2, H - 40, '#5a6988', 5, 'center');
  }
  if (prompt && G.state === 'play' && !HUB.menu) text(prompt, W / 2, H - 30, pc, Math.min(6,Math.floor((W-12)/prompt.length)), 'center');
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (manualSwordAim && aimPointer && G.state === 'play' && !HUB.menu) {
    const x = Math.round(aimPointer.x), y = Math.round(aimPointer.y);
    ctx.fillStyle = '#fee761';
    ctx.fillRect(x - 5, y, 3, 1); ctx.fillRect(x + 3, y, 3, 1);
    ctx.fillRect(x, y - 5, 1, 3); ctx.fillRect(x, y + 3, 1, 3);
  }
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
  const discoveries=[...new Set(combatTextLayout().discoveries.map(t=>t.str))].slice(-2);
  if(!notice&&G.questShow<=0)discoveries.forEach((s,i)=>text(s,W/2,H-64+i*10,'#c0cbdc',6,'center'));
  drawFieldControls();
}
function drawHudNotice(message,color,alpha){
  const lines=wrap(message,38),y=H-76;
  ctx.save();ctx.globalAlpha=alpha;ctx.fillStyle='rgba(19,22,38,.9)';ctx.fillRect(100,y-4,280,lines.length*10+8);
  lines.forEach((line,i)=>text(line,W/2,y+i*10,color,7,'center'));ctx.restore();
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
