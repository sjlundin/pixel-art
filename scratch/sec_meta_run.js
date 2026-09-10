// ------------------------------------------------------------ meta progression (village hub)
// Acorns are the between-run currency. Progress is gated by regions charted (cleared at least once and carried home),
// not by grinding: shrine levels open up one per region charted, heroes unlock through feats, and each hero's mastery
// (regions cleared with that hero) unlocks their exclusive weapon and perks. Dying before the first clear of a run
// keeps what you carried; dying after choosing to press on loses everything the run was worth.
const SAVE_KEY = 'meadow_meta_v2';
const STATS = {   // key = ui_stat anim (or `sheet` override); level n costs cost * n; `req` = regions charted before it can be bought
  might: { name: 'Might', desc: '+8% weapon damage', max: 5, cost: 18 },
  armor: { name: 'Armor', desc: '+1 heart at the start', max: 3, cost: 26 },
  haste: { name: 'Haste', desc: '+5% move speed', max: 5, cost: 14 },
  luck: { name: 'Luck', desc: 'Enemies drop more', max: 5, cost: 14 },
  magnet: { name: 'Magnet', desc: '+8 gem pull range', max: 5, cost: 10 },
  greed: { name: 'Greed', desc: '+15% acorns after a run', max: 5, cost: 16 },
  cooldown: { name: 'Cooldown', desc: '-5% weapon cooldown', max: 5, cost: 18 },
  area: { name: 'Area', desc: '+7% weapon size', max: 5, cost: 18 },
  reroll: { name: 'Reroll', desc: '+1 reroll of level-up cards per run', max: 3, cost: 22, req: 1, sheet: 'ui_stat2' },
  xp: { name: 'Wisdom', desc: '+7% experience', max: 5, cost: 14 },
  revive: { name: 'Revive', desc: 'Come back once per run', max: 1, cost: 90, req: 2 },
  growth: { name: 'Growth', desc: 'Start a run 1 level up', max: 2, cost: 35, req: 1 },
  arsenal: { name: 'Arsenal', desc: 'A fourth weapon slot', max: 1, cost: 120, req: 2, sheet: 'ui_stat2' },
  amount: { name: 'Amount', desc: '+1 projectile', max: 1, cost: 80, req: 3 },
};
const STAT_ORDER = Object.keys(STATS);
// Heroes. passive = a unique trick; exclusive = weapon that joins the pool at mastery rank 1; unlock = feat that recruits them.
// Each hero also has a small base-stat trait (area / amount / dmgMul / kb). Traits multiply with the shrine's
// blessings, so the same blessing is worth a little more on the hero it suits: Area on Pip, Cooldown on Fern
// (more shots, more often), Might on Violet. Nothing is gated by hero; it is only slightly better somewhere.
// Heroes unlock in step with the regions: charting a region recruits the hero suited to the one beyond it.
const HEROES = {
  pip: { name: 'Pip', sheet: 'hero', portrait: 'pip', hp: 6, speed: 72, weapon: 'slash', dmgMul: 1, area: 1.15, kb: 1.3, magnet: 0, blurb: 'ALL-ROUNDER',
    traitName: 'BROAD SWINGS', trait: '+15% AREA +30% KB',
    passive: 'guard', passiveName: 'STAR GUARD', passiveDesc: 'Blocks one hit every 20s', exclusive: 'hammer', perk: '+1 HEART', perk2: 'GUARD EVERY 14S' },
  violet: { name: 'Violet', sheet: 'hero_witch', portrait: 'violet', hp: 4, speed: 68, weapon: 'fireball', dmgMul: 1.2, magnet: 0, blurb: 'GLASS CANNON',
    traitName: 'SPELLFIRE', trait: '+20% DAMAGE',
    passive: 'hex', passiveName: 'HEX', passiveDesc: 'Kills have a 10% chance to explode', exclusive: 'ice_shard', perk: 'x1.35 DAMAGE', perk2: 'HEX CHANCE 18%',
    unlock: { text: 'CLEAR THE MEADOW', test: () => regionClears('meadow') > 0 } },
  fern: { name: 'Fern', sheet: 'hero_ranger', portrait: 'fern', hp: 4, speed: 86, weapon: 'boomerang', dmgMul: 1, amount: 1, magnet: 20, blurb: 'FAST. MAGNETIC',
    traitName: 'QUIVER', trait: '+1 PROJECTILE',
    passive: 'quickstep', passiveName: 'QUICKSTEP', passiveDesc: 'Getting hit makes her fast for 2s', exclusive: 'whip', perk: '+10 SPEED', perk2: 'QUICKSTEP LASTS 4S',
    unlock: { text: 'CLEAR THE HAUNTED HOLLOW', test: () => regionClears('hollow') > 0 } },
};
const HERO_ORDER = ['pip', 'violet', 'fern'];
// placeholder for the hero who arrives with the fifth region (see docs/GAME_DESIGN.md section 9)
const FUTURE_HERO = { name: '???', blurb: 'A HERO OF THE SKY ISLES', hint: 'ARRIVES WITH THE FIFTH REGION' };
const MASTERY = ['EXCLUSIVE WEAPON JOINS THE POOL', 'HERO PERK', 'STARTING WEAPON BEGINS AT LV 2', 'STRONGER PASSIVE'];
const SHOPS = {   // one-run boosts; META.boosts[key] = count, consumed in newGame()
  smithy: [
    { key: 'whetstone', name: 'Whetstone', desc: 'Starting weapon begins at Lv 2', icon: 'hammer', cost: 20 },
    { key: 'spare_blade', name: 'Spare Blade', desc: 'Start with a second weapon', icon: 'slash', cost: 35 },
    { key: 'star_charm', name: 'Star Charm', desc: 'Start with a Super Star', icon: 'star', cost: 28 },
  ],
  apothecary: [
    { key: 'tonic', name: 'Red Tonic', desc: '+1 heart for the next run', icon: 'potion', cost: 15 },
    { key: 'brew', name: 'Lucky Brew', desc: '+30% experience for one run', icon: 'coin', cost: 18 },
    { key: 'salve', name: 'Magnet Salve', desc: 'Huge gem pull for one run', icon: 'magnet', cost: 12 },
    { key: 'hourglass', name: 'Sand Glass', desc: '+60s on every quest clock', icon: 'clock', cost: 16 },
  ],
};
const UNLOCKS = [   // library: weapons for the shared pool. `req` = regions charted
  { key: 'lightning', name: 'Thunder', desc: 'Adds Thunder to the power pool', cost: 40, weapon: 'lightning' },
  { key: 'axe', name: 'Battle Axe', desc: 'Adds the Axe to the power pool', cost: 40, weapon: 'axe' },
  { key: 'bomb', name: 'Bob-Bomb', desc: 'Adds Bombs to the power pool', cost: 55, weapon: 'bomb' },
  { key: 'orb', name: 'Magic Orb', desc: 'Adds Orbs to the power pool', cost: 55, weapon: 'orb' },
  { key: 'holy_book', name: 'Holy Book', desc: 'Adds the Book to the power pool', cost: 70, weapon: 'holy_book', req: 2 },
];
function defaultMeta() {
  return { acorns: 0, stats: {}, unlocks: {}, boosts: {}, hero: 'pip', start: 'meadow', runs: 0, deaths: 0, earned: 0, kills: 0, lost: 0, deepest: 0,
    best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, regions: {}, heroClears: {}, bestiary: {} };
}
function loadMeta() {
  const d = defaultMeta(); let m = null;
  try { m = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { m = null; }
  if (m && typeof m === 'object') {
    if (m.stages && !m.regions) m.regions = m.stages;   // 1.0 saves called regions "stages"
    if (m.stage && !m.start) m.start = m.stage;
    for (const k in d) if (m[k] != null && typeof m[k] === typeof d[k]) d[k] = m[k];
  }
  if (!HEROES[d.hero]) d.hero = 'pip'; if (!REGIONS[d.start] || REGIONS[d.start].future) d.start = 'meadow';
  return d;
}
function saveMeta() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(META)); } catch (e) { /* no storage: play without persistence */ } }
const META = loadMeta();
const statLv = k => META.stats[k] || 0;
const regionClears = k => (META.regions[k] && META.regions[k].clears) || 0;
const clearedRegions = () => REGION_ORDER.filter(k => regionClears(k) > 0).length;
const statCap = k => (STATS[k].req || 0) > clearedRegions() ? 0 : Math.min(STATS[k].max, 1 + clearedRegions());
const masteryRank = h => Object.keys(META.heroClears[h] || {}).length;
const maxWeapons = () => BASE_WEAPON_SLOTS + statLv('arsenal');
// bestiary: met = ever hit, kills, known = elements whose weak/resist reaction has been seen on this beast
const beast = t => META.bestiary[t] || (META.bestiary[t] = { met: 0, kills: 0, known: {} });
const beastLands = t => REGION_ORDER.filter(k => REGIONS[k].bosses.includes(t) || [0, 1, 2, 3, 4, 5, 6, 9].some(m => REGIONS[k].pool(m).includes(t)));
const heroOpen = k => !HEROES[k].unlock || HEROES[k].unlock.test();
// charted = cleared once and carried home: the portal can start a run there. seen = one gate away from a charted region.
const regionOpen = k => k === 'meadow' || regionClears(k) > 0;
const regionSeen = k => regionOpen(k) || GATES.some(g => (g.a === k && regionOpen(g.b)) || (g.b === k && regionOpen(g.a)));
function weaponOpen(k, hero) {   // can this weapon show up in this hero's level-up pool?
  const w = WEAPONS[k];
  if (w.hero) return w.hero === hero && masteryRank(hero) >= 1;
  return !w.locked || !!META.unlocks[k];
}

// ------------------------------------------------------------ run state
// A run walks one world. `G.reg[key]` is the per-region state: the quest clock, nightfall, whether the boss sleeps,
// is awake or dead, beacons lit. Killing a region's boss brings dawn there and opens the choice: go home and bank
// everything the run is worth (`runStake`), or press on (`G.risk`), which opens the gates out of cleared regions and
// makes death cost the whole run. Cleared waystones stay open as a way home.
let screen = 'title';   // title | hub | run
let G = null;
function newGame(regionKey) {
  const hd = HEROES[META.hero] || HEROES.pip, hk = HEROES[META.hero] ? META.hero : 'pip', rank = masteryRank(hk), used = [];
  const boost = k => { if ((META.boosts[k] || 0) > 0) { META.boosts[k]--; used.push(k); return true; } return false; };
  const tonic = boost('tonic'), brew = boost('brew'), salve = boost('salve'), whet = boost('whetstone'), spare = boost('spare_blade'), charm = boost('star_charm'), glass = boost('hourglass');
  const hp = hd.hp + statLv('armor') * 2 + (tonic ? 2 : 0) + (hk === 'pip' && rank >= 2 ? 2 : 0);
  G = {
    regionKey, stage: REGIONS[regionKey], startKey: regionKey, map: null, state: 'play', time: 0, frame: 0, kills: 0, coins: 0, acorns: 0, level: 1, xp: 0, xpNext: 8, hero: hd, heroKey: hk, rank,
    reg: {}, cleared: [], risk: false, night: false, questT: 0, bossesUp: false, choice: null, choiceAt: 0, questShow: 6, nearHome: false, sealedNear: null, ended: false, lost: null,
    rerolls: statLv('reroll'), res: {}, holyKills: 0, vaultRoll: false,
    player: { x: 0, y: 0, hp, maxHp: hp, speed: (hd.speed + (hk === 'fern' && rank >= 2 ? 10 : 0)) * (1 + statLv('haste') * 0.05), flip: false, anim: 'idle', at: 0, inv: 0, face: { x: 1, y: 0 },
      magnet: 30 + hd.magnet + statLv('magnet') * 8 + (salve ? 50 : 0), xpMul: 1 + statLv('xp') * 0.07 + (brew ? 0.3 : 0), guard: 0, haste: 0 },
    mods: { dmg: (1 + statLv('might') * 0.08) * (hk === 'violet' && rank >= 2 ? 1.35 : hd.dmgMul), cd: (1 - statLv('cooldown') * 0.05) * (hd.cd || 1), area: (1 + statLv('area') * 0.07) * (hd.area || 1), amount: statLv('amount') + (hd.amount || 0), kb: hd.kb || 1,
      luck: statLv('luck') * 0.005, greed: 1 + statLv('greed') * 0.15, revives: statLv('revive'),
      guardCd: hk === 'pip' ? (rank >= 4 ? 14 : 20) : 0, quickstep: hk === 'fern' ? (rank >= 4 ? 4 : 2) : 0, hex: hk === 'violet' ? (rank >= 4 ? 0.18 : 0.10) : 0 },
    pendingLevels: statLv('growth'), boosts: used, earned: 0, bonus: 0, notes: [],
    enemies: [], projectiles: [], pickups: [], fx: [], texts: [], weapons: {}, passives: {},
    cds: {}, spawnT: 1.5, choices: null, sel: 0, banner: null, shake: 0, orbitA: 0, nextId: 1, starPos: null, bookPos: null, freeze: 0, bolts: [],
  };
  G.map = buildWorld();
  for (const k of REGION_ORDER) G.reg[k] = { state: 'sleep', T: REGIONS[k].limit + (glass ? 60 : 0), night: false, entered: false, enterT: 0, bossesLeft: 0, beacons: 0, clearT: 0 };
  const R = G.map.regions[regionKey];
  G.player.x = R.start.x * TS + 8; G.player.y = R.start.y * TS + 8;
  G.weapons[hd.weapon] = (whet || rank >= 3) ? 2 : 1;
  if (spare) { const pool = Object.keys(WEAPONS).filter(k => k !== hd.weapon && k !== 'star' && k !== 'holy_book' && weaponOpen(k, hk)); if (pool.length) G.weapons[pick(pool)] = 1; }
  if (charm) G.weapons.star = (G.weapons.star || 0) + 1;
  for (const k of REGION_ORDER) for (const ch of G.map.regions[k].chests) G.pickups.push({ kind: 'chest', x: ch.x, y: ch.y, t: 0, vault: ch.vault });
  enterRegion(regionKey, true);
  recomputeRes();
  if (used.length) saveMeta();
}
function enterRegion(key, silent) {
  const R = G.reg[key]; G.regionKey = key; G.stage = REGIONS[key];
  if (!R.entered) {
    R.entered = true; R.enterT = G.time; G.questShow = 6;
    META.deepest = Math.max(META.deepest, REGIONS[key].tier);
    if (!silent) { banner(REGIONS[key].name, '#fee761'); SFX.levelup(); }
  }
}
const curReg = () => G.reg[G.regionKey];
const clearedThisRun = k => G.reg[k].state === 'cleared';
function runStake() {   // what the run is worth if the hero got home right now
  let bonus = 0; const seen = {};
  for (const k of G.cleared) { bonus += REGIONS[k].bonus[regionClears(k) || seen[k] ? 1 : 0]; seen[k] = 1; }
  const base = G.acorns + G.coins + Math.floor(G.time / 60) + Math.floor(G.kills / 40) + bonus;
  return { bonus, total: Math.max(1, Math.round(base * G.mods.greed)), regions: G.cleared.slice() };
}
// Called once when a run ends. `home` = the hero walked through the portal (everything is banked). Otherwise the hero
// died or gave up: before the first clear that still carries acorns home; after pressing on it loses it all.
function endRun(home) {
  if (G.ended) return; G.ended = true;
  const before = HERO_ORDER.filter(heroOpen), stake = runStake(), clearedBefore = clearedRegions();
  META.runs++; META.kills += G.kills;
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
    if (st.clears === 1) G.notes.push(`${REGIONS[k].name} CHARTED: THE PORTAL CAN NOW START YOU THERE`);
  }
  if (clearedRegions() > clearedBefore) G.notes.push(`SHRINE BLESSINGS MAY NOW REACH LV ${Math.min(5, 1 + clearedRegions())}`);
  for (const h of HERO_ORDER) if (heroOpen(h) && !before.includes(h)) G.notes.push(`${HEROES[h].name.toUpperCase()} JOINS THE HALL OF HEROES!`);
  saveMeta();
}
function gameOver() { G.state = 'over'; endRun(false); }
function goHome() { G.state = 'clear'; G.clearT = 0; G.choice = null; endRun(true); SFX.clear(); }
function pressOn() {
  G.risk = true; G.choice = null; G.state = 'play'; openGates();
  banner('THE GATES OPEN. NO WAY HOME BUT A WAYSTONE.', '#e43b44'); SFX.night(); G.shake = 0.3;
}
function openGates() { for (const g of G.map.gates) if (!g.open && !g.sealed && g.need && clearedThisRun(g.need)) openGate(g); }
function openChoice(atStone) { G.state = 'choice'; G.choice = { sel: 0, confirm: false, atStone: !!atStone }; SFX.select(); }
function startRun(regionKey) { META.start = regionKey; saveMeta(); newGame(regionKey); screen = 'run'; SFX.levelup(); }
function backToHub(fromPortal) {
  G = null; screen = 'hub'; touch = null;
  hubInit(); const p = HUB.p; p.x = fromPortal ? 240 : 200; p.y = fromPortal ? 226 : 140; p.anim = 'idle'; p.at = 0;
  HUB.menu = null; HUB.near = null;
}

// ------------------------------------------------------------ input
const keys = {};
let touch = null;
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }   // DBG keeps F = fast forward
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); const p = canvasPos(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (screen === 'hub') {
    if (HUB.menu) { menuClick(p); return; }
    touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId); return;
  }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } else if (inRect(p, rerollRect())) reroll(); return; }
  if (G.state === 'choice') { const i = choiceBtnAt(p); if (i >= 0) { G.choice.sel = i; onPress('Enter'); } return; }
  if (G.state === 'play' && p.x > W - 30 && p.y < 30) { onPress('m'); return; }   // tap the map corner
  if (G.state === 'play' && G.nearHome && p.y > H - 40 && Math.abs(p.x - W / 2) < 80) { openChoice(true); return; }   // tap the "way home" prompt
  if (G.state !== 'play') { onPress('Enter'); return; }
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
const endTouch = e => {
  if (!touch || e.pointerId !== touch.id) return;
  if (screen === 'hub' && Math.hypot(touch.x - touch.ox, touch.y - touch.oy) < 6 && touch.t < 0.4) hubInteract();
  touch = null;
};
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

function onPress(k) {
  if (screen === 'title') { if (k === 'Enter' || k === ' ') { SFX.select(); backToHub(false); } return; }
  if (screen === 'hub') { hubPress(k); return; }
  if (G.state === 'over' || G.state === 'clear') { if ((k === 'Enter' || k === ' ') && (G.state === 'clear' ? G.clearT > 1 : true)) { SFX.select(); backToHub(true); } return; }
  if (G.state === 'levelup') {
    if (k === '1' || k === '2' || k === '3') { G.sel = +k - 1; applyChoice(); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'ArrowUp' || k === 'w') { G.sel = (G.sel + 2) % 3; SFX.select(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'ArrowDown' || k === 's') { G.sel = (G.sel + 1) % 3; SFX.select(); }
    else if (k === 'r' || k === 'R') reroll();
    else if (k === 'Enter' || k === ' ') applyChoice();
    return;
  }
  if (G.state === 'choice') {   // the way home: [go home] [press on], the second one asks twice
    const c = G.choice;
    if (k === 'ArrowLeft' || k === 'a' || k === 'A' || k === 'ArrowRight' || k === 'd' || k === 'D') { c.sel = 1 - c.sel; SFX.select(); }
    else if (k === 'Enter' || k === ' ') {
      if (!c.confirm) { if (c.sel === 0) goHome(); else { c.confirm = true; c.sel = 0; SFX.hit(); } }
      else { if (c.sel === 0) goHome(); else pressOn(); }
    } else if (k === 'Escape' || k === 'Backspace') {
      if (c.confirm) { c.confirm = false; c.sel = 1; SFX.select(); }
      else if (c.atStone) { G.state = 'play'; G.choice = null; SFX.select(); }   // you walked here; you may walk away
    }
    return;
  }
  const lk = k.toLowerCase();
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play') { G.state = 'map'; SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if ((lk === 'e' || k === 'Enter') && G.state === 'play' && G.nearHome) { openChoice(true); return; }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') { endRun(false); SFX.select(); backToHub(true); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) {
  for (let i = 0; i < 3; i++) if (inRect(p, choiceRect(i))) return i;
  return -1;
}
function choiceRect(i) { return { x: W / 2 - 150, y: 58 + i * 52, w: 300, h: 46 }; }
function rerollRect() { return { x: W / 2 - 60, y: H - 44, w: 120, h: 18 }; }
function choiceBtnRect(i) { return { x: W / 2 - 200 + i * 210, y: 168, w: 190, h: 40 }; }
function choiceBtnAt(p) { for (let i = 0; i < 2; i++) if (inRect(p, choiceBtnRect(i))) return i; return -1; }

// ------------------------------------------------------------ level-up choices
// Three cards. Weapons are capped by slots (3, or 4 with Arsenal), passives by MAX_PASSIVES kinds. A Lv 5 weapon whose
// partner passive is owned always puts its evolution on the first card. Rerolls come from the shrine.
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
function recomputeRes() {   // element resonance: two or more weapons of one element
  const n = {}; for (const k in G.weapons) { const e = WEAPONS[k].elem || 'steel'; n[e] = (n[e] || 0) + 1; }
  const was = G.res; G.res = {};
  for (const e in n) if (n[e] >= 2) { G.res[e] = true; if (!was[e]) banner(`${RESONANCE[e].name} RESONANCE: ${RESONANCE[e].desc.toUpperCase()}`, ELEMENTS[e].color); }
}
function levelUp() { G.level++; G.xpNext = Math.floor(8 + G.level * 5 + G.level * G.level * 0.9); G.choices = rollChoices(false); G.sel = 0; G.vaultRoll = false; G.state = 'levelup'; SFX.levelup(); }
function openChest(vault) { G.vaultRoll = !!vault; G.choices = rollChoices(!!vault); G.sel = 0; G.state = 'levelup'; SFX.levelup(); }

// ------------------------------------------------------------ spawning
// Enemy HP = base x region multiplier x (1 + 0.4 x minutes, capped at 14 minutes) x nightfall. The region multiplier
// carries the difficulty across the realm; the time term keeps lingering expensive without making a long run impossible.
function spawnEnemy(type, x, y) {
  const d = ETYPES[type], mins = G.time / 60, key = regionKeyAt(x, y) || G.regionKey, S = REGIONS[key], night = G.reg[key].night;
  const e = { id: G.nextId++, type, x, y, hp: Math.ceil(d.hp * (1 + Math.min(mins, 14) * 0.4) * S.hpMul * (night ? 1.5 : 1)), maxHp: 0, speed: d.speed * (1 + Math.min(0.5, mins * 0.06)) * (night ? 1.2 : 1), dmg: d.dmg + (mins > 5 ? 1 : 0) + (night ? 1 : 0), r: d.r,
    region: key, at: rnd(0, 1000), flash: 0, kx: 0, ky: 0, flip: false, wob: rnd(0, 6.28), charge: 0, vx: 0, vy: 0, hits: {}, slow: 0, burn: 0, burnT: 0, burnDmg: 0, cd1: rnd(2, 5), cd2: rnd(6, 10), tele: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
function spawnAround(type) {
  const p = G.player, side = Math.random(), m = 24;
  let x, y;
  if (side < 0.25) { x = p.x + rnd(-W / 2, W / 2); y = p.y - H / 2 - m; }
  else if (side < 0.5) { x = p.x + rnd(-W / 2, W / 2); y = p.y + H / 2 + m; }
  else if (side < 0.75) { x = p.x - W / 2 - m; y = p.y + rnd(-H / 2, H / 2); }
  else { x = p.x + W / 2 + m; y = p.y + rnd(-H / 2, H / 2); }
  const f = freeSpot(x, y);
  if (dist(f, p) < 120) { f.x = p.x + (f.x - p.x) * 3; f.y = p.y + (f.y - p.y) * 3; Object.assign(f, freeSpot(f.x, f.y)); }
  return spawnEnemy(type, f.x, f.y);
}
function spawnBoss(type, x, y, enraged, key) {
  const f = freeSpot(x, y), b = spawnEnemy(type, f.x, f.y), S = REGIONS[key], m = Math.min(G.time / 60, 20);
  b.hp = b.maxHp = Math.ceil(ETYPES[type].hp * S.hpMul * (S.bossMul || 1) * (1 + m * 0.06) * (enraged ? 1.4 : 1));
  if (enraged) { b.speed *= 1.3; b.dmg += 1; b.enraged = true; }
  b.boss = true; b.region = key; G.reg[key].bossesLeft++; G.reg[key].state = 'awake';
  return b;
}
function wakeBosses(key, enraged) {
  const S = REGIONS[key], RM = G.map.regions[key], p = G.player, mx = RM.mark.x * TS + 8, my = RM.mark.y * TS + 8;
  S.bosses.forEach((t, i) => {
    const a = i / S.bosses.length * Math.PI * 2 + 1;
    if (enraged) spawnBoss(t, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 200, true, key); else spawnBoss(t, mx + Math.cos(a) * 60, my + 30 + Math.sin(a) * 30, false, key);
  });
  banner(enraged ? 'THE CROWNS HUNT YOU!' : S.bosses.length > 1 ? 'THE THREE CROWNS AWAKEN!' : ETYPES[S.bosses[0]].title + ' AWAKENS!', '#e43b44'); SFX.boss(); G.shake = 0.5;
  for (let i = 0; i < 6; i++) spawnAround(pick(S.pool(99)));
}
function updateSpawns(dt) {
  const m = G.time / 60, key = G.regionKey, S = REGIONS[key], R = G.reg[key], RM = G.map.regions[key], rm = (G.time - R.enterT) / 60, p = G.player;
  G.spawnT -= dt;
  const cap = R.night ? 220 : 160;
  if (G.spawnT <= 0 && G.enemies.length < cap) {
    G.spawnT = Math.max(0.14, 1.2 - m * 0.13) / (R.night ? 2 : 1);
    const n = 1 + Math.floor(m * 0.7);
    for (let i = 0; i < n; i++) spawnAround(pick(S.pool(rm)));
  }
  // quest: the waystone wakes the boss; the clock running out brings the boss to you. Clocks only tick in the region
  // you are in, and only until it is cleared.
  const dm = Math.hypot(p.x - (RM.mark.x * TS + 8), p.y - (RM.mark.y * TS + 8));
  if (R.state === 'sleep' && dm < 88) wakeBosses(key, false);
  if (R.state !== 'cleared' && !R.night) {
    R.T -= dt;
    if (R.T <= 0) {
      R.T = 0; R.night = true; banner('NIGHT FALLS. THE LAND TURNS ON YOU.', '#b55088'); SFX.night(); G.shake = 0.4;
      if (R.state === 'sleep') wakeBosses(key, true);
      for (const e of G.enemies) if (!e.boss && e.region === key) { e.hp = e.maxHp = Math.ceil(e.hp * 1.5); e.speed *= 1.2; e.dmg++; }
    }
  }
  // beacons: walk up to light one; all of them open the region's vault
  for (const bc of RM.beacons) if (!bc.lit && Math.abs(p.x - bc.x) < 12 && Math.abs(p.y - bc.y) < 14) {
    bc.lit = true; R.beacons++; G.map.prop[bc.i] = PROP_ID.beacon_lit; SFX.pickup(); addFx('levelup', 'burst', bc.x, bc.y - 4);
    if (R.beacons >= RM.beacons.length && RM.vault && !RM.vault.open) { openGate(RM.vault); banner('ALL BEACONS LIT. THE VAULT OPENS!', '#2ce8f5'); SFX.clear(); }
    else banner(`BEACON ${R.beacons} / ${RM.beacons.length} LIT`, '#fee761');
  }
  G.sealedNear = null;
  for (const g of G.map.gates) if (g.sealed && Math.abs(p.x - g.x) < 70 && Math.abs(p.y - g.y) < 50) G.sealedNear = g;
  G.nearHome = R.state === 'cleared' && dm < 34;
}
function banner(msg, color) { G.banner = { msg, color, t: 2.8 }; }

