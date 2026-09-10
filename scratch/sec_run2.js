// ------------------------------------------------------------ run state
// One sortie out of the Outer Ward. The Ward is inside the world and safe: nothing spawns there,
// the keepers' menus are open, and the quest clock does not run. Walking out of the town gate
// begins the run (that is when one-run boosts are spent). Killing the boss at Kingshill offers the
// choice: go home and bank everything, or press on with the whole run at stake.
let screen = 'title';   // title | run
let G = null;
function newGame(spawnKey) {
  const hd = HEROES[META.hero] || HEROES.pip, hk = HEROES[META.hero] ? META.hero : 'pip', rank = masteryRank(hk);
  const hp = hd.hp + statLv('armor') * 2 + (hk === 'pip' && rank >= 2 ? 2 : 0);
  G = {
    regionKey: 'meadow', map: null, state: 'play', time: 0, frame: 0, kills: 0, coins: 0, acorns: 0,
    level: 1, xp: 0, xpNext: 8, hero: hd, heroKey: hk, rank, spawnKey: spawnKey || 'ward',
    reg: {}, cleared: [], risk: false, begun: false, night: false, questT: 0, bossesUp: false,
    choice: null, choiceAt: 0, questShow: 0, nearHome: false, nearGate: null, sealedNear: null,
    ended: false, lost: null, rerolls: statLv('reroll'), res: {}, holyKills: 0, vaultRoll: false,
    player: { x: 0, y: 0, hp, maxHp: hp, speed: (hd.speed + (hk === 'fern' && rank >= 2 ? 10 : 0)) * (1 + statLv('haste') * 0.05),
      flip: false, anim: 'idle', at: 0, inv: 0, face: { x: 1, y: 0 },
      magnet: 30 + hd.magnet + statLv('magnet') * 8, xpMul: 1 + statLv('xp') * 0.07, guard: 0, haste: 0 },
    mods: { dmg: (1 + statLv('might') * 0.08) * (hk === 'violet' && rank >= 2 ? 1.35 : hd.dmgMul), cd: (1 - statLv('cooldown') * 0.05) * (hd.cd || 1),
      area: (1 + statLv('area') * 0.07) * (hd.area || 1), amount: statLv('amount') + (hd.amount || 0), kb: hd.kb || 1,
      luck: statLv('luck') * 0.005, greed: 1 + statLv('greed') * 0.15, revives: statLv('revive'),
      guardCd: hk === 'pip' ? (rank >= 4 ? 14 : 20) : 0, quickstep: hk === 'fern' ? (rank >= 4 ? 4 : 2) : 0, hex: hk === 'violet' ? (rank >= 4 ? 0.18 : 0.10) : 0 },
    pendingLevels: 0, boosts: [], earned: 0, bonus: 0, notes: [],
    enemies: [], projectiles: [], pickups: [], fx: [], texts: [], weapons: {}, passives: {},
    cds: {}, spawnT: 1.5, choices: null, sel: 0, banner: null, shake: 0, orbitA: 0, nextId: 1,
    starPos: null, bookPos: null, freeze: 0, bolts: [],
  };
  G.map = buildWorld('meadow');
  for (const k of REGION_ORDER) G.reg[k] = { state: 'sleep', T: REGION_DEFS[k].limit, night: false, entered: true, enterT: 0, bossesLeft: 0, beacons: 0, clearT: 0 };
  const sp = spawnPoint(G.spawnKey);
  G.player.x = sp.x; G.player.y = sp.y;
  G.weapons[hd.weapon] = rank >= 3 ? 2 : 1;
  for (const p of G.map.props) if (p.name === 'chest' || p.name === 'vault') p.taken = false;
  recomputeRes();
}
// where a sortie can start. The Ward is always open; a camp opens the moment it is lit, and stays
// open even if that run is lost; a waystone opens once its region has been cleared and carried home.
function spawnPoints() {
  const M = G ? G.map : null, out = [{ key: 'ward', name: 'THE OUTER WARD', desc: 'Safe ground. Full quest clock.', open: true }];
  out.push({ key: 'camp', name: 'THE FORD CAMP', desc: 'East, by the river. Straight into the field.', open: !!META.camps.ford });
  out.push({ key: 'stone', name: 'KINGSHILL WAYSTONE', desc: 'The stones themselves. The boss wakes at once.', open: regionClears('meadow') > 0 });
  return out;
}
function spawnPoint(key) {
  const M = G.map, o = M.objects;
  if (key === 'camp' && M.camp) return { x: M.camp.x, y: M.camp.y + TS };
  if (key === 'stone' && M.stone) return { x: M.stone.x, y: M.stone.y + TS * 3 };
  const s = o.start || { x: 88, y: 45 };
  return { x: s.x * TS + 8, y: s.y * TS + 8 };
}
// Called the first time the hero steps out of the Ward: this is when the run is really on.
function beginRun() {
  if (G.begun) return;
  G.begun = true;
  const used = [], boost = k => { if ((META.boosts[k] || 0) > 0) { META.boosts[k]--; used.push(k); return true; } return false; };
  const tonic = boost('tonic'), brew = boost('brew'), salve = boost('salve');
  const whet = boost('whetstone'), spare = boost('spare_blade'), charm = boost('star_charm'), glass = boost('hourglass');
  const p = G.player;
  if (tonic) { p.maxHp += 2; p.hp += 2; }
  if (brew) p.xpMul += 0.3;
  if (salve) p.magnet += 50;
  if (glass) G.reg[G.regionKey].T += 60;
  if (whet) G.weapons[G.hero.weapon] = Math.max(2, G.weapons[G.hero.weapon] || 1);
  if (spare) { const pool = Object.keys(WEAPONS).filter(k => k !== G.hero.weapon && k !== 'star' && k !== 'holy_book' && weaponOpen(k, G.heroKey)); if (pool.length) G.weapons[pick(pool)] = 1; }
  if (charm) G.weapons.star = (G.weapons.star || 0) + 1;
  G.boosts = used;
  G.pendingLevels = statLv('growth');
  G.questShow = 6;
  META.runs++;
  banner(REGION_DEFS[G.regionKey].quest.toUpperCase(), '#fee761');
  if (used.length) saveMeta();
  recomputeRes();
}
const curReg = () => G.reg[G.regionKey];
const clearedThisRun = k => G.reg[k].state === 'cleared';
function runStake() {
  let bonus = 0;
  for (const k of G.cleared) bonus += REGION_DEFS[k].bonus[regionClears(k) ? 1 : 0];
  const base = G.acorns + G.coins + Math.floor(G.time / 60) + Math.floor(G.kills / 40) + bonus;
  return { bonus, total: Math.max(1, Math.round(base * G.mods.greed)), regions: G.cleared.slice() };
}
// `home` = the hero walked back in through the gate or stepped into a cleared waystone.
function endRun(home) {
  if (G.ended) return; G.ended = true;
  if (!G.begun) return;                    // never left the Ward: nothing happened
  const before = HERO_ORDER.filter(heroOpen), stake = runStake(), clearedBefore = clearedRegions();
  META.kills += G.kills;
  const b = META.best; b.time = Math.max(b.time, Math.floor(G.time)); b.kills = Math.max(b.kills, G.kills); b.level = Math.max(b.level, G.level);
  META.feats.survive = Math.max(META.feats.survive, Math.floor(G.time));
  if (!home) META.deaths++;
  if (!home && G.risk) { G.earned = 0; G.lost = stake; META.lost += stake.total; saveMeta(); return; }
  G.bonus = stake.bonus; G.earned = stake.total;
  META.acorns += G.earned; META.earned += G.earned;
  for (const k of G.cleared) {
    const st = META.regions[k] || (META.regions[k] = { clears: 0, best: 0 }), t = Math.floor(G.reg[k].clearT);
    st.clears++; st.best = st.best ? Math.min(st.best, t) : t;
    const hc = META.heroClears[G.heroKey] || (META.heroClears[G.heroKey] = {}), rankBefore = Object.keys(hc).length;
    hc[k] = true;
    const rank = Object.keys(hc).length;
    if (rank > rankBefore) G.notes.push(`${G.hero.name.toUpperCase()} MASTERY ${rank}: ${rank === 2 ? G.hero.perk : rank === 4 ? G.hero.perk2 : MASTERY[rank - 1]}`);
    if (st.clears === 1) G.notes.push(`${REGION_DEFS[k].name} CHARTED. THE WAYSTONE IS NOW A SPAWN POINT`);
  }
  if (clearedRegions() > clearedBefore) G.notes.push(`SHRINE BLESSINGS MAY NOW REACH LV ${Math.min(5, 1 + clearedRegions())}`);
  for (const h of HERO_ORDER) if (heroOpen(h) && !before.includes(h)) G.notes.push(`${HEROES[h].name.toUpperCase()} JOINS THE HALL OF HEROES!`);
  saveMeta();
}
function gameOver() { G.state = 'over'; endRun(false); }
function goHome() { G.state = 'clear'; G.clearT = 0; G.choice = null; endRun(true); SFX.clear(); }
function pressOn() {
  G.risk = true; G.choice = null; G.state = 'play';
  for (const g of G.map.gates) if (!g.open) openGate(g);
  banner('THE GATES OPEN. NO WAY HOME BUT A WAYSTONE.', '#e43b44'); SFX.night(); G.shake = 0.3;
}
function openChoice(atStone) { G.state = 'choice'; G.choice = { sel: 0, confirm: false, atStone: !!atStone }; SFX.select(); }
function startRun(spawnKey) { newGame(spawnKey); screen = 'run'; if (spawnKey && spawnKey !== 'ward') beginRun(); SFX.levelup(); }
// back to the Outer Ward: a fresh sortie, standing in town, menus open
function returnToWard() {
  touch = null; HUB.menu = null; HUB.near = null;
  newGame('ward'); screen = 'run';
}

// ------------------------------------------------------------ input
const keys = {};
let touch = null;
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); const p = canvasPos(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (HUB.menu) { menuClick(p); return; }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } else if (inRect(p, rerollRect())) reroll(); return; }
  if (G.state === 'choice') { const i = choiceBtnAt(p); if (i >= 0) { G.choice.sel = i; onPress('Enter'); } return; }
  if (G.state === 'play' && p.x > W - 30 && p.y < 30) { onPress('m'); return; }
  if (G.state === 'play' && (G.nearHome || HUB.near) && p.y > H - 40) { onPress('Enter'); return; }
  if (G.state !== 'play') { onPress('Enter'); return; }
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
const endTouch = e => { if (!touch || e.pointerId !== touch.id) return; touch = null; };
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

function onPress(k) {
  if (screen === 'title') { if (k === 'Enter' || k === ' ') { SFX.select(); returnToWard(); } return; }
  if (HUB.menu) { hubPress(k); return; }
  if (G.state === 'over' || G.state === 'clear') { if ((k === 'Enter' || k === ' ') && (G.state === 'clear' ? G.clearT > 1 : true)) { SFX.select(); returnToWard(); } return; }
  if (G.state === 'levelup') {
    if (k === '1' || k === '2' || k === '3') { G.sel = +k - 1; applyChoice(); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'ArrowUp' || k === 'w') { G.sel = (G.sel + 2) % 3; SFX.select(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'ArrowDown' || k === 's') { G.sel = (G.sel + 1) % 3; SFX.select(); }
    else if (k === 'r' || k === 'R') reroll();
    else if (k === 'Enter' || k === ' ') applyChoice();
    return;
  }
  if (G.state === 'choice') {
    const c = G.choice;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'ArrowRight' || k === 'd' || k === 'D') { c.sel = 1 - c.sel; SFX.select(); }
    else if (k === 'Enter' || k === ' ') {
      if (!c.confirm) { if (c.sel === 0) goHome(); else { c.confirm = true; c.sel = 0; SFX.hit(); } }
      else { if (c.sel === 0) goHome(); else pressOn(); }
    } else if (k === 'Escape' || k === 'Backspace') {
      if (c.confirm) { c.confirm = false; c.sel = 1; SFX.select(); }
      else if (c.atStone) { G.state = 'play'; G.choice = null; SFX.select(); }
    }
    return;
  }
  const lk = k.toLowerCase();
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play') { G.state = 'map'; SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if ((lk === 'e' || k === 'Enter' || k === ' ') && G.state === 'play') {
    if (HUB.near) { openKeeper(HUB.near); return; }
    if (G.nearHome) { openChoice(true); return; }
  }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') { endRun(false); SFX.select(); returnToWard(); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) { for (let i = 0; i < 3; i++) if (inRect(p, choiceRect(i))) return i; return -1; }
function choiceRect(i) { return { x: W / 2 - 150, y: 58 + i * 52, w: 300, h: 46 }; }
function rerollRect() { return { x: W / 2 - 60, y: H - 44, w: 120, h: 18 }; }
function choiceBtnRect(i) { return { x: W / 2 - 200 + i * 210, y: 168, w: 190, h: 40 }; }
function choiceBtnAt(p) { for (let i = 0; i < 2; i++) if (inRect(p, choiceBtnRect(i))) return i; return -1; }

// ------------------------------------------------------------ level-up choices
function evoReady(k) { return G.weapons[k] === 5 && EVOS[k] && (G.passives[EVOS[k].with] || 0) > 0; }
function rollChoices(vault) {
  const opts = [], owned = Object.keys(G.weapons), ownedP = Object.keys(G.passives), out = [];
  for (const k in G.weapons) if (evoReady(k) && !out.length) out.push({ type: 'evo', key: k, lv: 5 });
  for (const k in WEAPONS) {
    const lv = G.weapons[k] || 0;
    if (lv >= 5) continue;
    if (lv === 0 && (owned.length >= maxWeapons() || !weaponOpen(k, G.heroKey))) continue;
    opts.push({ type: 'weapon', key: k, lv, w: vault && lv === 0 ? 3 : 1 });
  }
  for (const k in PASSIVES) {
    const d = PASSIVES[k], lv = G.passives[k] || 0;
    if (k === 'potion') { if (G.player.hp >= G.player.maxHp) continue; }
    else { if (lv >= (d.max || MAX_PASSIVE_LV)) continue; if (lv === 0 && ownedP.length >= MAX_PASSIVES) continue; }
    opts.push({ type: 'passive', key: k, lv, w: 1 });
  }
  while (out.length < 3 && opts.length) {
    let tot = 0; for (const o of opts) tot += o.w;
    let r = Math.random() * tot, i = 0; while (i < opts.length - 1 && (r -= opts[i].w) > 0) i++;
    out.push(opts.splice(i, 1)[0]);
  }
  while (out.length < 3) out.push({ type: 'passive', key: 'potion', lv: 0 });
  return out;
}
function applyChoice() {
  const c = G.choices[G.sel]; if (!c) return;
  const p = G.player;
  if (c.type === 'evo') { G.weapons[c.key] = 6; banner(`${EVOS[c.key].name.toUpperCase()}!`, '#f77622'); G.shake = 0.3; SFX.clear(); }
  else if (c.type === 'weapon') G.weapons[c.key] = (G.weapons[c.key] || 0) + 1;
  else {
    G.passives[c.key] = (G.passives[c.key] || 0) + 1;
    if (c.key === 'heart') { p.maxHp += 2; p.hp = Math.min(p.maxHp, p.hp + 1); }
    if (c.key === 'potion') p.hp = p.maxHp;
    if (c.key === 'magnet') p.magnet += 22;
    if (c.key === 'coin') p.xpMul += 0.2;
    if (c.key === 'might') G.mods.dmg *= 1.12;
    if (c.key === 'area') G.mods.area *= 1.12;
    if (c.key === 'cooldown') G.mods.cd *= 0.92;
    if (c.key === 'amount') G.mods.amount += 1;
    if (c.key === 'haste') p.speed *= 1.08;
    if (c.key === 'luck') G.mods.luck += 0.01;
  }
  recomputeRes();
  G.choices = null; G.vaultRoll = false; G.state = 'play'; SFX.select();
  addFx('levelup', 'burst', p.x, p.y, { follow: true });
}
function reroll() { if (G.state !== 'levelup' || G.rerolls <= 0) return; G.rerolls--; G.choices = rollChoices(G.vaultRoll); G.sel = 0; SFX.select(); }
function recomputeRes() {
  const n = {}; for (const k in G.weapons) { const e = WEAPONS[k].elem || 'steel'; n[e] = (n[e] || 0) + 1; }
  const was = G.res; G.res = {};
  for (const e in n) if (n[e] >= 2) { G.res[e] = true; if (!was[e]) banner(`${RESONANCE[e].name} RESONANCE: ${RESONANCE[e].desc.toUpperCase()}`, ELEMENTS[e].color); }
}
function levelUp() { G.level++; G.xpNext = Math.floor(8 + G.level * 5 + G.level * G.level * 0.9); G.choices = rollChoices(false); G.sel = 0; G.vaultRoll = false; G.state = 'levelup'; SFX.levelup(); }
function openChest(vault) { G.vaultRoll = !!vault; G.choices = rollChoices(!!vault); G.sel = 0; G.state = 'levelup'; SFX.levelup(); }

// ------------------------------------------------------------ spawning
function spawnEnemy(type, x, y) {
  const d = ETYPES[type], mins = G.time / 60, S = REGION_DEFS[G.regionKey], night = curReg().night;
  const e = { id: G.nextId++, type, x, y, hp: Math.ceil(d.hp * (1 + Math.min(mins, 14) * 0.4) * S.hpMul * (night ? 1.5 : 1)), maxHp: 0,
    speed: d.speed * (1 + Math.min(0.5, mins * 0.06)) * (night ? 1.2 : 1), dmg: d.dmg + (mins > 5 ? 1 : 0) + (night ? 1 : 0), r: d.r,
    region: G.regionKey, at: rnd(0, 1000), flash: 0, kx: 0, ky: 0, flip: false, wob: rnd(0, 6.28), charge: 0, vx: 0, vy: 0,
    hits: {}, slow: 0, burn: 0, burnT: 0, burnDmg: 0, cd1: rnd(2, 5), cd2: rnd(6, 10), tele: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
function spawnAround(type) {
  const p = G.player, side = Math.random(), m = 24;
  let x, y;
  if (side < 0.25) { x = p.x + rnd(-W / 2, W / 2); y = p.y - H / 2 - m; }
  else if (side < 0.5) { x = p.x + rnd(-W / 2, W / 2); y = p.y + H / 2 + m; }
  else if (side < 0.75) { x = p.x - W / 2 - m; y = p.y + rnd(-H / 2, H / 2); }
  else { x = p.x + W / 2 + m; y = p.y + rnd(-H / 2, H / 2); }
  let f = freeSpot(x, y);
  if (inWard(f.x, f.y)) f = freeSpot(2 * p.x - f.x, 2 * p.y - f.y);      // never inside the Ward
  if (dist(f, p) < 120) { f.x = p.x + (f.x - p.x) * 3; f.y = p.y + (f.y - p.y) * 3; Object.assign(f, freeSpot(f.x, f.y)); }
  return spawnEnemy(type, f.x, f.y);
}
function spawnBoss(type, x, y, enraged) {
  const f = freeSpot(x, y), b = spawnEnemy(type, f.x, f.y), S = REGION_DEFS[G.regionKey], m = Math.min(G.time / 60, 20);
  b.hp = b.maxHp = Math.ceil(ETYPES[type].hp * S.hpMul * (S.bossMul || 1) * (1 + m * 0.06) * (enraged ? 1.4 : 1));
  if (enraged) { b.speed *= 1.3; b.dmg += 1; b.enraged = true; }
  b.boss = true; curReg().bossesLeft++; curReg().state = 'awake';
  return b;
}
function wakeBosses(enraged) {
  const S = REGION_DEFS[G.regionKey], p = G.player, st = G.map.stone;
  S.bosses.forEach((t, i) => {
    const a = i / S.bosses.length * Math.PI * 2 + 1;
    if (enraged) spawnBoss(t, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 200, true);
    else spawnBoss(t, st.x + Math.cos(a) * 60, st.y + 40 + Math.sin(a) * 30, false);
  });
  banner(enraged ? 'THE KING HUNTS YOU!' : ETYPES[S.bosses[0]].title + ' AWAKENS!', '#e43b44'); SFX.boss(); G.shake = 0.5;
  for (let i = 0; i < 6; i++) spawnAround(pick(S.pool(99)));
}
function updateSpawns(dt) {
  const m = G.time / 60, S = REGION_DEFS[G.regionKey], R = curReg(), M = G.map, p = G.player;
  if (!G.begun) return;
  G.spawnT -= dt;
  const cap = R.night ? 220 : 160;
  if (G.spawnT <= 0 && G.enemies.length < cap) {
    G.spawnT = Math.max(0.14, 1.2 - m * 0.13) / (R.night ? 2 : 1);
    const n = 1 + Math.floor(m * 0.7);
    for (let i = 0; i < n; i++) spawnAround(pick(S.pool(m)));
  }
  const dm = M.stone ? Math.hypot(p.x - M.stone.x, p.y - M.stone.y) : 9e9;
  if (R.state === 'sleep' && dm < 100) wakeBosses(false);
  if (R.state !== 'cleared' && !R.night) {
    R.T -= dt;
    if (R.T <= 0) {
      R.T = 0; R.night = true; banner('NIGHT FALLS. THE MEADOWS TURN ON YOU.', '#b55088'); SFX.night(); G.shake = 0.4;
      if (R.state === 'sleep') wakeBosses(true);
      for (const e of G.enemies) if (!e.boss) { e.hp = e.maxHp = Math.ceil(e.hp * 1.5); e.speed *= 1.2; e.dmg++; }
    }
  }
  // beacons: walk up to light one, all three open the vault
  for (const bc of M.beacons) if (!bc.lit && Math.abs(p.x - bc.x) < 14 && Math.abs(p.y - bc.y) < 16) {
    bc.lit = true; bc.d = Object.assign({}, bc.d, { a: 'lit' }); R.beacons++;
    SFX.pickup(); addFx('levelup', 'burst', bc.x, bc.y - 4);
    if (R.beacons >= M.beacons.length && M.runegate && !M.runegate.open) {
      openGate(M.runegate); banner('ALL BEACONS LIT. THE VAULT OPENS!', '#2ce8f5'); SFX.clear();
    } else banner(`BEACON ${R.beacons} / ${M.beacons.length} LIT`, '#fee761');
  }
  // the ford camp: lighting it unlocks it as a spawn point for good
  if (M.camp && !META.camps.ford && Math.abs(p.x - M.camp.x) < 16 && Math.abs(p.y - M.camp.y) < 18) {
    META.camps.ford = 1; saveMeta(); SFX.clear();
    banner('THE FORD CAMP IS YOURS. YOU MAY SET OUT FROM HERE.', '#2ce8f5');
  }
  G.nearGate = null;
  for (const g of M.gates) if (Math.abs(p.x - g.x) < 40 && Math.abs(p.y - g.y) < 34) G.nearGate = g;
  G.nearHome = R.state === 'cleared' && dm < 40;
}
function banner(msg, color) { G.banner = { msg, color, t: 2.8 }; }

