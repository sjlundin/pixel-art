p = 'demo/game.js'
s = open(p, encoding='utf-8').read()


def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (s.count(a), a[:90])
    s = s.replace(a, b)


# ---- meta: camps, and the stale multi-region helpers
rep("  if (!HEROES[d.hero]) d.hero = 'pip'; if (!REGIONS[d.start] || REGIONS[d.start].future) d.start = 'meadow';",
    "  if (!HEROES[d.hero]) d.hero = 'pip';\n  if (!REGION_DEFS[d.start] || REGION_DEFS[d.start].future) d.start = 'meadow';")
rep("best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, regions: {}, heroClears: {}, bestiary: {} };",
    "best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, regions: {}, heroClears: {}, bestiary: {}, camps: {} };")
rep("const beastLands = t => REGION_ORDER.filter(k => REGIONS[k].bosses.includes(t) || [0, 1, 2, 3, 4, 5, 6, 9].some(m => REGIONS[k].pool(m).includes(t)));",
    "const beastLands = t => REGION_ORDER.filter(k => REGION_DEFS[k].bosses.includes(t) || [0, 1, 2, 3, 4, 5, 6, 9].some(m => REGION_DEFS[k].pool(m).includes(t)));")
rep("const regionSeen = k => regionOpen(k) || GATES.some(g => (g.a === k && regionOpen(g.b)) || (g.b === k && regionOpen(g.a)));",
    "const regionSeen = k => regionOpen(k) || !!REGION_DEFS[k];")

# ---- the town gate offers the choice of where to set out from
rep("  town_gate: { s: 'town_gate', a: 'open', anchor: 'base', shadow: 0 },",
    "  town_gate: { s: 'town_gate', a: 'open', anchor: 'base', shadow: 0, menu: 'setout', who: 'THE TOWN GATE',\n    title: 'SET OUT', line: 'South lies Willow Meadows. Once you have lit a camp or cleared the stones you may start from there instead.' },")

# ---- update(): the Ward, beginning the run, keeper proximity, menus pause everything
rep("""  const p = G.player, M = G.map;
  const rk = regionKeyAt(p.x, p.y); if (rk && rk !== G.regionKey) enterRegion(rk, false);
  { const R = curReg(); G.night = R.night; G.questT = R.T; G.bossesUp = R.state !== 'sleep'; }
  G.questShow = Math.max(0, G.questShow - dt);""",
    """  const p = G.player, M = G.map;
  { const R = curReg(); G.night = R.night; G.questT = R.T; G.bossesUp = R.state !== 'sleep'; }
  G.questShow = Math.max(0, G.questShow - dt);
  // stepping out of the Ward is what begins a run
  if (!G.begun && !inWard(p.x, p.y)) beginRun();
  // the nearest keeper you could talk to, but only while the Ward is quiet
  HUB.near = null;
  if (inWard(p.x, p.y) && !G.enemies.length) {
    let bd = 22;
    for (const k of M.keepers) { const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; HUB.near = k; } }
  }""")
rep("""function update(dt) {
  G.frame++;""", """function update(dt) {
  G.frame++;
  if (HUB.menu) { HUB.t += dt; return; }
  HUB.t += dt;""")
rep("""  const RM = M.regions[G.regionKey], goal = G.time - curReg().enterT > b.goAt && curReg().state !== 'cleared' ? { x: RM.mark.x * TS + 8, y: RM.mark.y * TS + 8 } : null;""",
    """  const st = M.stone, goal = (G.time > b.goAt && curReg().state !== 'cleared' && st) ? { x: st.x, y: st.y } : null;""")
# the chest and the vault are props now, not pickups
rep("""      else if (pk.kind === 'chest') { addText(pk.vault ? 'VAULT TREASURE!' : 'TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += pk.vault ? 10 : 3; openChest(pk.vault); addFx('levelup', 'burst', pk.x, pk.y); }""",
    """      else if (pk.kind === 'chest') { addText('TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += 3; openChest(false); addFx('levelup', 'burst', pk.x, pk.y); }""")
# chests and the vault are opened by walking into them
rep("""  G.pickups = G.pickups.filter(pk => !pk.got);""",
    """  G.pickups = G.pickups.filter(pk => !pk.got);
  // the chest in the orchard and the vault behind the rune gate: walk into them
  for (const q of G.map.props) {
    if (q.taken || (q.name !== 'chest' && q.name !== 'vault')) continue;
    if (Math.abs(p.x - q.x) > 12 || Math.abs(p.y - q.y) > 12) continue;
    q.taken = true; q.d = Object.assign({}, q.d, { a: 'open' });
    const vault = q.name === 'vault';
    G.acorns += vault ? 10 : 3;
    addText(vault ? 'VAULT TREASURE!' : 'TREASURE!', p.x, p.y - 14, '#fee761');
    addFx('levelup', 'burst', q.x, q.y); openChest(vault);
    return;
  }""")

# ---- the boss dying clears the region: it lives in killEnemy, which used e.region
rep("""    if (R.bossesLeft <= 0) {   // region cleared: dawn breaks there, and the way home opens in a moment
      R.state = 'cleared'; R.night = false; R.clearT = G.time; G.cleared.push(e.region);""",
    """    if (R.bossesLeft <= 0) {   // region cleared: dawn breaks there, and the way home opens in a moment
      R.state = 'cleared'; R.night = false; R.clearT = G.time; if (!G.cleared.includes(e.region)) G.cleared.push(e.region);""")

# ---- main loop and debug hooks
rep("""  else if (screen === 'hub') renderHub(dt);
  else { if (G.fast) { for (let i = 0; i < 4 && G && screen === 'run'; i++) update(dt); } else update(dt); if (G && screen === 'run') render(); else if (screen === 'hub') renderHub(dt); }""",
    """  else { if (G.fast) { for (let i = 0; i < 4 && G && screen === 'run'; i++) update(dt); } else update(dt); if (G && screen === 'run') render(); }""")
rep("function dbgRender() { if (screen === 'hub') renderHub(0.016); else if (screen === 'run' && G) render(); else renderTitle(0.016); present(); }",
    "function dbgRender() { if (screen === 'run' && G) render(); else renderTitle(0.016); present(); }")
rep("""function dbgMenu(kind) { hubInit(); screen = 'hub'; G = null; const t = HUB.talkers.find(t => t.menu === kind); HUB.menu = { kind, t, sel: 0, msg: null }; if (kind === 'portal') HUB.menu.sel = REGION_ORDER.indexOf(META.start); dbgRender(); }
if (DBG) window.__MS = { tick, render: dbgRender, menu: dbgMenu, get G() { return G; }, META, REGIONS, HEROES, WEAPONS, ETYPES, EVOS, start: k => { hubInit(); startRun(k || 'meadow'); }, hub: () => backToHub(false), save: saveMeta, reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); },
  choose: c => { if (G && G.state === 'choice') { if (c === 'home') goHome(); else pressOn(); } }, warp: k => { const R = G.map.regions[k]; G.player.x = R.start.x * TS + 8; G.player.y = R.start.y * TS + 8; }, toStone: k => { const R = G.map.regions[k || G.regionKey]; G.player.x = R.mark.x * TS + 8; G.player.y = (R.mark.y + 2) * TS + 8; } };""",
    """function dbgMenu(kind) {
  if (!G) returnToWard();
  const t = G.map.keepers.find(t => t.menu === kind);
  if (t) openKeeper(t); else HUB.menu = { kind, t: { who: kind.toUpperCase(), title: kind.toUpperCase(), line: '', menu: kind }, sel: 0, msg: null };
  dbgRender();
}
if (DBG) window.__MS = {
  tick, render: dbgRender, menu: dbgMenu, get G() { return G; }, META, REGION_DEFS, HEROES, WEAPONS, ETYPES, EVOS, PROPS,
  start: k => startRun(k || 'ward'), ward: () => returnToWard(), save: saveMeta,
  reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); },
  choose: c => { if (G && G.state === 'choice') { if (c === 'home') goHome(); else pressOn(); } },
  warp: (x, y) => { G.player.x = x * TS + 8; G.player.y = y * TS + 8; if (!G.begun && !inWard(G.player.x, G.player.y)) beginRun(); },
  toStone: () => { const st = G.map.stone; G.player.x = st.x; G.player.y = st.y + TS * 3; if (!G.begun) beginRun(); },
  obj: k => G.map.objects[k],
};""")
# tick() should stop at a menu too
rep("    if (G.state === 'over' || G.state === 'clear' || G.state === 'choice') break;",
    "    if (G.state === 'over' || G.state === 'clear' || G.state === 'choice' || HUB.menu) break;")
rep("""bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned, region: G.regionKey, cleared: G.cleared, risk: G.risk, rerolls: G.rerolls, res: Object.keys(G.res), gates: G.map.gates.filter(g => g.open).map(g => g.a + '-' + g.b) } : null;""",
    """bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned,
    begun: G.begun, ward: inWard(G.player.x, G.player.y), cleared: G.cleared, risk: G.risk, rerolls: G.rerolls,
    res: Object.keys(G.res), beacons: curReg().beacons, gates: G.map.gates.filter(g => g.open).length, near: HUB.near && HUB.near.who } : null;""")
open(p, 'w', encoding='utf-8').write(s)
print('patched')
