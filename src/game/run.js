// ------------------------------------------------------------ run state
// One sortie out of the Outer Ward. The Ward is inside the world and safe: nothing spawns there,
// the keepers' menus are open, and the quest clock does not run. Walking out of the town gate
// begins the run (that is when one-run boosts are spent). Killing the boss at Kingshill offers
// a return home to bank everything before the next expedition.
let screen = 'title';   // title | files | run
let G = null;
function newGame(spawnKey) {
  if(regionClears('woods')>0&&!META.camps.lanternrest){META.camps.lanternrest=1;saveMeta();}
  // Older saves may already have Violet selected, with no NPC duplicate to visit.
  if(META.hero==='violet'&&heroOpen('violet')&&!META.story.woodsLead){META.story.woodsLead=true;saveMeta();}
  const hd = HEROES[META.hero] || HEROES.pip, hk = HEROES[META.hero] ? META.hero : 'pip', rank = masteryRank(hk);
  const hp = hd.hp + statLv('armor') * 2 + (hk === 'pip' && rank >= 2 ? 2 : 0);
  G = {
    regionKey: 'meadow', map: null, state: 'play', time: 0, frame: 0, kills: 0, acorns: 0,
    level: 1, xp: 0, xpNext: 8, hero: hd, heroKey: hk, rank, spawnKey: spawnKey || 'ward',
    reg: {}, cleared: [], risk: false, begun: false, night: false, questT: 0, bossesUp: false,
    choice: null, choiceAt: 0, questShow: 0, objectiveShown: null, nearHome: false, nearGate: null, sealedNear: null,
    ended: false, lost: null, rerolls: rerollLimit(), rerollCapacity: rerollLimit(), res: {}, holyKills: 0, vaultRoll: false,
    player: { x: 0, y: 0, hp, maxHp: hp, speed: (hd.speed + (hk === 'fern' && rank >= 2 ? 10 : 0)) * (1 + statLv('haste') * 0.05),
      flip: false, anim: 'idle', at: 0, inv: 0, face: { x: 1, y: 0 },
      magnet: 30 + hd.magnet + statLv('magnet') * 8, xpMul: 1 + statLv('xp') * 0.07, guard: 0, haste: 0 },
    mods: { dmg: (1 + statLv('might') * 0.08) * (hk === 'violet' && rank >= 2 ? 1.35 : hd.dmgMul), cd: (1 - statLv('cooldown') * 0.05) * (hd.cd || 1),
      area: (1 + statLv('area') * 0.07) * (hd.area || 1), amount: statLv('amount') + (hd.amount || 0), kb: hd.kb || 1,
      luck: statLv('luck') * 0.005, greed: 1 + statLv('greed') * 0.15, revives: statLv('revive'),
      guardCd: hk === 'pip' ? (rank >= 4 ? 14 : 20) : 0, quickstep: hk === 'fern' ? (rank >= 4 ? 4 : 2) : 0, hex: hk === 'violet' ? (rank >= 4 ? 0.18 : 0.10) : 0 },
    carriedBook: false, pendingLevels: 0, boosts: [], earned: 0, bonus: 0, notes: [],
    enemies: [], projectiles: [], pickups: [], fx: [], texts: [], weapons: {}, passives: {},
    cds: {}, spawnT: 1.5, choices: null, sel: 0, banner: null, shake: 0, orbitA: 0, nextId: 1,
    starPos: null, bookPos: null, freeze: 0, bolts: [],
  };
  G.map = buildWorld('meadow'); G.maps={meadow:G.map};
  for (const k of REGION_ORDER) G.reg[k] = { state: 'sleep', T: REGION_DEFS[k].limit, night: false, entered: k==='meadow', enterT: 0, bossesLeft: 0, beacons: 0, clearT: 0 };
  if(['woodsTrail','lanternrest'].includes(G.spawnKey)) {
    G.regionKey='woods';G.map=G.maps.woods=buildWorld('woods');G.reg.woods.entered=true;
  }
  const sp = spawnPoint(G.spawnKey);
  G.player.x = sp.x; G.player.y = sp.y;
  openStoryRoutes();
  G.weapons[hd.weapon] = rank >= 3 ? 2 : 1;
  for (const p of G.map.props) if (p.name === 'chest' || p.name === 'vault') p.taken = false;
  recomputeRes();
  unlockWaypoint(G.regionKey);
  G.openingThought=!META.journey.owned&&!META.journey.thoughtSeen;
}
// where a sortie can start. The Ward is always open; a camp opens the moment it is lit, and stays
// open even if that run is lost; a waystone opens once its region has been cleared and carried home.
function spawnPoints() {
  const M = G ? G.map : null, out = [{ key: 'ward', name: 'THE MAPLE GARDEN', desc: 'Safe ground. Full quest clock.', open: true }];
  out.push({ key: 'camp', name: 'THE FORD CAMP', desc: 'East, by the river. Straight into the field.', open: !!META.camps.ford });
  out.push({ key: 'stone', name: 'KINGSHILL WAYSTONE', desc: 'The stones themselves. The boss wakes at once.', open: regionClears('meadow') > 0 });
  out.push({key:'woodsTrail',name:'THE FALLEN OAK TRAIL',desc:'Violet\'s route to the Woods. Find Lanternrest to the west.',open:heroOpen('violet')&&!!META.story.woodsLead});
  out.push({key:'lanternrest',name:'LANTERNREST WAYSTONE',desc:'Begin in the Woods. Seek the Hollow Oak or hunt for treasure.',open:!!META.camps.lanternrest});
  return out;
}
function spawnPoint(key) {
  const M = G.map, o = M.objects;
  if (key === 'lanternrest' && M.camp) return {x:M.camp.x,y:M.camp.y+TS*2};
  if (key === 'camp' && M.camp) return { x: M.camp.x, y: M.camp.y + TS };
  if (key === 'stone' && M.stone) return { x: M.stone.x, y: M.stone.y + TS * 3 };
  const s = o.home || o.start || { x: 88, y: 31 };
  return { x: s.x * TS + 8, y: s.y * TS + 8 };
}
// Called the first time the hero steps out of the Ward: this is when the run is really on.
function beginRun() {
  if (G.begun) return;
  if(!canAdventure()){banner(journeyReminder(),'#fee761');return;}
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
  banner(worldObjective(), '#fee761');
  if (used.length) saveMeta();
  recomputeRes();
}
const curReg = () => G.reg[G.regionKey];
const clearedThisRun = k => G.reg[k].state === 'cleared';
function runStake() {
  let bonus = 0;
  for (const k of G.cleared) bonus += REGION_DEFS[k].bonus[regionClears(k) ? 1 : 0];
  const base = G.acorns + Math.floor(G.time / 60) + Math.floor(G.kills / 40) + bonus;
  return { bonus, total: Math.max(1, Math.round(base * G.mods.greed)), regions: G.cleared.slice() };
}
// `home` = the hero walked back in through the gate or stepped into a cleared waystone.
function endRun(home) {
  if (G.ended) return; G.ended = true;
  if (!G.begun) return;                    // never left the Ward: nothing happened
  const before = HERO_ORDER.filter(heroOpen), stake = runStake(), clearedBefore = clearedRegions();
  if(home && G.carriedBook && !META.story.bookRecovered && !META.story.bookHandedIn) {
    META.story.bookRecovered=true;
    G.notes.push('THE LOST BOOK IS SAFE. BRING IT TO ELWIN IN TOWN.');
  }
  if(home) for(const [id,errand] of Object.entries(G.maps.woods?.errands||{})) {
    if(errand.done&&!META.story['woods_'+id]){META.story['woods_'+id]=true;G.notes.push(id==='tools'?'ROWAN\'S TOOLKIT RESTORED.':'MIRROR SPRING REMEMBERS YOUR LIGHT.');}
  }
  if(home && G.maps.woods?.lodgeState==='rescued' && !META.story.fern) {
    META.story.fern=true;
    G.notes.push('FERN JOINS THE TOWN SQUARE. THE RANGER JOURNAL IS SAFE.');
  }
  if(home && G.maps.woods?.campState==='restored' && !META.camps.lanternrest) {
    META.camps.lanternrest=1;
    G.notes.push('LANTERNREST SECURED. START THERE FROM THE TOWN GATE.');
  }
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
function woodsRouteOpen() { return !!META.story.morrel && heroOpen('violet') && !!META.story.woodsLead; }
function openStoryRoutes() {
  syncRerolls();
  for (const g of G.map.gates) if (REGION_DEFS[g.to] && !REGION_DEFS[g.to].future && window.__REGIONS[g.to] && !g.open) openGate(g);
}
const REGION_ENTITY_LISTS=['enemies','projectiles','pickups','fx','texts','bolts'];
function unlockWaypoint(key) {
  if(!REGION_ORDER.includes(key))return;
  if(META.journey.owned&&!META.waypointTutorialSeen)G.waypointTutorial=true;
  if(META.waypoints[key])return;
  META.waypoints[key]=true;
  syncRerolls();
  G.waypointTutorial=META.journey.owned&&!META.waypointTutorialSeen;
  saveMeta();if(META.journey.owned)banner('WAYPOINT UNLOCKED / '+REGION_DEFS[key].name+' / M: WORLD MAP','#2ce8f5');
}
function dismissWaypointTutorial() { G.waypointTutorial=false;META.waypointTutorialSeen=true;saveMeta(); }
function waypointPosition(key) {
  const o=G.map.objects;
  const p=key==='meadow'?{x:88,y:48}:o.start;
  return {x:p.x*TS+8,y:p.y*TS+8};
}
function enterRegion(key,arrival) {
  const old=G.regionKey;
  curReg().leftAt=G.time;
  G.map.entities=Object.fromEntries(REGION_ENTITY_LISTS.map(k=>[k,G[k]]));
  G.map.runtime={spawnT:G.spawnT,choiceAt:G.choiceAt,freeze:G.freeze};
  G.map=G.maps[key]||(G.maps[key]=buildWorld(key));G.regionKey=key;
  for(const k of REGION_ENTITY_LISTS)G[k]=G.map.entities?.[k]||[];
  Object.assign(G,{spawnT:2,choiceAt:0,freeze:0},G.map.runtime||{});
  openStoryRoutes();
  const pos=arrival?arrival(G.map,old):waypointPosition(key);
  G.player.x=pos.x;G.player.y=pos.y;G.player.inv=Math.max(G.player.inv,2);
  G.starPos=G.bookPos=null;G.nearGate=null;G.nearHome=false;G.questShow=6;HUB.near=null;HUB.menu=null;
  G.gateCooldown=1;G.state='play';touch=null;
  const r=curReg();
  if(!r.entered){r.entered=true;r.enterT=G.time;}
  else if(r.leftAt!=null){
    const away=G.time-r.leftAt;r.enterT+=away;
    if(G.choiceAt)G.choiceAt+=away;
  }
  G.night=r.night;G.questT=r.T;G.bossesUp=r.state!=='sleep';
  banner(REGION_DEFS[key].name,'#83cec5');markSolidDirty();unlockWaypoint(key);
}
function canFastTravel(key) {
  return !!G && canAdventure() && !G.ended && !G.bossIntro && inWard(G.player.x,G.player.y) && META.waypoints[key]===true && REGION_ORDER.includes(key) && !!window.__REGIONS[key];
}
function fastTravel(key) {
  if(!canFastTravel(key))return false;
  if(!G.begun)beginRun();
  enterRegion(key);SFX.levelup();return true;
}
function travelGate(g){
  if(!g||!g.open||G.bossIntro||!canAdventure())return false;
  const def=REGION_DEFS[g.to];if(!def||def.future||!window.__REGIONS[g.to])return false;
  enterRegion(g.to,(M,from)=>{
    const back=M.gates.find(q=>q.to===from);
    return back?{x:back.x+(back.tx<M.tw/2?40:-40),y:back.y}:waypointPosition(g.to);
  });return true;
}
function openChoice(atStone) { G.state = 'choice'; G.choice = { sel: 0, atStone: !!atStone }; SFX.select(); }
function startRun(spawnKey) { if(!canAdventure() || spawnKey && !spawnPoints().some(p=>p.key===spawnKey&&p.open)) spawnKey='ward'; newGame(spawnKey); screen = 'run'; if (spawnKey && spawnKey !== 'ward') beginRun(); SFX.levelup(); }
// back to the Outer Ward: a fresh sortie, standing in town, menus open
function returnToWard() {
  touch = null; HUB.menu = null; HUB.near = null;
  newGame('ward'); screen = 'run';
}
