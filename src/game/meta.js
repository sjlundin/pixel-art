// ------------------------------------------------------------ meta progression (village hub)
// Acorns are the between-run currency. Progress is gated by regions charted (cleared at least once and banked on home, death or title abandonment),
// not by grinding: shrine levels open up one per region charted, heroes unlock through feats, and each hero's mastery
// (regions cleared with that hero) unlocks their exclusive weapon and perks. Completed objectives offer a return
// home to secure carried discoveries, or continuing with the current expedition build.
// Three save files. Each file is one whole garden (META); the file select after the title picks which one is
// played, `saveMeta` writes only that one. The single save of 1.0 / early 2.0 (`SAVE_KEY`) moves into file 1 once.
const SAVE_KEY = 'meadow_meta_v2', SAVE_FILES = 3, fileKey = n => 'meadow_file_' + n, LAST_FILE_KEY = 'meadow_file_last';
const STATS = {   // key = ui_stat anim (or `sheet` override); level n costs cost * n; `req` = regions charted before it can be bought
  might: { name: 'Might', desc: '+8% weapon damage', max: 5, cost: 18 },
  armor: { name: 'Armor', desc: '+1 heart at the start', max: 3, cost: 26 },
  haste: { name: 'Haste', desc: '+5% move speed', max: 5, cost: 14 },
  luck: { name: 'Luck', desc: 'Enemies drop more', max: 5, cost: 14 },
  magnet: { name: 'Magnet', desc: '+8 gem pull range', max: 5, cost: 10 },
  greed: { name: 'Greed', desc: '+15% acorns after a run', max: 5, cost: 16 },
  cooldown: { name: 'Cooldown', desc: '-5% weapon cooldown', max: 5, cost: 18 },
  area: { name: 'Area', desc: '+7% weapon size', max: 5, cost: 18 },
  reroll: { name: 'Reroll', desc: 'One free reroll per unlocked zone. Refills each run; shared by levels and chests.', max: 3, cost: 0, automatic: true, sheet: 'ui_stat2' },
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
  pip: { name: 'Pip', sheet: 'pip_refined', portrait: 'pip', hp: 6, speed: 72, weapon: 'slash', dmgMul: 1, area: 1.15, kb: 1.3, magnet: 0, blurb: 'ALL-ROUNDER',
    traitName: 'BROAD SWINGS', trait: '+15% AREA +30% KB',
    passive: 'guard', passiveName: 'STAR GUARD', passiveDesc: 'Blocks one hit every 20s', exclusive: 'hammer', perk: '+1 HEART', perk2: 'GUARD EVERY 14S' },
  violet: { name: 'Violet', sheet: 'violet_density', portrait: 'violet', hp: 4, speed: 68, weapon: 'fireball', dmgMul: 1.2, magnet: 0, blurb: 'GLASS CANNON',
    traitName: 'SPELLFIRE', trait: '+20% DAMAGE',
    passive: 'hex', passiveName: 'HEX', passiveDesc: 'Kills have a 10% chance to explode', exclusive: 'ice_shard', perk: 'x1.35 DAMAGE', perk2: 'HEX CHANCE 18%',
    unlock: { text: 'HELP VIOLET DEFEAT THE KING', test: () => !!META.story.violet || regionClears('meadow') > 0 } },
  fern: { name: 'Fern', sheet: 'fern_density', portrait: 'fern', hp: 4, speed: 86, weapon: 'boomerang', dmgMul: 1, amount: 1, magnet: 20, blurb: 'FAST. MAGNETIC',
    traitName: 'QUIVER', trait: '+1 PROJECTILE',
    passive: 'quickstep', passiveName: 'QUICKSTEP', passiveDesc: 'Getting hit makes her fast for 2s', exclusive: 'whip', perk: '+10 SPEED', perk2: 'QUICKSTEP LASTS 4S',
    unlock: { text: 'BRING THE RANGER JOURNAL HOME', test: () => !!META.story.fern || regionClears('hollow') > 0 } },
};
const HERO_ORDER = ['pip', 'violet', 'fern'];
// placeholder for the hero who arrives with the fifth region (see docs/design/GAME_DESIGN.md section 9)
const FUTURE_HERO = { name: '???', blurb: 'A HERO OF THE SKY ISLES', hint: 'ARRIVES WITH THE FIFTH REGION' };
const MASTERY = ['EXCLUSIVE WEAPON JOINS THE POOL', 'HERO PERK', 'STARTING WEAPON BEGINS AT LV 2', 'STRONGER PASSIVE'];
const SHOPS = {   // one-run boosts; META.boosts[key] = count, consumed on departure in beginRun()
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
  { key: 'axe', name: 'Battle Axe', desc: 'Permanently unlocks the Battle Axe', cost: 40, weapon: 'axe', vendor: 'smithy' },
  { key: 'bomb', name: 'Bob-Bomb', desc: 'Permanently unlocks Bombs', cost: 55, weapon: 'bomb', vendor: 'smithy' },
  { key: 'orb', name: 'Magic Orb', desc: 'Adds Orbs to the power pool', cost: 55, weapon: 'orb' },
];
// Stable formula IDs match weapon keys; later pages can grant the remaining formulas.
const BOOK_FORMULAS = ['slash','fireball','boomerang','axe','bomb','orb','lightning','holy_book'];
const ALDER_FORMULAS = BOOK_FORMULAS.filter(k=>k!=='holy_book');
const codexOpen = () => !!META.story.alderGrimoire || !!META.story.bookHandedIn || META.book.legacy;
const formulaKnown = k => !!EVOS[k] && (META.book.legacy || codexOpen() && META.book.formulas.includes(k));
function openCodex() {
  if(!codexOpen())return;
  HUB.menu={kind:'codex',t:{menu:'codex',who:META.story.alderGrimoire?'ALDER\'S GRIMOIRE':'THE RECOVERED CODEX',title:'THE CODEX',line:'Some leaves are missing. Their stories lie beyond the Woods.'},sel:0,msg:null};
  SFX.select();
}
function bookQuestItem() {
  if(META.story.bookHandedIn)return null;
  if(META.story.bookRecovered)return {key:'book',action:'book',name:'Return the lost book',desc:'The book is safe. Place it on Elwin\'s desk.',iconName:'holy_book'};
  if(!META.story.bookLead && !regionClears('woods'))return null;
  return {key:'book',action:'book',name:META.story.bookLead?'The book beneath the roots':'A book lost in the Woods',desc:'Find the Root Archive in the northwest Woods. Its three beacon flames guard a forgotten book. Bring it safely home.',iconName:'holy_book'};
}
function defaultMeta() {
  return { gatewayVersion:1, gatewayLegacy:false, acorns: 0, stats: {}, unlocks: {}, boosts: {}, hero: 'pip', start: 'meadow', runs: 0, deaths: 0, earned: 0, kills: 0, lost: 0, deepest: 0,
    best: { time: 0, kills: 0, level: 0 }, feats: { survive: 0 }, regions: {}, heroClears: {}, bestiary: {}, camps: {}, waypoints: {}, waypointTutorialSeen: false, story: {}, journey: {owned:false,legacy:false,thoughtSeen:false,step:0}, book: {version:1,legacy:false,formulas:[],pages:[]} };
}
function parseMeta(raw) {   // a stored file (or nothing) -> a complete META shape; unknown or mistyped keys fall back to defaults
  const d = defaultMeta(); let m = null;
  try { m = JSON.parse(raw); } catch (e) { m = null; }
  if (m && typeof m === 'object') {
    if (m.stages && !m.regions) m.regions = m.stages;   // 1.0 saves called regions "stages"
    if (m.stage && !m.start) m.start = m.stage;
    for (const k in d) if (m[k] != null && typeof m[k] === typeof d[k]) d[k] = m[k];
  }
  // Versionless saves retain the evolutions they could already use, without completing the quest.
  d.gatewayLegacy=d.gatewayLegacy===true||!!(m&&!Object.hasOwn(m,'gatewayVersion'));
  const oldBook=m && typeof m==='object' && !Array.isArray(m) && !Object.hasOwn(m,'book');
  const book=m?.book;
  d.book={version:1,legacy:!!oldBook || book?.legacy===true,
    formulas:Array.isArray(book?.formulas)?[...new Set(book.formulas.filter(k=>Object.hasOwn(EVOS,k)))]:[],
    pages:Array.isArray(book?.pages)?[...new Set(book.pages.filter(k=>typeof k==='string'))]:[]};
  if(d.story.bookHandedIn){d.unlocks.holy_book=true;d.book.formulas=[...new Set([...d.book.formulas,...BOOK_FORMULAS])];}
  if(d.story.alderGrimoire)d.book.formulas=[...new Set([...d.book.formulas,...ALDER_FORMULAS])];
  // Established gardens keep their existing shop access when upgrading.
  if (m && !m.story && (d.runs > 0 || Object.keys(d.boosts).length || Object.keys(d.regions).length)) d.story.morrel = true;
  if (!HEROES[d.hero]) d.hero = 'pip';
  // Saves from before the map errand keep access without fabricating accepted quests.
  const legacyJourney=m && typeof m==='object' && !Array.isArray(m) && !Object.hasOwn(m,'journey');
  const j=m?.journey;
  d.journey=legacyJourney?{owned:true,legacy:true,thoughtSeen:true,step:4}:
    {owned:j?.owned===true,legacy:j?.legacy===true,thoughtSeen:j?.thoughtSeen===true,step:Number.isInteger(j?.step)?clamp(j.step,0,4):0};
  d.waypoints=Object.fromEntries(REGION_ORDER.filter(k=>d.waypoints?.[k]===true).map(k=>[k,true]));
  if (!REGION_DEFS[d.start] || REGION_DEFS[d.start].future) d.start = 'meadow';
  return d;
}
function migrateSaves() {   // Never remove the only durable copy after a failed read or write.
  const legacy = store.get(SAVE_KEY);
  if (legacy == null || !store.saved(SAVE_KEY)) return;
  const first=store.get(fileKey(1));
  if(!store.known(fileKey(1))||!store.saved(fileKey(1)))return;
  if(first==null){
    if(!store.set(fileKey(1),legacy))return;
    store.set(LAST_FILE_KEY,'1');
  }
  store.del(SAVE_KEY);
}
const fileUsed = n => store.get(fileKey(n)) != null;
function fileSummary(n) {   // what the file select shows for file n; null when the file is empty
  const raw = store.get(fileKey(n)); if (raw == null) return null;
  const m = parseMeta(raw), h = HEROES[m.hero];
  return { hero: h.name, sheet: h.sheet, acorns: m.acorns, runs: m.runs, kills: m.kills, best: m.best.time,
    charted: REGION_ORDER.filter(k => m.regions[k] && m.regions[k].clears > 0).length };
}
function lastFile() { const n = +store.get(LAST_FILE_KEY); return n >= 1 && n <= SAVE_FILES ? n : 0; }
let FILE = 0;   // the file being played; 0 = none chosen yet (title screen, debug harness)
const META = defaultMeta();   // one object for the whole game; useFile swaps its contents
function useFile(n) {   // play file n: load it into META (an empty file starts from defaults) and write it once so it shows as used
  clearCombatStats();
  const d = parseMeta(store.get(fileKey(n)));
  for (const k of Object.keys(META)) delete META[k];
  Object.assign(META, d);
  FILE = n; store.set(LAST_FILE_KEY, String(n)); saveMeta();
}
function deleteFile(n) {
  if(!store.del(fileKey(n)))return false;
  if (FILE === n) { FILE = 0; for (const k of Object.keys(META)) delete META[k]; Object.assign(META, defaultMeta()); }
  return true;
}
function saveMeta() { if (!FILE) return false; if (DBG && new URLSearchParams(location.search).has('review')) return false; return store.set(fileKey(FILE), JSON.stringify(META)); }
migrateSaves();
const statLv = k => META.stats[k] || 0;
const regionClears = k => (META.regions[k] && META.regions[k].clears) || 0;
const clearedRegions = () => REGION_ORDER.filter(k => regionClears(k) > 0).length;
// Discovering a waypoint unlocks its zone permanently. Recognize older saves and the Woods quest route too.
function rerollLimit() {
  const zones = REGION_ORDER.filter(k => !REGION_DEFS[k].future && (k === 'meadow' || META.waypoints[k] === true || regionClears(k) > 0 ||
    k === 'woods' && (woodsRouteOpen() || !!META.camps.lanternrest))).length;
  const legacy = Number(META.stats.reroll);
  return Math.min(STATS.reroll.max, Math.max(zones, Number.isFinite(legacy) ? Math.floor(legacy) : 0));
}
function syncRerolls() {
  const limit = rerollLimit();
  G.rerolls += Math.max(0, limit - G.rerollCapacity);
  G.rerollCapacity = limit;
}
const statCap = k => (STATS[k].req || 0) > clearedRegions() ? 0 : Math.min(STATS[k].max, 1 + clearedRegions());
const masteryRank = h => Object.keys(META.heroClears[h] || {}).length;
const maxWeapons = () => BASE_WEAPON_SLOTS + statLv('arsenal');
// bestiary: met = ever hit, kills, known = elements whose weak/resist reaction has been seen on this beast
const beast = t => META.bestiary[t] || (META.bestiary[t] = { met: 0, kills: 0, known: {} });
const beastLands = t => REGION_ORDER.filter(k => REGION_DEFS[k].bosses.includes(t) || [0, 1, 2, 3, 4, 5, 6, 9].some(m => REGION_DEFS[k].pool(m).includes(t)));
const heroOpen = k => !HEROES[k].unlock || HEROES[k].unlock.test();
// Charted = a clear banked at expedition end. Reload does not bank an active run. Seen = one gate away.
const regionOpen = k => k === 'meadow' || regionClears(k) > 0;
const regionSeen = k => regionOpen(k) || !!REGION_DEFS[k];
function weaponOpen(k, hero) {   // can this weapon show up in this hero's level-up pool?
  const w = WEAPONS[k];
  if (w.hero) return w.hero === hero && masteryRank(hero) >= 1;
  return !w.locked || !!META.unlocks[k];
}
