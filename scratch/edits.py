src = open('demo/game.js', encoding='utf-8').read()
def rep(old, new, count=1):
    global src
    n = src.count(old)
    assert n == count, ('expected %d found %d: %s' % (count, n, old[:70]))
    src = src.replace(old, new)

# ---- update(): region tracking, the choice moment, burn ticks, bot goal, chests
rep("""  const p = G.player, M = G.map;
  if (G.clearAt && G.time >= G.clearAt) { questClear(); return; }
""", """  const p = G.player, M = G.map;
  const rk = regionKeyAt(p.x, p.y); if (rk && rk !== G.regionKey) enterRegion(rk, false);
  { const R = curReg(); G.night = R.night; G.questT = R.T; G.bossesUp = R.state !== 'sleep'; }
  G.questShow = Math.max(0, G.questShow - dt);
  if (G.choiceAt && G.time >= G.choiceAt) { G.choiceAt = 0; openChoice(false); return; }
""")
rep("""    e.at += dt * 1000; e.slow = Math.max(0, e.slow - dt);
""", """    e.at += dt * 1000; e.slow = Math.max(0, e.slow - dt);
    if (e.burn > 0) { e.burn -= dt; e.burnT -= dt; if (e.burnT <= 0) { e.burnT = 0.5; damageEnemy(e, e.burnDmg, 0, 0, 'fire', true); if (e.dead) continue; } }
""")
rep("""  const goal = G.time > b.goAt ? { x: M.mark.x * TS + 8, y: M.mark.y * TS + 8 } : null;
""", """  const RM = M.regions[G.regionKey], goal = G.time - curReg().enterT > b.goAt && curReg().state !== 'cleared' ? { x: RM.mark.x * TS + 8, y: RM.mark.y * TS + 8 } : null;
""")
rep("""      else if (pk.kind === 'chest') { addText('TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += 3; G.choices = rollChoices(); G.sel = 0; G.state = 'levelup'; SFX.levelup(); addFx('levelup', 'burst', pk.x, pk.y); }
""", """      else if (pk.kind === 'chest') { addText(pk.vault ? 'VAULT TREASURE!' : 'TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += pk.vault ? 10 : 3; openChest(pk.vault); addFx('levelup', 'burst', pk.x, pk.y); }
""")

# ---- hub: start point, shrine icon sheets, talker lines
rep("""  if (t.menu === 'portal') HUB.menu.sel = Math.max(0, REGION_ORDER.indexOf(META.stage));""",
    """  if (t.menu === 'portal') HUB.menu.sel = Math.max(0, REGION_ORDER.indexOf(META.start));""")
rep("""if (kind === 'portal') HUB.menu.sel = REGION_ORDER.indexOf(META.stage);""", """if (kind === 'portal') HUB.menu.sel = REGION_ORDER.indexOf(META.start);""")
rep("""icon: (x, y) => sheets.ui_stat.draw(k, 0, x, y, { scale: 2 }) });""", """icon: (x, y) => sheets[d.sheet || 'ui_stat'].draw(k, 0, x, y, { scale: 2 }) });""")
rep("""  HUB.talkers.push({ portal: true, who: 'PORTAL', x: 240, y: 224, menu: 'portal', title: 'THE PORTAL', line: 'Choose a land. Reach its waystone before nightfall, slay what waits, and come home.' });""",
    """  HUB.talkers.push({ portal: true, who: 'PORTAL', x: 240, y: 224, menu: 'portal', title: 'THE PORTAL', line: 'Set out into the realm. Clear a region, then come home rich or press on and risk it all.' });""")
rep("""line: 'Offer acorns and grow stronger. The meadow deepens each blessing only for those who have cleared its lands.' },""",
    """line: 'Offer acorns and grow stronger. The meadow deepens each blessing only for those who have charted its regions.' },""")
rep("""  text(`RUNS ${META.runs}  LANDS ${clearedRegions()}/4`, 76, 18, '#c0cbdc', 6);""",
    """  text(`RUNS ${META.runs}  REGIONS ${clearedRegions()}/${REGION_ORDER.length}`, 76, 18, '#c0cbdc', 6);""")
rep("""    if (it.capped) return say(it.cap === 0 ? `CLEAR ${it.req} LAND${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CLEAR ANOTHER LAND TO DEEPEN ${it.name.toUpperCase()}.`, true);""",
    """    if (it.capped) return say(it.cap === 0 ? `CHART ${it.req} REGION${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CHART ANOTHER REGION TO DEEPEN ${it.name.toUpperCase()}.`, true);""")
rep("""    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} LANDS ARE CLEARED.`, true);""",
    """    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} REGIONS ARE CHARTED.`, true);""")
rep("""      else if (it.gated) text(`${it.req} LANDS`, rx - 18, r.y + 4, '#8b9bb4', 6, 'right');""",
    """      else if (it.gated) text(`${it.req} REGIONS`, rx - 18, r.y + 4, '#8b9bb4', 6, 'right');""")
# portal confirm: start points are charted regions
rep("""    const k = REGION_ORDER[m.sel];
    if (!regionOpen(k)) return say(`CLEAR ${REGIONS[REGIONS[k].req].name} FIRST.`, true);
    HUB.menu = null; startRun(k);""",
    """    const k = REGION_ORDER[m.sel];
    if (!regionOpen(k)) return say(`REACH ${REGIONS[k].name} THROUGH THE REALM AND BRING ITS CLEAR HOME FIRST.`, true);
    HUB.menu = null; startRun(k);""")
# hall: four cards, the fourth a placeholder
rep("""    const k = HERO_ORDER[m.sel];
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);""",
    """    const k = HERO_ORDER[m.sel];
    if (!k) return say(`${FUTURE_HERO.blurb}. ${FUTURE_HERO.hint}.`, true);
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);""")
rep("""  if (m.kind === 'hall') { if (axis === 'x') { m.sel = (m.sel + d + 3) % 3; SFX.select(); } return; }""",
    """  if (m.kind === 'hall') { if (axis === 'x') { m.sel = (m.sel + d + 4) % 4; SFX.select(); } return; }""")
rep("""  if (m.kind === 'hall') { for (let i = 0; i < 3; i++) if (inside(heroCard(i)))""",
    """  if (m.kind === 'hall') { for (let i = 0; i < 4; i++) if (inside(heroCard(i)))""")
rep("""function heroCard(i) { const cx = 240 + (i - 1) * 120; return { x: cx - 50, y: 34, w: 100, h: 150, cx }; }""",
    """function heroCard(i) { const cx = 240 + (i - 1.5) * 104; return { x: cx - 50, y: 34, w: 100, h: 150, cx }; }""")
rep("""function drawHall(m) {
  for (let i = 0; i < 3; i++) {
    const k = HERO_ORDER[i], hd = HEROES[k], c = heroCard(i), sel = i === m.sel, open = heroOpen(k), rank = masteryRank(k);
    drawPanel(c.x, c.y, c.w, c.h, sel);""",
    """function drawHall(m) {
  {   // placeholder card for the hero who arrives with the fifth region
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
    drawPanel(c.x, c.y, c.w, c.h, sel);""")
rep("""  const sk = HERO_ORDER[m.sel];
  if (heroOpen(sk)) { sheets.shadow.draw('idle', 0, 51, 132, { scale: 2 }); sheets[HEROES[sk].sheet].draw('walk', HUB.t * 1000, 51, 116, { scale: 2 }); }
  else sheets.ui_lock.draw('locked', 0, 51, 116, { scale: 2 });
  text('STARS = LANDS CLEARED WITH THAT HERO. EACH STAR TEACHES THEM SOMETHING NEW.', W / 2, 188, '#8b9bb4', 5, 'center');""",
    """  text('STARS = REGIONS CLEARED WITH THAT HERO. EACH STAR TEACHES THEM SOMETHING NEW.', W / 2, 188, '#8b9bb4', 5, 'center');""")
# records: what risk has cost, deepest tier
rep("""  const rows = [['RUNS / DEATHS', `${META.runs} / ${META.deaths}`], ['LONGEST RUN', fmtTime(b.time)], ['MOST KILLS', String(b.kills)], ['TOTAL KILLS', String(META.kills)], ['ACORNS EARNED', String(META.earned)]];
  rows.forEach((r, i) => { text(r[0], 130, 40 + i * 16, '#c0cbdc'); text(r[1], 330, 40 + i * 16, '#fee761', 8, 'right'); });
  REGION_ORDER.forEach((k, i) => {
    const st = META.regions[k], y = 128 + i * 14;""",
    """  const rows = [['RUNS / DEATHS', `${META.runs} / ${META.deaths}`], ['LONGEST RUN', fmtTime(b.time)], ['MOST KILLS', String(b.kills)], ['TOTAL KILLS', String(META.kills)], ['ACORNS EARNED', String(META.earned)], ['ACORNS LOST TO RISK', String(META.lost)], ['DEEPEST REGION TIER', String(META.deepest)]];
  rows.forEach((r, i) => { text(r[0], 130, 36 + i * 13, '#c0cbdc', 7); text(r[1], 330, 36 + i * 13, '#fee761', 7, 'right'); });
  REGION_ORDER.forEach((k, i) => {
    const st = META.regions[k], y = 132 + i * 13;""")
rep("""    text(st ? `CLEARED x${st.clears}  BEST ${fmtTime(st.best)}` : regionOpen(k) ? 'NOT YET CLEARED' : 'UNKNOWN LAND', 330, y, st ? '#63c74d' : '#8b9bb4', 6, 'right');""",
    """    text(st ? `CLEARED x${st.clears}  BEST ${fmtTime(st.best)}` : regionSeen(k) ? 'NOT YET CHARTED' : 'UNKNOWN REGION', 330, y, st ? '#63c74d' : '#8b9bb4', 6, 'right');""")

# ---- portal menu: the realm at a glance + start point
a = src.index('function drawPortalMenu(m) {')
b = src.index('// ------------------------------------------------------------ main loop')
portal = open('scratch/sec_portal.js', encoding='utf-8').read()
src = src[:a] + portal + src[b:]

# ---- debug hooks
rep("""if (DBG) window.__MS = { tick, render: dbgRender, menu: dbgMenu, get G() { return G; }, META, REGIONS, HEROES, WEAPONS, ETYPES, start: k => { hubInit(); startRun(k || 'meadow'); }, hub: () => backToHub(false), save: saveMeta, reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); } };""",
    """if (DBG) window.__MS = { tick, render: dbgRender, menu: dbgMenu, get G() { return G; }, META, REGIONS, HEROES, WEAPONS, ETYPES, EVOS, start: k => { hubInit(); startRun(k || 'meadow'); }, hub: () => backToHub(false), save: saveMeta, reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); },
  choose: c => { if (G && G.state === 'choice') { if (c === 'home') goHome(); else pressOn(); } }, warp: k => { const R = G.map.regions[k]; G.player.x = R.start.x * TS + 8; G.player.y = R.start.y * TS + 8; }, toStone: k => { const R = G.map.regions[k || G.regionKey]; G.player.x = R.mark.x * TS + 8; G.player.y = (R.mark.y + 2) * TS + 8; } };""")
rep("""    if (G.state === 'over' || G.state === 'clear') break;
    update(dt);""", """    if (G.state === 'over' || G.state === 'clear' || G.state === 'choice') break;
    update(dt);""")
rep("""bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned } : null;""",
    """bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned, region: G.regionKey, cleared: G.cleared, risk: G.risk, rerolls: G.rerolls, res: Object.keys(G.res), gates: G.map.gates.filter(g => g.open).map(g => g.a + '-' + g.b) } : null;""")
open('demo/game.js', 'w', encoding='utf-8').write(src)
print('edits applied')
