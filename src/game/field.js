// ------------------------------------------------------------ field and arena (the game since 2026-10-06)
// The two halves of the game, alternated instead of blended (docs/features/FIELD_SLICE.md). It began as the ?slice=1
// experiment; Sebastian adopted it after playtesting, and ?classic=1 now plays the old blend, where nothing here runs. Willow Meadows and the Whispering Woods are the FIELD: no
// wave spawner and no nightfall clock, only hand-placed packs that idle at home, chase when you come close, drop
// hearts and acorns (no XP), and stay dead for the expedition. Levels live in ARENAS: the Sunken Crypt, each
// region's boss ring and the Covenant Candle all start from the same clean KIT (hero, mastery, shrine stats and the
// departure boosts, taken when the expedition begins), build within themselves, and hand the field build back when
// they end. Falling in an arena costs that attempt, never the expedition. The way through is gated, Zelda-style: the
// crypt opens once the King has fallen, its armory holds the Ember Lantern (Q), and the lantern's fire clears the
// thorn wall on the Fallen Oak trail to the Woods. Boss fights themselves live in boss_patterns.js.
const SLICE = !/[?&]classic/.test(location.search);   // the default game since 2026-10-06; ?classic=1 plays the old blend
const FIELD = {
  wake: 420,       // a pack stands up when the hero comes this close to its home
  aggro: 96,       // and gives chase this close (or the moment one of them is hit)
  leash: 300,      // a chaser this far from home with the hero out of reach walks back
  ring: { rx: 11 * 16, ry: 6.5 * 16 },        // a boss arena's barrier round its stone, all on one screen
  summon: 40,      // seconds of summoning before the boss stands
  sigil: 0.8,
  ember: { cd: 0.7, speed: 230, life: 0.42, burn: 0.55 },
};
// Packs per region: tile, kinds. Beside landmarks and on the roads, never on a boss circle or in the Ward.
const FIELD_PACKS = {
  meadow: [
    { id: 'green_w', x: 75, y: 53, kinds: ['shroomp', 'shroomp', 'shroomp', 'slime'] },
    { id: 'green_e', x: 102, y: 53, kinds: ['slime', 'slime', 'shroomp'] },
    { id: 'spring', x: 21, y: 60, kinds: ['slime', 'slime', 'slime'] },
    { id: 'mill', x: 47, y: 73, kinds: ['shroomp', 'shroomp', 'bat'] },
    { id: 'pond', x: 32, y: 78, kinds: ['slime', 'bat', 'shroomp', 'shroomp'] },
    { id: 'road_w', x: 60, y: 79, kinds: ['beetle', 'shroomp', 'shroomp', 'shroomp'] },
    { id: 'orchard', x: 133, y: 58, kinds: ['bat', 'bat', 'shroomp', 'shroomp'] },
    { id: 'orchard_e', x: 146, y: 57, kinds: ['spiny', 'slime', 'slime'] },
    { id: 'crypt', x: 123, y: 77, kinds: ['skeleton', 'skeleton', 'bat'] },
    { id: 'ford', x: 156, y: 77, kinds: ['spiny', 'beetle', 'shroomp', 'shroomp'] },
    { id: 'vault', x: 151, y: 85, kinds: ['skeleton', 'skeleton', 'imp'] },
    { id: 'hill_e', x: 106, y: 66, kinds: ['shroomp', 'shroomp', 'bat', 'slime'] },
  ],
  woods: [
    { id: 'east_road', x: 152, y: 68, kinds: ['ww_briarling', 'ww_briarling', 'ww_acorn_hopper'] },
    { id: 'lodge_path', x: 128, y: 49, kinds: ['ww_acorn_hopper', 'ww_acorn_hopper', 'ww_briarling'] },
    { id: 'pond', x: 100, y: 22, kinds: ['ww_lantern_moth', 'ww_lantern_moth', 'ww_briarling'] },
    { id: 'north_road', x: 80, y: 17, kinds: ['ww_briarling', 'ww_briarling', 'ww_briarling', 'ww_acorn_hopper'] },
    { id: 'archive_road', x: 35, y: 42, kinds: ['ww_briarling', 'ww_acorn_hopper', 'ww_lantern_moth'] },
    { id: 'west_glade', x: 30, y: 68, kinds: ['beetle', 'ww_briarling', 'ww_briarling'] },
    { id: 'south_road', x: 82, y: 76, kinds: ['ww_briarling', 'ww_briarling', 'ww_lantern_moth', 'ww_acorn_hopper'] },
    { id: 'south_east', x: 130, y: 79, kinds: ['ww_acorn_hopper', 'ww_acorn_hopper', 'ww_lantern_moth'] },
    { id: 'centre', x: 96, y: 58, kinds: ['ww_briarling', 'ww_lantern_moth', 'beetle'] },
  ],
};
// The boss ring's summoning, per region: who answers the sigils before and while the boss stands.
const FIELD_RING = {
  meadow: { early: ['shroomp', 'shroomp', 'slime', 'bat'], late: 'spiny', boss: ['shroomp', 'bat'] },
  woods: { early: ['ww_briarling', 'ww_briarling', 'ww_acorn_hopper', 'ww_lantern_moth'], late: 'beetle', boss: ['ww_briarling', 'ww_lantern_moth'] },
};
// Shrine blessings were sized for runs that lose everything; in the slice they stack under permanent progress, so
// the continuous ones count half (armor: one half-heart a rank). Counts (amount, revive) and the small odds stay whole.
const SLICE_SHRINE = { armor: 0.5, haste: 0.5, magnet: 0.5, xp: 0.5, might: 0.5, cooldown: 0.5, area: 0.5 };
// what the shrine tells the player a rank gives here: the halved steps written out, never the classic numbers
const SLICE_SHRINE_DESC = { might: '+4% weapon damage', armor: '+1 half heart at the start', haste: '+2.5% move speed', magnet: '+4 gem pull range in arenas', xp: '+3.5% experience in arenas', cooldown: '-2.5% weapon cooldown', area: '+3.5% weapon size' };
const shrineDesc = k => (SLICE && SLICE_SHRINE_DESC[k]) || STATS[k].desc;
// Every arena starts from the kit, so its first summoning opens at the pressure of an ordinary expedition's
// first minute and ramps from there. The crypt's later trials keep their numbers: the hall's levels carry into them.
if (SLICE) Object.assign(CRYPT.waves.hall, { pool: ['skeleton', 'bat', 'shroomp', 'shroomp'], burst: [1, 2], every: 2.4 });
const fieldOn = () => SLICE && !!FIELD_PACKS[G?.regionKey];
const fieldQuiet = () => fieldOn() && !G.arena;           // the field proper: no gems, no levels
// enemy strength reads arena time in the slice (each arena starts fresh), nothing in the field, run time otherwise
function enemyMinutes() { return !SLICE ? G.time / 60 : G.arena ? (G.time - G.arena.t0) / 60 : fieldOn() ? 0 : G.time / 60; }
const kingFallen = () => regionClears('meadow') > 0 || G.reg.meadow?.state === 'cleared';
// the trail wall counts as burnt for anyone who has already been through to the Woods
const trailOpen = () => !!META.story.ember_trail || !!META.camps.lanternrest || !!META.waypoints.woods;

// ------------------------------------------------------------ world setup: brambles and caches
function setupField(M) {
  M.brambles = []; M.caches = [];
  for (const [id, pk] of Object.entries(M.objects.ember?.pockets || {})) {
    const burnt = pk.permanent && (id === 'trail' ? trailOpen() : META.story['ember_' + id]);
    pk.brambles.forEach(([x, y]) => { M.brambles.push({ pocket: id, permanent: !!pk.permanent, tx: x, ty: y, x: x * TS + 8, y: y * TS + 8, v: (x + y) % 2 ? 'a' : 'b', burn: 0, ash: !!burnt }); M.solid[y * M.tw + x] = burnt ? 0 : 1; });
    if (pk.cache) { const [cx, cy] = pk.cache; M.caches.push({ id, tx: cx, ty: cy, x: cx * TS + 8, y: cy * TS + 8 }); }
  }
  markSolidDirty();
  const cs = M.objects.crypt_sign;   // read like a note: the world holds still while you read it
  if (cs) M.keepers.push({ x: cs.x * TS + 8, y: cs.y * TS + 8, at: 0, field: true, menu: 'note', role: 'sign', sign: 'crypt', who: 'A WEATHERED SIGN', title: 'THE SUNKEN CRYPT', line: '' });
}
// what a sign says; hub.js asks when you read one
function signText(id) {
  if (id === 'crypt') return kingFallen()
    ? 'The spores on the door have crumbled to dust. Something below still keeps a lantern burning - and fire clears thorns.'
    : 'Sealed by the King of Kingshill. While he holds the standing stones west of here, his spores hold this door. Break the King, and the seal breaks with him.';
  return '';
}

// ------------------------------------------------------------ the arena build
// Everything a level-up or a passive can change. The kit is taken once, when the expedition begins (run.js), so
// nothing gathered on the way (a Woods level, a vault choice, a Growth level) ever walks into an arena.
function snapshotBuild() {
  const p = G.player;
  return { level: G.level, xp: G.xp, xpNext: G.xpNext, weapons: { ...G.weapons }, passives: { ...G.passives }, mods: { ...G.mods },
    maxHp: p.maxHp, speed: p.speed, magnet: p.magnet, xpMul: p.xpMul };
}
function restoreBuild(s) {
  const p = G.player;
  Object.assign(G, { level: s.level, xp: s.xp, xpNext: s.xpNext, weapons: { ...s.weapons }, passives: { ...s.passives }, mods: { ...s.mods } });
  Object.assign(p, { maxHp: s.maxHp, speed: s.speed, magnet: s.magnet, xpMul: s.xpMul });
  p.hp = Math.min(p.hp, p.maxHp);
  G.pendingChoices = []; G.choices = null; G.cds = {}; G.pendingLevels = 0;
  G.pickups = G.pickups.filter(pk => !pk.kind.startsWith('gem'));
  if (G.kit) G.mods.revives = Math.max(0, G.kit.mods.revives - (G.revivesUsed || 0));   // a shrine revive is once an expedition
  recomputeRes();
}
function arenaBegin(kind) {
  if (!SLICE || G.arena) return;
  const snap = snapshotBuild();
  G.arena = { kind, region: G.regionKey, t0: G.time, snap, sigils: [], phase: null, left: 0, spawnT: 0 };
  restoreBuild(G.kit || snap);                          // every arena starts from the same clean kit
  G.hazards = [];
  combatCheckpoint('arena-' + kind);
}
function arenaEnd(msg) {
  const A = G.arena; if (!A) return;
  G.arena = null; G.hazards = []; restoreBuild(A.snap);
  if (msg) banner(msg, '#c0cbdc');   // on the message row, never floating over the sprites
}

// Called from gameOver: in the slice a fall inside an arena costs the attempt, not the expedition.
function arenaDefeat() {
  const A = G.arena; if (!A) return false;
  const p = G.player;
  G.arenaFalls = (G.arenaFalls || 0) + 1; META.deaths++; saveMeta();
  combatCheckpoint('arena-fall');
  if (A.kind === 'ritual') stopGatewayRitual(false);   // ends the arena through its own hook
  if (A.kind === 'ring') {
    const R = G.reg[A.region], st = G.map.stone;
    G.enemies = []; G.bossIntro = null; R.bossesLeft = 0; R.state = 'sleep';
    arenaEnd(); p.x = st.x; p.y = st.y + FIELD.ring.ry + 40;
    banner('THE STONES CAST YOU OUT. THE GUARDIAN SLEEPS AGAIN.', '#b55088');
  }
  if (A.kind === 'camp' || A.kind === 'lodge') {
    const M = G.map, guard = A.kind === 'camp' ? 'campGuard' : 'lodgeGuard';
    G.enemies = G.enemies.filter(e => !e[guard]); M[A.kind + 'State'] = 'idle';
    arenaEnd(); p.y += 40;
    banner(A.kind === 'camp' ? 'DRIVEN BACK. THE ROOTS STILL HOLD LANTERNREST.' : 'DRIVEN BACK. THE BRIAR CAPTAIN STILL HOLDS THE LODGE.', '#b55088');
  }
  if (A.kind === 'crypt') cryptFall();                   // wake at this floor's arrival; keys, puzzles, chests and secrets stay (crypt_floors.js)
  if (A.kind !== 'crypt') arenaEnd();
  p.hp = p.maxHp; p.inv = 2.5; p.anim = 'idle'; p.roll = null; G.state = 'play'; G.shake = 0.4;
  SFX.hurt();
  return true;
}

// ------------------------------------------------------------ the field: packs, gates, caches
function updateField(dt) {
  if (G.state !== 'play') return;
  updateEmbers(dt);
  updateHazards(dt);
  if (!fieldOn()) return;
  const p = G.player, M = G.map, F = G.field || (G.field = { packs: {} });
  // the Woods' two defence fights are arenas too: they start from the kit and a fall only resets them
  if (G.regionKey === 'woods') for (const [kind, st] of [['camp', 'campState'], ['lodge', 'lodgeState']]) {
    if (M[st] === 'fighting' && !G.arena) arenaBegin(kind);
    else if (G.arena?.kind === kind && M[st] !== 'fighting') arenaEnd('THE CLEARING IS SAFE. YOUR ARENA POWER FADES.');
  }
  if (G.arena?.kind === 'ring') updateRingArena(dt);
  else if (!G.arena) for (const def of FIELD_PACKS[G.regionKey]) {
    const key = G.regionKey + ':' + def.id, pk = F.packs[key] || (F.packs[key] = { state: 'home', members: [] });
    const hx = def.x * TS + 8, hy = def.y * TS + 8;
    if (pk.state === 'home' && Math.hypot(p.x - hx, p.y - hy) < FIELD.wake) {
      pk.state = 'up';
      // every member on the open ground round home, never in a prop or a pocket beside it; a home placed on a
      // landmark itself (the mill, the ford rocks, a clump of trees) means the nearest ground beside it
      const hc = homeComp(hx, hy), h = reachSpot(hx, hy, hc);
      def.kinds.forEach((k, i) => {
        const a = i / def.kinds.length * Math.PI * 2, f = ETYPES[k].fly ? freeSpot(h.x + Math.cos(a) * 18, h.y + Math.sin(a) * 12) : reachSpot(h.x + Math.cos(a) * 18, h.y + Math.sin(a) * 12, hc);
        const e = spawnEnemy(k, f.x, f.y); e.pack = key; e.home = { x: h.x, y: h.y }; e.wob = a; pk.members.push(e);
      });
    }
    if (pk.state === 'up' && pk.members.every(e => e.dead)) {
      pk.state = 'cleared';
      const last = pk.members[pk.members.length - 1];
      for (let i = 0; i < 2; i++) G.pickups.push({ kind: 'acorn', x: last.x + rnd(-8, 8), y: last.y + rnd(-6, 6), t: 0 });
      if (p.hp < p.maxHp) G.pickups.push({ kind: 'heart', x: last.x, y: last.y, t: 0 });
      addText('PACK CLEARED', last.x, last.y - 18, '#63c74d');
    }
  }
  // the crypt's stair stays sealed until the King has fallen: a spore-crusted door you can see, a line when you
  // stand at it, and the sign beside it to read
  if (G.regionKey === 'meadow') {
    const g = M.gates.find(q => q.to === 'crypt');
    if (g) {
      g.open = kingFallen();
      g.sealed = g.open ? null : 'SEALED BY THE KING\'S SPORES - READ THE SIGN';
      const ent = M.props.find(q => q.name === 'crypt_entrance'), a = g.open ? 'idle' : 'sealed';
      if (ent && ent.d.a !== a) ent.d = Object.assign({}, ent.d, { a });
    }
    const wall = M.brambles?.find(b => b.pocket === 'trail' && !b.ash);
    if (wall && !META.story.emberLantern && Math.hypot(p.x - wall.x, p.y - wall.y) < 40 && (!G.banner || G.banner.t < 1)) banner('THORNS CHOKE THE FALLEN OAK TRAIL. FIRE MIGHT CLEAR THEM.', '#f77622');
  }
  // the caches behind the brambles: walk into them, banked at once
  for (const c of M.caches || []) {
    if (META.story['ember_' + c.id] || Math.abs(p.x - c.x) > 14 || Math.abs(p.y - c.y) > 16) continue;
    META.story['ember_' + c.id] = true; META.acorns += 25; META.earned += 25; saveMeta(); SFX.chest();
    addFx('levelup', 'burst', c.x, c.y - 6);
    itemGet({ sheet: 'acorn', anim: 'idle', scale: 2, gold: true, title: 'A HIDDEN CACHE!', lines: ['25 ACORNS, STRAIGHT INTO YOUR BANK.', 'THE BRAMBLES HID IT WELL.'], life: progressUnsaved() ? 'UNLOCKED - NOT YET SAVED' : 'UNLOCKED PERMANENTLY' });
  }
}
// update.js hands a pack beast's chase heading here: idle beasts mill about home, a hit or a close hero sets the
// whole pack on you, and a chaser dragged too far from home with you out of reach goes back.
function packSteer(e, vx, vy, dd, spd, dt) {
  const pk = G.field?.packs[e.pack];
  if (!e.aggro && (dd < FIELD.aggro || e.hp < e.maxHp)) for (const o of pk?.members || [e]) o.aggro = true;
  const hd = Math.hypot(e.x - e.home.x, e.y - e.home.y);
  if (e.aggro && hd > FIELD.leash && dd > 140) e.aggro = false;
  if (e.aggro) return { vx, vy };
  e.wob += dt * 0.7;
  const gx = e.home.x + Math.cos(e.wob) * 22 - e.x, gy = e.home.y + Math.sin(e.wob * 1.3) * 14 - e.y, gl = Math.hypot(gx, gy) || 1;
  const s = Math.min(spd * (hd > 60 ? 0.8 : 0.3), gl * 4);
  return { vx: gx / gl * s, vy: gy / gl * s };
}

// ------------------------------------------------------------ a region's boss ring
// Waking the guardian seals its stone ring with a rune barrier and starts an arena: a summoning to build on, then
// the guardian itself (the King in the meadow, the Hollow Oak in the Woods).
function startRingArena() {
  const st = G.map.stone, R = curReg();
  // the field scatters: every pack beast leaves (its pack stands up at home again later), nothing waits outside the ring
  for (const e of G.enemies) if (!e.boss) { if (!offScreen(e.x, e.y)) addFx('poof', 'poof', e.x, e.y); const pk = e.pack && G.field?.packs[e.pack]; if (pk && pk.state === 'up') { pk.state = 'home'; pk.members = []; } }
  G.enemies = G.enemies.filter(e => e.boss);
  arenaBegin('ring');
  Object.assign(G.arena, { phase: 'summon', left: FIELD.summon, spawnT: 1.2, cx: st.x, cy: st.y + 8 });
  R.state = 'awake';
  G.shake = 0.4; SFX.slam();
  banner('THE STONES SEAL! SURVIVE THE SUMMONING, THEN FACE ' + ETYPES[REGION_DEFS[G.regionKey].bosses[0]].title, '#e43b44');
}
function holdInRing(o, pad) {
  const A = G.arena, dx = o.x - A.cx, dy = o.y - A.cy, k = Math.hypot(dx / (FIELD.ring.rx - pad), dy / (FIELD.ring.ry - pad));
  if (k > 1) { o.x = A.cx + dx / k; o.y = A.cy + dy / k; }
}
function updateRingArena(dt) {
  const A = G.arena, R = G.reg[A.region], p = G.player, pools = FIELD_RING[A.region];
  holdInRing(p, 10);
  for (const e of G.enemies) if (!e.dead && !e.pack) holdInRing(e, 8);   // the summoned, the guardian and its brood
  for (const s of A.sigils) { s.t += dt; if (s.t >= FIELD.sigil && !s.done) { s.done = true; const e = spawnEnemy(s.type, s.x, s.y); e.x = s.x; e.y = s.y; e.arena = true; addFx('poof', 'poof', s.x, s.y); } }
  A.sigils = A.sigils.filter(s => s.t < FIELD.sigil + 0.25);
  if (G.bossIntro) return;
  A.spawnT -= dt;
  const pool = A.phase === 'summon' ? [...pools.early, A.left < 20 ? pools.late : pools.early[0]] : pools.boss;
  if (A.phase === 'summon') {
    A.left -= dt;
    const prog = 1 - A.left / FIELD.summon;
    if (A.spawnT <= 0 && G.enemies.length < 60) { A.spawnT = 2.0 * (1 - prog / 3); const n = irnd(1, 2) + Math.floor(prog * 3); for (let i = 0; i < n; i++) ringSummon(pick(pool)); }
    if (A.left <= 0) { A.phase = 'boss'; A.spawnT = 8; spawnBoss(REGION_DEFS[A.region].bosses[0], A.cx, A.cy - 8, false); }
  } else if (A.phase === 'boss') {
    if (A.spawnT <= 0 && G.enemies.length < 24) { A.spawnT = 7; for (let i = 0; i < 2; i++) ringSummon(pick(pool)); }
    if (R.state === 'cleared') {
      for (const e of G.enemies) if (!e.dead && !e.boss) { e.dead = true; addFx('poof', 'poof', e.x, e.y); }
      A.sigils = []; arenaEnd('THE RING OPENS. YOUR ARENA POWER FADES.');
      SFX.solved();
    }
  }
}
function ringSummon(type) {
  const A = G.arena, p = G.player;
  for (let tries = 0; tries < 24; tries++) {
    const a = rnd(0, Math.PI * 2), k = rnd(0.25, 0.85), x = A.cx + Math.cos(a) * FIELD.ring.rx * k, y = A.cy + Math.sin(a) * FIELD.ring.ry * k;
    if (solidAt(x, y + 3) || Math.hypot(x - p.x, y - p.y) < 96 || A.sigils.some(s => Math.hypot(s.x - x, s.y - y) < 14)) continue;
    A.sigils.push({ x, y, t: 0, type }); return;
  }
}

// ------------------------------------------------------------ the Ember Lantern
function giveLantern() {
  META.story.emberLantern = true; saveMeta();
  itemGet({ sheet: 'ember_lantern', anim: 'idle', scale: 1.6, gold: true, title: 'YOU FOUND THE EMBER LANTERN!', lines: ['PRESS Q TO THROW ITS EMBER.', 'FIRE BURNS BRAMBLES - EVEN ON THE WESTERN TRAIL.'], life: progressUnsaved() ? 'UNLOCKED - NOT YET SAVED' : 'UNLOCKED PERMANENTLY' });
}
function throwEmber() {
  if (!SLICE || !META.story.emberLantern || G.bossIntro || (G.emberCd || 0) > 0) return false;
  const p = G.player, f = p.face;
  G.emberCd = FIELD.ember.cd;
  (G.embers || (G.embers = [])).push({ x: p.x + f.x * 8, y: p.y - 2 + f.y * 8, vx: f.x * FIELD.ember.speed, vy: f.y * FIELD.ember.speed, life: FIELD.ember.life, t: 0 });
  SFX.shoot();
  return true;
}
function updateEmbers(dt) {
  G.emberCd = Math.max(0, (G.emberCd || 0) - dt);
  const M = G.map;
  for (const b of M.brambles || []) if (b.burn > 0) {
    b.burn -= dt;
    if (b.burn <= 0) {
      b.ash = true; M.solid[b.ty * M.tw + b.tx] = 0; markSolidDirty(); addFx('poof', 'poof', b.x, b.y);
      if (b.permanent && M.brambles.filter(o => o.pocket === b.pocket).every(o => o.ash) && !META.story['ember_' + b.pocket]) {
        META.story['ember_' + b.pocket] = true; saveMeta();
        banner('THE FALLEN OAK TRAIL IS OPEN FOR GOOD.', '#2ce8f5'); SFX.solved();
      }
    }
    else if (b.burn < FIELD.ember.burn - 0.2) for (const o of M.brambles) if (!o.ash && !o.burn && o.pocket === b.pocket && Math.abs(o.tx - b.tx) + Math.abs(o.ty - b.ty) === 1) igniteBramble(o);
  }
  for (const m of G.embers || []) {
    m.t += dt; m.life -= dt;
    const nx = m.x + m.vx * dt, ny = m.y + m.vy * dt;
    if (M.rooms) cryptHit(nx, ny, 10, 'fire');   // braziers, orbs, cracked walls (crypt.js)
    const hit = (M.brambles || []).find(b => !b.ash && !b.burn && Math.abs(b.x - nx) < 10 && Math.abs(b.y - ny) < 10);
    if (hit) { igniteBramble(hit); m.life = 0; continue; }
    if (solidAt(nx, ny + 3)) { m.life = 0; addFx('hit', 'hit', m.x, m.y); continue; }
    m.x = nx; m.y = ny;
    for (const e of G.enemies) {
      if (e.dead || Math.abs(e.x - m.x) > e.r + 5 || Math.abs(e.y - m.y) > e.r + 5) continue;
      damageEnemy(e, Math.max(2, Math.round(3 * G.mods.dmg)), m.vx * 0.4, m.vy * 0.4, 'fire', false, combatSource('tool:ember_lantern'));
      e.burn = 2; e.burnDmg = 1; m.life = 0; break;
    }
    if (m.life <= 0) addFx('hit', 'hit', m.x, m.y);
  }
  if (G.embers) G.embers = G.embers.filter(m => m.life > 0);
}
function igniteBramble(b) { b.burn = FIELD.ember.burn; SFX.shatter(); if (!G.map.brambles.some(o => o.burn > 0 && o !== b)) banner('THE BRAMBLES CATCH!', '#f77622'); }

// ------------------------------------------------------------ drawing
function fieldSortables() {
  const M = G.map, out = [];
  for (const b of M.brambles || []) out.push({ sy: b.ash ? b.y - 1000 : b.y + 7, field: { bramble: b } });
  for (const c of M.caches || []) out.push({ sy: c.y + 6, field: { cache: c } });
  return out;
}
function drawFieldThing(it) {
  const t = G.time * 1000;
  if (it.bramble) {
    const b = it.bramble;
    if (b.ash) { sheets.bramble.draw('ash', 0, b.x, b.y); return; }
    sheets.bramble.draw(b.v, 0, b.x, b.y);
    if (b.burn > 0) {   // flames lick up the tangle, brighter as it goes
      const u = 1 - b.burn / FIELD.ember.burn;
      for (let i = 0; i < 5; i++) {
        const fx = b.x - 6 + i * 3, h = 3 + ((t / 60 + i * 3) % 5) + u * 4;
        ctx.fillStyle = i % 2 ? '#f77622' : '#fee761'; ctx.fillRect(Math.round(fx), Math.round(b.y + 4 - h), 2, Math.round(h));
      }
    }
  } else if (it.cache) {
    const c = it.cache;
    sheets.chest.draw(META.story['ember_' + c.id] ? 'open' : 'closed', 0, c.x, c.y);
  }
}
// world-space pass under the actors: the ring barrier, sigils, boss telegraphs and flying embers
function drawFieldWorld() {
  const A = G.arena;
  if (A?.kind === 'ring') {
    const t = G.time, { rx, ry } = FIELD.ring;
    ctx.fillStyle = '#b55088';                          // the rune line on the ground
    for (let i = 0; i < 360; i++) { if (i % 3 === 2) continue; const a = i / 360 * Math.PI * 2; ctx.fillRect(Math.round(A.cx + Math.cos(a) * rx), Math.round(A.cy + Math.sin(a) * ry), 1, 1); }
    for (let i = 0; i < 40; i++) {                      // and the posts of light standing on it, a wave running round
      const a = i / 40 * Math.PI * 2 + t * 0.15, x = Math.round(A.cx + Math.cos(a) * rx), y = Math.round(A.cy + Math.sin(a) * ry);
      const h = 6 + Math.round(3 * Math.sin(t * 3 + i * 0.8));
      ctx.fillStyle = '#181425'; ctx.fillRect(x - 2, y - h - 1, 4, h + 2);
      ctx.fillStyle = i % 2 ? '#b55088' : '#c98ee6'; ctx.fillRect(x - 1, y - h, 2, h);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - h, 2, 1);
    }
    for (const s of A.sigils) { const u = clamp(s.t / FIELD.sigil, 0, 1); sheets.crypt_sigil.draw('rise', u * 400, s.x, s.y + 2, { alpha: 0.55 + 0.45 * u }); }
  }
  drawHazards();
  for (const m of G.embers || []) sheets.fireball.draw('fly', m.t * 1000, m.x, m.y, { flip: m.vx < 0 });
}
// HUD: the lantern in the corner, and in the field a calm label (no clock) or the arena's status
function drawLanternHud() {
  if (!SLICE || !META.story.emberLantern) return;
  const x = 16, y = H - 40, ready = !(G.emberCd > 0);   // above the weapon slots
  sheets.ember_lantern.draw('idle', ready ? G.time * 1000 : 0, x, y, { alpha: ready ? 1 : 0.45 });
  text('Q', x + 8, y + 2, ready ? '#fee761' : '#8b9bb4', 6);
}
function drawFieldHud() {
  if (!fieldOn()) return false;
  const A = G.arena, R = curReg();
  if (A?.kind === 'ring') {
    text('ARENA', W / 2, 2, '#c0cbdc', 6, 'center');
    text(A.phase === 'summon' ? 'SURVIVE ' + fmtTime(Math.max(0, A.left)) : R.state === 'cleared' ? 'CLEARED' : 'THE GUARDIAN', W / 2, 12, '#e43b44', 10, 'center');
  } else if (!gatewayActive()) {
    text(G.begun ? 'THE FIELD' : 'SAFE IN TOWN', W / 2, 4, '#83cec5', 8, 'center');
    if (G.begun) text('NO CLOCK', W / 2, 15, '#8b9bb4', 6, 'center');
  } else return false;
  return true;
}
// the on-screen objective while a ring arena is running, and the gates in the meadow
function fieldObjective() {
  const A = G.arena;
  if (!fieldOn()) return null;
  if (A?.kind === 'ring') return A.phase === 'summon' ? 'SURVIVE THE SUMMONING INSIDE THE RING - THE GUARDIAN COMES NEXT' : 'DEFEAT ' + ETYPES[REGION_DEFS[A.region].bosses[0]].title;
  if (A) return null;
  if (G.regionKey === 'meadow' && kingFallen() && !META.story.emberLantern) return 'THE KING HAS FALLEN - THE SUNKEN CRYPT\'S SEAL IS BROKEN';
  if (G.regionKey === 'meadow' && META.story.emberLantern && META.story.woodsLead && !trailOpen()) return 'BURN THE THORNS ON THE FALLEN OAK TRAIL (Q)';   // only once the gate behind them will open
  return null;
}
