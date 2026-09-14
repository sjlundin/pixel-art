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
  text(G.begun ? fmtTime(G.time) : 'SAFE', W / 2 - 26, 20, '#c0cbdc', 6);
  if (G.risk && (G.frame / 20 | 0) % 2 === 0) text('ALL AT STAKE', W / 2 + 40, 10, '#e43b44', 6);
  sheets.ui_icons.draw('skull', 0, W - 60, 12); text(String(G.kills), W - 52, 8, '#ffffff');
  // the bank is always the number you own; what this run has picked up rides underneath until it is banked or lost
  sheets.acorn.draw('idle', G.time * 1000, W - 60, 24); text(String(META.acorns), W - 52, 20, '#b86f50');
  if (G.acorns > 0) text('+' + G.acorns, W - 52, 32, '#fee761', 6);
  // the corner map: the region at one pixel per tile, with where you are and what matters
  if(META.journey.owned){
  const mw = Math.round(M.tw / 3), mh = Math.round(M.th / 3), gx = 6, gy = 32;
  ctx.fillStyle = 'rgba(24,20,37,0.65)'; ctx.fillRect(gx - 1, gy - 1, mw + 2, mh + 2);
  ctx.drawImage(M.mini, 0, 0, M.tw, M.th, gx, gy, mw, mh);
  const mx = t => gx + t / M.tw * mw, my = t => gy + t / M.th * mh;
  if (M.stone) { ctx.fillStyle = cleared ? '#2ce8f5' : R.state === 'awake' ? '#b55088' : '#e43b44'; ctx.fillRect(mx(M.stone.tx) - 1, my(M.stone.ty) - 1, 3, 3); }
  for (const bc of M.beacons) { ctx.fillStyle = bc.lit ? '#fee761' : '#5a6988'; ctx.fillRect(mx(bc.tx), my(bc.ty), 2, 2); }
  for (const g of M.gates) { ctx.fillStyle = g.open ? '#63c74d' : '#e43b44'; ctx.fillRect(mx(g.tx) - 1, my(g.ty) - 1, 3, 3); }
  const dest = G.navigation && mapNavigationTarget();   // a set destination is a gold mark on the corner map, nothing more
  if (dest) { ctx.fillStyle = '#fee761'; ctx.fillRect(mx(dest.x / TS) - 1, my(dest.y / TS) - 1, 3, 3); }
  if ((G.frame / 15 | 0) % 2 === 0) { ctx.fillStyle = '#ffffff'; ctx.fillRect(mx(p.x / TS) - 1, my(p.y / TS) - 1, 3, 3); }
  text('M', gx + mw + 3, gy + mh - 6, '#8b9bb4', 6);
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
  if (notice) { ctx.save(); ctx.globalAlpha = Math.min(1, G.banner.t * 2); text(G.banner.msg, W / 2, 72, G.banner.color, Math.min(10, Math.floor((W-20)/G.banner.msg.length)), 'center'); ctx.restore(); }
  // a new objective is announced for a few seconds and then leaves the screen; the map (M) keeps the full quest list
  if (!bosses.length && G.state==='play'&&!HUB.menu && G.questShow>0) { ctx.save(); ctx.globalAlpha = Math.min(1, G.questShow); text(objective, W/2, notice?88:72, '#fee761', Math.min(6,Math.floor((W-20)/objective.length)), 'center'); ctx.restore(); }
  // the prompt line at the foot of the screen
  let prompt = null, pc = '#fee761';
  if (ward && !G.begun) prompt = canAdventure()?'MAPLE GARDEN. VISIT THE KEEPERS OR LEAVE THROUGH THE SOUTH GATE.':'VISIT TAM BY THE SOUTH GATE BEFORE SETTING OFF.';
  if (HUB.near) prompt = keeperInteractionPrompt(HUB.near);
  else if (G.nearHome) { prompt = 'ENTER: STEP INTO THE WAYSTONE AND GO HOME'; pc = (G.frame / 20 | 0) % 2 ? '#2ce8f5' : '#ffffff'; }
  else if (G.nearGate) {
    const g = G.nearGate, r = REGION_DEFS[g.to];
    prompt = g.open && r && !r.future ? `FOLLOW THE TRAIL TO ${r.name}` : g.open ? `${g.label || 'THE GATE'} STANDS OPEN` : `${g.label || 'THE GATE'}: ${r ? r.name : 'BEYOND'} LIES BEYOND`;
    pc = '#8b9bb4';
    if (r && r.future) text('(NOT BUILT YET: ' + r.hint + ')', W / 2, H - 40, '#5a6988', 5, 'center');
  }
  if (prompt && G.state === 'play' && !HUB.menu) text(prompt, W / 2, H - 30, pc, Math.min(6,Math.floor((W-12)/prompt.length)), 'center');
  if(codexOpen() && G.state==='play' && !HUB.menu) text('C: CODEX',W-6,52,'#c0cbdc',6,'right');
  if (G.fast) text('FAST x4', W / 2, 250, '#f77622', 6, 'center');
  if (manualSwordAim && aimPointer && G.state === 'play' && !HUB.menu) {
    const x = Math.round(aimPointer.x), y = Math.round(aimPointer.y);
    ctx.fillStyle = '#fee761';
    ctx.fillRect(x - 5, y, 3, 1); ctx.fillRect(x + 3, y, 3, 1);
    ctx.fillRect(x, y - 5, 1, 3); ctx.fillRect(x, y + 3, 1, 3);
  }
  if (G.bot) text('AUTOPILOT', W / 2, 258, '#f77622', 6, 'center');
}
// The full-resolution field atlas is isolated from combat and balance code.
function drawMapOverlay() { renderPixelMap(); }
function drawLevelUp() { renderPixelLevelUp(); }
function drawChoice() {
  dim(0.8);
  const c = G.choice, st = runStake(), before = clearedRegions();
  text(c.atStone ? 'THE WAYSTONE HUMS. GO HOME?' : 'THE WAY HOME OPENS', W / 2, 22, '#2ce8f5', 14, 'center');
  drawPanel9('ui_panel_gold', 'gold', W / 2 - 200, 44, 400, 100);
  text('WHAT THIS RUN IS WORTH RIGHT NOW', W / 2, 52, '#fee761', 8, 'center');
  sheets.acorn.draw('idle', G.frame * 16, W / 2 - 96, 70); text(`${st.total} ACORNS  (QUEST BONUS ${st.bonus}, GREED x${G.mods.greed.toFixed(2)})`, W / 2 - 86, 66, '#ffffff', 6);
  const lines = [];
  if(G.carriedBook&&!META.story.bookRecovered)lines.push('LOST BOOK: BRING IT SAFELY HOME TO ELWIN');
  if(G.maps.woods?.campState==='restored'&&!META.camps.lanternrest)lines.push('LANTERNREST: NEW STARTING POINT IF YOU GO HOME');
  if(G.maps.woods?.lodgeState==='rescued'&&!META.story.fern)lines.push('GO HOME TO RECRUIT FERN');
  for (const k of G.cleared) lines.push(`${REGION_DEFS[k].name} CLEARED${regionClears(k) ? '' : ' (FIRST TIME: CHARTED)'}`);
  const newLands = REGION_ORDER.filter(k => !regionClears(k) && G.cleared.includes(k)).length;
  if (newLands) lines.push(`SHRINE BLESSINGS WOULD REACH LV ${Math.min(5, 1 + before + newLands)}`);
  const hc = Object.assign({}, META.heroClears[G.heroKey] || {}); let gain = 0;
  for (const k of G.cleared) if (!hc[k]) { hc[k] = 1; gain++; }
  if (gain) lines.push(`${G.hero.name.toUpperCase()} MASTERY +${gain}`);
  if (G.cleared.includes('meadow') && !heroOpen('violet')) lines.push('VIOLET WOULD JOIN THE HALL OF HEROES');
  lines.slice(0, 5).forEach((l, i) => text(l, W / 2 - 96, 80 + i * 10, '#63c74d', 6));
  text('RETURN TO THE WARD TO SECURE YOUR REWARDS AND DISCOVERIES.', W / 2, 152, '#c0cbdc', 6, 'center');
  const b = choiceBtnRect();
  drawPanel(b.x, b.y, b.w, b.h, true);
  text('GO HOME', b.x + b.w / 2, b.y + 8, '#fee761', 10, 'center');
  text('KEEP EVERYTHING', b.x + b.w / 2, b.y + 26, '#63c74d', 6, 'center');
  sheets.ui_cursor.draw('bounce', G.frame * 16, b.x - 8, b.y + 20);
  text('ENTER: GO HOME', W / 2, H - 14, '#8b9bb4', 6, 'center');
}

function drawOver() {
  dim();
  const lost = G.lost;
  text(lost ? 'FALLEN. EVERYTHING LOST.' : 'GAME OVER', W / 2, 44, '#e43b44', lost ? 16 : 20, 'center');
  text(`${REGION_DEFS[G.regionKey].name}   SURVIVED ${fmtTime(G.time)}`, W / 2, 80, '#ffffff', 8, 'center');
  text(`LEVEL ${G.level}   KILLS ${G.kills}`, W / 2, 96, '#fee761', 8, 'center');
  sheets[G.hero.sheet].drawFrame(6, W / 2, 132, { scale: 3 });
  if (lost) {
    text(`YOU PRESSED ON WITH ${lost.total} ACORNS AT STAKE. THEY ARE GONE.`, W / 2, 160, '#e43b44', 6, 'center');
    text('WHAT YOU LEARNED STAYS: THE BESTIARY, THE CAMPS YOU LIT, THE RECORDS.', W / 2, 176, '#8b9bb4', 6, 'center');
  } else {
    sheets.acorn.draw('idle', G.time * 1000, W / 2 - 60, 168); text(`+${G.earned} ACORNS CARRIED HOME`, W / 2 - 50, 164, '#b86f50');
    const tips = ['THE SHRINE MAKES EVERY RUN A LITTLE STRONGER.', 'FARM THE MEADOWS, THEN GO FOR KINGSHILL.', 'PRESS M FOR THE MAP. PLAN THE ROUTE BEFORE NIGHT.', 'LIGHT THE THREE BEACONS AND THE VAULT OPENS.', 'LIGHT THE FORD CAMP AND YOU CAN SET OUT FROM IT.', 'BEASTS FEAR DIFFERENT THINGS. THE NOTICE BOARD REMEMBERS.'];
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
