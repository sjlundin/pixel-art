// ------------------------------------------------------------ the Ward's keepers and their menus
// The Outer Ward is part of the world, so there is no separate hub screen any more. Keepers stand
// in front of their doors; walking up and pressing Enter opens the same menus the old hub had,
// drawn over a paused game.
const HUB = { menu: null, near: null, t: 0 };
function openKeeper(t) {
  HUB.menu = { kind: t.menu, t, sel: 0, msg: null };
  if (t.menu === 'hall') HUB.menu.sel = Math.max(0, HERO_ORDER.indexOf(META.hero));
  if (t.menu === 'bestiary') HUB.menu.sel = Math.max(0, ENEMY_ORDER.findIndex(k => beast(k).met));
  t.at = 0; SFX.select();
}
function closeMenu() { if (HUB.menu) { HUB.menu.t.at = 0; HUB.menu = null; SFX.select(); } }
function say(msg, bad) { HUB.menu.msg = { text: msg, bad: !!bad, t: 2.4 }; if (bad) SFX.hit(); else SFX.pickup(); }
function spend(cost) { if (META.acorns < cost) { say('NOT ENOUGH ACORNS. THE MEADOWS ARE FULL OF THEM.', true); return false; } META.acorns -= cost; return true; }
function menuItems(m) {
  const items = [];
  if (m.kind === 'shrine') for (const k of STAT_ORDER) {
    const d = STATS[k], lv = statLv(k), cap = statCap(k), maxed = lv >= d.max, capped = lv >= cap;
    items.push({ key: k, name: d.name, desc: d.desc, lv, max: d.max, cap, maxed, capped, req: d.req || 0, cost: maxed ? 0 : d.cost * (lv + 1), icon: (x, y) => sheets[d.sheet || 'ui_stat'].draw(k, 0, x, y, { scale: 2 }) });
  } else if (m.kind === 'shop') for (const it of SHOPS[m.t.shop]) {
    items.push(Object.assign({}, it, { owned: META.boosts[it.key] || 0, icon: (x, y) => drawIcon(it.icon, x, y) }));
  } else if (m.kind === 'unlocks') for (const u of UNLOCKS) {
    const owned = !!META.unlocks[u.key], gated = (u.req || 0) > clearedRegions();
    items.push(Object.assign({ owned, gated, icon: (x, y) => { const s = sheets[u.weapon]; s.drawFrame(iconFrame(u.weapon), x, y, { alpha: owned ? 1 : 0.5 }); } }, u));
  } else if (m.kind === 'setout') for (const s of spawnPoints()) {
    items.push({ key: s.key, name: s.name, desc: s.desc, open: s.open, cost: 0,
      icon: (x, y) => (s.key === 'ward' ? sheets.town_gate.drawFrame(0, x, y, { scale: 0.35 }) : s.key === 'camp' ? sheets.beacon.draw('lit', HUB.t * 1000, x, y) : sheets.waystone.draw('glow', HUB.t * 1000, x, y)) });
  }
  return items;
}
function menuCols(n) { return n > 6 ? 2 : 1; }
function menuRect() { return { x: 32, y: 16, w: 416, h: 196 }; }
function rowRect(i, n) {
  const r = menuRect(), cols = menuCols(n), rows = Math.ceil(n / cols), colW = (r.w - 16) / cols, col = Math.floor(i / rows), row = i % rows, step = rows > 6 ? 22 : 26;
  return { x: r.x + 8 + col * colW, y: r.y + 26 + row * step, w: colW - 4, h: step - 2 };
}
function heroCard(i) { const cx = 240 + (i - 1.5) * 104; return { x: cx - 50, y: 34, w: 100, h: 150, cx }; }
function menuConfirm() {
  const m = HUB.menu, items = menuItems(m), it = items[m.sel];
  if (m.kind === 'shrine') {
    if (it.maxed) return say(`${it.name.toUpperCase()} IS ALREADY AT ITS PEAK.`, true);
    if (it.capped) return say(it.cap === 0 ? `CHART ${it.req} REGION${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CHART ANOTHER REGION TO DEEPEN ${it.name.toUpperCase()}.`, true);
    if (!spend(it.cost)) return;
    META.stats[it.key] = it.lv + 1; saveMeta(); say(`THE MEADOW ANSWERS. ${it.name.toUpperCase()} IS NOW LV ${it.lv + 1}.`);
    if (it.key === 'reroll') G.rerolls = statLv('reroll');
    if (it.key === 'armor') { G.player.maxHp += 2; G.player.hp += 2; }
  } else if (m.kind === 'shop') {
    if (it.owned >= 3) return say('YOU CAN ONLY CARRY THREE OF THOSE.', true);
    if (!spend(it.cost)) return;
    META.boosts[it.key] = it.owned + 1; saveMeta(); say(`${it.name.toUpperCase()} PACKED. IT IS SPENT WHEN YOU LEAVE THE WARD.`);
  } else if (m.kind === 'unlocks') {
    if (it.owned) return say('YOU HAVE READ THAT ONE ALREADY.', true);
    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} REGIONS ARE CHARTED.`, true);
    if (!spend(it.cost)) return;
    META.unlocks[it.key] = true; saveMeta(); say(`${it.name.toUpperCase()} JOINS THE POWER POOL.`);
  } else if (m.kind === 'setout') {
    if (!it.open) return say(it.key === 'camp' ? 'LIGHT THE FORD CAMP OUT IN THE FIELD FIRST.' : 'CLEAR KINGSHILL AND CARRY IT HOME FIRST.', true);
    HUB.menu = null; startRun(it.key);
  } else if (m.kind === 'hall') {
    const k = HERO_ORDER[m.sel];
    if (!k) return say(`${FUTURE_HERO.blurb}. ${FUTURE_HERO.hint}.`, true);
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);
    META.hero = k; saveMeta(); say(`${HEROES[k].name.toUpperCase()} STEPS FORWARD. GOOD CHOICE.`);
    const keep = { x: G.player.x, y: G.player.y };
    newGame('ward'); G.player.x = keep.x; G.player.y = keep.y;
    HUB.menu = null;
  }
  else closeMenu();
}
function menuMove(d, axis) {
  const m = HUB.menu;
  if (m.kind === 'hall') { if (axis === 'x') { m.sel = (m.sel + d + 4) % 4; SFX.select(); } return; }
  if (m.kind === 'bestiary') { const n = ENEMY_ORDER.length, c = BEAST_COLS; m.sel = axis === 'x' ? (m.sel + d + n) % n : clamp(m.sel + d * c, 0, n - 1); SFX.select(); return; }
  if (!['shrine', 'shop', 'unlocks', 'setout'].includes(m.kind)) return;
  const n = menuItems(m).length, rows = Math.ceil(n / menuCols(n));
  if (axis === 'x') { if (menuCols(n) === 1) return; m.sel = (m.sel + d * rows + n) % n; } else m.sel = (m.sel + d + n) % n;
  SFX.select();
}
function hubPress(k) {
  const m = HUB.menu;
  if (k === 'Escape' || k === 'Backspace' || k === 'q' || k === 'Q') return closeMenu();
  if (k === 'ArrowUp' || k === 'w' || k === 'W') menuMove(-1, 'y');
  else if (k === 'ArrowDown' || k === 's' || k === 'S') menuMove(1, 'y');
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') menuMove(-1, 'x');
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') menuMove(1, 'x');
  else if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') menuConfirm();
}
function menuClick(p) {
  const m = HUB.menu, r = menuRect(), inside = q => p.x >= q.x && p.x < q.x + q.w && p.y >= q.y && p.y < q.y + q.h;
  if (!inside(r) && !(p.y >= 216 && p.y < 264)) return closeMenu();
  if (m.kind === 'hall') { for (let i = 0; i < 4; i++) if (inside(heroCard(i))) { if (m.sel === i) menuConfirm(); else { m.sel = i; SFX.select(); } return; } return; }
  if (m.kind === 'bestiary') { for (let i = 0; i < ENEMY_ORDER.length; i++) { const c = beastCell(i); if (inside({ x: c.x - 16, y: c.y - 16, w: 32, h: 32 })) { m.sel = i; SFX.select(); return; } } return; }
  const items = menuItems(m);
  if (items.length) { for (let i = 0; i < items.length; i++) if (inside(rowRect(i, items.length))) { if (m.sel === i) menuConfirm(); else { m.sel = i; SFX.select(); } return; } return; }
  menuConfirm();
}
function acornTag(x, y, n, color = '#fee761', align = 'left') {
  const str = String(n), tw = str.length * 8 + 12;
  const x0 = align === 'right' ? x - tw : x;
  sheets.acorn.draw('idle', HUB.t * 1000, x0 + 4, y + 4); text(str, x0 + 12, y, color);
}
function canAffordAt(t) {
  if (t.menu === 'shrine') return STAT_ORDER.some(k => statLv(k) < statCap(k) && META.acorns >= STATS[k].cost * (statLv(k) + 1));
  if (t.menu === 'shop') return SHOPS[t.shop].some(it => (META.boosts[it.key] || 0) < 3 && META.acorns >= it.cost);
  if (t.menu === 'unlocks') return UNLOCKS.some(u => !META.unlocks[u.key] && (u.req || 0) <= clearedRegions() && META.acorns >= u.cost);
  return false;
}
function drawMenu(m, dt) {
  dim();
  const r = menuRect(), t = m.t;
  drawPanel(r.x, r.y, r.w, r.h, false);
  text(t.title, r.x + 8, r.y + 7, '#fee761'); acornTag(r.x + r.w - 8, r.y + 7, META.acorns, '#fee761', 'right');
  let help = 'ARROWS  ENTER: BUY  ESC: LEAVE';
  if (m.kind === 'hall') { drawHall(m); help = 'LEFT / RIGHT  ENTER: CHOOSE  ESC: LEAVE'; }
  else if (m.kind === 'records') { drawRecords(); help = 'ENTER / ESC: LEAVE'; }
  else if (m.kind === 'bestiary') { drawBestiary(m); help = 'ARROWS: BEAST  ESC: LEAVE'; }
  else if (m.kind === 'setout') { drawList(m); help = 'ARROWS  ENTER: SET OUT  ESC: STAY'; }
  else if (m.kind === 'talk') { help = 'ENTER / ESC: LEAVE'; sheets[t.npc].draw('talk', t.at + HUB.t * 1000, W / 2, 110, { scale: 4 }); }
  else drawList(m);
  text(help, W / 2, r.y + r.h - 12, '#8b9bb4', 6, 'center');
  drawPanel9('ui_panel_gold', 'wood', 32, 216, 416, 48);
  if (t.npc) sheets[t.npc].draw('talk', t.at + HUB.t * 1000, 56, 240, { scale: 2 });
  else if (t.prop) sheets[t.prop.d.s].draw(t.prop.d.a, HUB.t * 1000, 56, 240, { scale: t.prop.d.s === 'town_gate' ? 0.7 : 2 });
  if (m.msg) { m.msg.t -= dt; if (m.msg.t <= 0) m.msg = null; }
  const line = m.msg ? m.msg.text : t.line, color = m.msg ? (m.msg.bad ? '#e43b44' : '#63c74d') : '#c0cbdc';
  text(t.who, 80, 223, '#fee761');
  wrap(line, 60).slice(0, 2).forEach((l, i) => text(l, 80, 236 + i * 10, color, 6));
}
function drawList(m) {
  const items = menuItems(m), n = items.length;
  for (let i = 0; i < n; i++) {
    const it = items[i], r = rowRect(i, n), sel = i === m.sel, afford = META.acorns >= it.cost;
    drawPanel(r.x, r.y, r.w, r.h, sel);
    it.icon(r.x + 13, r.y + 12);
    text(it.name.toUpperCase(), r.x + 26, r.y + 4, sel ? '#fee761' : it.open === false ? '#8b9bb4' : '#ffffff');
    text(it.desc.toUpperCase(), r.x + 26, r.y + 15, '#c0cbdc', 6);
    const rx = r.x + r.w - 6;
    if (m.kind === 'shrine') {
      for (let l = 0; l < it.max; l++) sheets.ui_pip.draw(l < it.lv ? (it.maxed ? 'max' : 'full') : 'empty', 0, rx - 40 - (it.max - l) * 9 + 4, r.y + 8, { alpha: l < it.cap || l < it.lv ? 1 : 0.35 });
      if (it.maxed) text('MAX', rx, r.y + 4, '#2ce8f5', 8, 'right');
      else if (it.capped) sheets.ui_lock.draw('locked', 0, rx - 8, r.y + 12);
      else acornTag(rx, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    } else if (m.kind === 'shop') {
      if (it.owned) text(`PACKED x${it.owned}`, rx - 44, r.y + 4, '#63c74d', 6, 'right');
      acornTag(rx, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    } else if (m.kind === 'setout') {
      if (it.open) { sheets.ui_glyph.draw('arrow_sel', 0, rx - 8, r.y + 12); text('OPEN', rx - 18, r.y + 4, '#63c74d', 6, 'right'); }
      else sheets.ui_lock.draw('locked', 0, rx - 8, r.y + 12);
    } else {
      sheets.ui_lock.draw(it.owned ? 'open' : 'locked', 0, rx - 8, r.y + 12);
      if (it.owned) sheets.ui_glyph.draw('check', 0, rx - 26, r.y + 8);
      else if (it.gated) text(`${it.req} REGIONS`, rx - 18, r.y + 4, '#8b9bb4', 6, 'right');
      else acornTag(rx - 18, r.y + 4, it.cost, afford ? '#fee761' : '#e43b44', 'right');
    }
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, r.x - 6, r.y + 12);
  }
}
function drawHall(m) {
  {   // the hero who arrives with a later region
    const c = heroCard(3), sel = m.sel === 3;
    drawPanel(c.x, c.y, c.w, c.h, sel);
    drawPanel9('ui_panel_gold', 'wood', c.cx - 22, c.y + 6, 44, 44);
    sheets.portrait.draw('locked', 0, c.cx, c.y + 28, { scale: 2, alpha: 0.5 });
    text(FUTURE_HERO.name, c.cx, c.y + 54, sel ? '#fee761' : '#8b9bb4', 8, 'center');
    wrap(FUTURE_HERO.blurb, 16).forEach((l, j) => text(l, c.cx, c.y + 72 + j * 9, '#5a6988', 6, 'center'));
    wrap(FUTURE_HERO.hint, 16).forEach((l, j) => text(l, c.cx, c.y + 100 + j * 9, '#5a6988', 5, 'center'));
    text('SOMEDAY', c.cx, c.y + 130, '#5a6988', 6, 'center');
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, c.x - 6, c.y + 60);
  }
  for (let i = 0; i < 3; i++) {
    const k = HERO_ORDER[i], hd = HEROES[k], c = heroCard(i), sel = i === m.sel, open = heroOpen(k), rank = masteryRank(k);
    drawPanel(c.x, c.y, c.w, c.h, sel);
    drawPanel9('ui_panel_gold', META.hero === k ? 'gold' : 'wood', c.cx - 22, c.y + 6, 44, 44);
    sheets.portrait.draw(open ? hd.portrait : 'locked', 0, c.cx, c.y + 28, { scale: 2 });
    if (!open) sheets.ui_lock.draw('locked', 0, c.cx, c.y + 32);
    text(open ? hd.name.toUpperCase() : '???', c.cx, c.y + 54, sel ? '#fee761' : '#ffffff', 8, 'center');
    if (open) {
      const hearts = hd.hp / 2;
      for (let h = 0; h < hearts; h++) sheets.ui_heart.draw('full', 0, c.cx - (hearts - 1) * 5 + h * 10, c.y + 66);
      text(`SPEED ${hd.speed}`, c.cx, c.y + 74, '#c0cbdc', 6, 'center');
      text(hd.trait, c.cx, c.y + 82, '#fee761', 5, 'center');
      const wn = WEAPONS[hd.weapon].name.toUpperCase(), wx = c.cx - wn.length * 3 - 8;
      drawIcon(hd.weapon, wx, c.y + 94, 0.75); text(wn, wx + 8, c.y + 91, '#c0cbdc', 6);
      text(hd.passiveName, c.cx, c.y + 102, '#2ce8f5', 6, 'center');
      wrap(hd.passiveDesc.toUpperCase(), 17).slice(0, 3).forEach((l, j) => text(l, c.cx, c.y + 110 + j * 6, '#8b9bb4', 5, 'center'));
      for (let s = 0; s < 4; s++) sheets.ui_glyph.draw(s < rank ? 'star' : 'star_empty', 0, c.cx - 13 + s * 9, c.y + 129);
      const nxt = rank < 4 ? (rank === 1 ? hd.perk : rank === 3 ? hd.perk2 : rank === 0 ? WEAPONS[hd.exclusive].name.toUpperCase() : MASTERY[rank]) : 'MASTERED';
      text(rank < 4 ? 'NEXT: ' + nxt : nxt, c.cx, c.y + 135, '#63c74d', 5, 'center');
      if (META.hero === k) { sheets.ui_glyph.draw('check', 0, c.cx - 20, c.y + 148); text('CHOSEN', c.cx - 13, c.y + 144, '#63c74d', 6); }
    } else { text('A LEGEND SO FAR', c.cx, c.y + 80, '#8b9bb4', 6, 'center'); wrap(hd.unlock.text, 16).forEach((l, j) => text(l, c.cx, c.y + 96 + j * 9, '#fee761', 6, 'center')); }
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, c.x - 6, c.y + 60);
  }
  text('STARS = REGIONS CLEARED WITH THAT HERO. EACH STAR TEACHES THEM SOMETHING NEW.', W / 2, 188, '#8b9bb4', 5, 'center');
}
function drawRecords() {
  const b = META.best;
  const rows = [['RUNS / DEATHS', `${META.runs} / ${META.deaths}`], ['LONGEST RUN', fmtTime(b.time)], ['MOST KILLS', String(b.kills)],
    ['TOTAL KILLS', String(META.kills)], ['ACORNS EARNED', String(META.earned)], ['ACORNS LOST TO RISK', String(META.lost)],
    ['CAMPS LIT', String(Object.keys(META.camps).length)]];
  rows.forEach((r, i) => { text(r[0], 130, 36 + i * 13, '#c0cbdc', 7); text(r[1], 330, 36 + i * 13, '#fee761', 7, 'right'); });
  REGION_ORDER.forEach((k, i) => {
    const st = META.regions[k], y = 132 + i * 13;
    text(REGION_DEFS[k].name, 130, y, '#ffffff', 6);
    text(st ? `CLEARED x${st.clears}  BEST ${fmtTime(st.best)}` : 'NOT YET CHARTED', 330, y, st ? '#63c74d' : '#8b9bb4', 6, 'right');
  });
  for (const k of ['woods', 'marsh']) {
    const i = REGION_ORDER.length + ['woods', 'marsh'].indexOf(k), y = 132 + i * 13;
    text(REGION_DEFS[k].name, 130, y, '#5a6988', 6); text('BEYOND THE GATE, NOT BUILT', 330, y, '#5a6988', 6, 'right');
  }
  sheets.npc_marta.draw('idle', HUB.t * 1000, 80, 100, { scale: 3 });
  sheets.chicken.draw('idle', HUB.t * 1000, 400, 150, { scale: 2 });
  text(META.runs ? (META.deaths > META.runs / 2 ? 'DYING IS HOW THE REALM LEARNS.' : 'TO THE NEXT ONE!') : 'NO STORIES YET. GO MAKE SOME!', 240, 190, '#8b9bb4', 6, 'center');
}
const BEAST_COLS = 7;
function beastCell(i) { return { x: 240 + (i % BEAST_COLS - 3) * 36, y: 58 + Math.floor(i / BEAST_COLS) * 34 }; }
function drawBestiary(m) {
  const met = ENEMY_ORDER.filter(k => beast(k).met).length;
  text(`${met} / ${ENEMY_ORDER.length} MET`, W / 2, 34, '#8b9bb4', 6, 'center');
  ENEMY_ORDER.forEach((k, i) => {
    const c = beastCell(i), b = beast(k), d = ETYPES[k], sel = i === m.sel, s = sheets[k];
    drawPanel(c.x - 16, c.y - 16, 32, 32, sel);
    if (b.met) { sheets.shadow.draw('idle', 0, c.x, c.y + 7, { scale: d.boss ? 1.3 : 1 }); s.draw('walk', HUB.t * 1000 + i * 90, c.x, c.y - (d.boss ? 2 : 0), { alpha: d.alpha, scale: d.boss ? 0.75 : 1 }); }
    else s.drawFrame(0, c.x, c.y, { white: true, alpha: 0.22, scale: d.boss ? 0.75 : 1 });
    if (sel) sheets.ui_cursor.draw('bounce', HUB.t * 1000, c.x - 22, c.y);
  });
  const k = ENEMY_ORDER[m.sel], d = ETYPES[k], b = beast(k), y0 = 128;
  if (!b.met) { text('? ? ?', W / 2, y0 + 8, '#8b9bb4', 8, 'center'); text('YOU HAVE NOT MET THIS ONE YET.', W / 2, y0 + 24, '#8b9bb4', 6, 'center'); return; }
  const name = d.title || k.toUpperCase();
  text(name, 60, y0, '#fee761', 8); if (d.boss) text('BOSS', 60 + name.length * 8 + 8, y0 + 1, '#e43b44', 6);
  text(`HP ${d.hp}  SPEED ${d.speed}  DAMAGE ${d.dmg}  XP ${d.xp}`, 60, y0 + 13, '#c0cbdc', 6);
  wrap(d.about.toUpperCase(), 60).slice(0, 2).forEach((l, j) => text(l, 60, y0 + 25 + j * 8, '#8b9bb4', 6));
  const tag = (label, list, x) => {
    text(label, x, y0 + 50, '#8b9bb4', 6);
    if (!list || !list.length) { text('NOTHING', x + 44, y0 + 50, '#8b9bb4', 6); return; }
    let cx = x + 44;
    for (const el of list) { const known = b.known[el]; text(known ? ELEMENTS[el].name : '???', cx, y0 + 50, known ? ELEMENTS[el].color : '#8b9bb4', 6); cx += (known ? ELEMENTS[el].name.length : 3) * 6 + 8; }
  };
  tag('WEAK', d.weak, 60); tag('SHRUGS', d.resist, 250);
  text(`SLAIN ${b.kills}`, 420, y0, b.kills ? '#63c74d' : '#8b9bb4', 6, 'right');
}

