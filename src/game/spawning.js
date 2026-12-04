// ------------------------------------------------------------ spawning
function spawnEnemy(type, x, y) {
  const d = ETYPES[type], mins = enemyMinutes(), S = REGION_DEFS[G.regionKey], night = curReg().night;
  if (!d.fly && !d.boss && solidAt(x, y + 3)) ({ x, y } = reachSpot(x, y, compAt(G.player.x, G.player.y + 3)));   // a walker never starts with its feet in a tree (the King's spores fly out of him wherever he stands)
  const e = { id: G.nextId++, type, x, y, near: 1e9, noGain: 0, blockAgo: 99, detour: 0, blocked: false, hp: Math.ceil(d.hp * (1 + Math.min(mins, 14) * 0.4) * S.hpMul * (night ? 1.5 : 1)), maxHp: 0,
    speed: d.speed * (1 + Math.min(0.5, mins * 0.06)) * (night ? 1.2 : 1), dmg: d.dmg + (mins > 5 ? 1 : 0) + (night ? 1 : 0), r: d.r,
    region: G.regionKey, at: rnd(0, 1000), flash: 0, kx: 0, ky: 0, flip: false, wob: rnd(0, 6.28), charge: 0, vx: 0, vy: 0,
    hits: {}, slow: 0, burn: 0, burnT: 0, burnDmg: 0, cd1: rnd(2, 5), cd2: rnd(6, 10), tele: 0, side: Math.random() < 0.5 ? 1 : -1 };
  e.maxHp = e.hp; G.enemies.push(e); return e;
}
// Where a beast appears: just off-screen, never in the Ward, and for walkers on ground they can actually come at the
// hero from: the same walkable region, with a straight approach that meets no tree when one can be found in twelve
// tries (otherwise the first reachable spot). `prefer` is a first candidate to try before random sides (relocation).
function spawnSpot(fly, prefer) {
  const p = G.player, pc = compAt(p.x, p.y + 4), m = 24;
  let best = null, last = null;
  for (let t = 0; t < 12; t++) {
    let x, y;
    if (prefer && t === 0) { x = prefer.x; y = prefer.y; }
    else {
      const side = Math.random();
      if (side < 0.25) { x = p.x + rnd(-W / 2, W / 2); y = p.y - H / 2 - m; }
      else if (side < 0.5) { x = p.x + rnd(-W / 2, W / 2); y = p.y + H / 2 + m; }
      else if (side < 0.75) { x = p.x - W / 2 - m; y = p.y + rnd(-H / 2, H / 2); }
      else { x = p.x + W / 2 + m; y = p.y + rnd(-H / 2, H / 2); }
    }
    let f = freeSpot(x, y);
    if (inWard(f.x, f.y)) f = freeSpot(2 * p.x - f.x, 2 * p.y - f.y);      // never inside the Ward
    if (dist(f, p) < 120) { f.x = p.x + (f.x - p.x) * 3; f.y = p.y + (f.y - p.y) * 3; Object.assign(f, freeSpot(f.x, f.y)); }
    last = f;
    if (inWard(f.x, f.y)) continue;
    if (fly) return f;
    if (pc >= 0 && compAt(f.x, f.y + 3) !== pc) continue;      // a pocket or far bank the hero cannot be reached from
    if (clearWalk(f.x, f.y + 3, p.x, p.y + 3)) return f;       // a clear run at the hero
    if (!best) best = f;                                        // reachable, but it will have to work its way round something
  }
  return best || last;
}
function spawnAround(type) { const f = spawnSpot(!!ETYPES[type].fly); return spawnEnemy(type, f.x, f.y); }
// A beast that has fallen far behind or is stuck out of sight comes back into the fight just off-screen: on its own
// side of the hero when that side is reachable, otherwise wherever spawnSpot finds room.
function relocate(e) {
  const p = G.player, dx = e.x - p.x, dy = e.y - p.y, k = Math.min((W / 2 + 24) / (Math.abs(dx) || 1e-9), (H / 2 + 24) / (Math.abs(dy) || 1e-9));
  const f = spawnSpot(!!ETYPES[e.type].fly, k < 1e6 ? { x: p.x + dx * k, y: p.y + dy * k } : null);
  e.x = f.x; e.y = f.y; e.detour = 0; e.near = dist(f, p); e.noGain = 0; e.blockAgo = 99; e.blocked = false;
}
function spawnBoss(type, x, y, enraged) {
  const f = freeSpot(x, y), b = spawnEnemy(type, f.x, f.y), S = REGION_DEFS[G.regionKey], m = Math.min(enemyMinutes(), 20);
  b.hp = b.maxHp = Math.ceil(ETYPES[type].hp * S.hpMul * (S.bossMul || 1) * (1 + m * 0.06) * (enraged ? 1.4 : 1));
  if (enraged) { b.speed *= 1.3; b.dmg += 1; b.enraged = true; }
  b.boss = true; curReg().bossesLeft++; curReg().state = 'awake';
  b.entering = true;
  if (!G.bossIntro) G.bossIntro = { queue: [], t: 0, impact: false };
  G.bossIntro.queue.push(b);
  HUB.near = null;
  return b;
}
const BOSS_ENTRANCES = {
  king_shroomp: { color: '#fee761', line: 'THE SPORE CROWN STIRS', move: 'stomp' },
  ww_hollow_oak_boss: { color: '#63c74d', line: 'THE ROOTS REMEMBER', move: 'roots' },
  grand_spook: { color: '#b55088', line: 'A CHILL BETWEEN WORLDS', move: 'ghost' },
  bone_knight: { color: '#c0cbdc', line: 'THE LAST OATH IS DRAWN', move: 'salute' },
  gravekeeper: { color: '#3e8948', line: 'THE DIGGING STOPS', move: 'stomp' }
};
function updateBossIntro(dt) {
  const intro = G.bossIntro;
  intro.t += dt;
  if (!intro.impact && intro.t >= 1.65) {
    intro.impact = true; SFX.boss();
  }
  if (intro.t < 3.8) return;
  intro.queue.shift().entering = false;
  if (intro.queue.length) { intro.t = 0; intro.impact = false; return; }
  G.bossIntro = null;
  G.shake = 0;
  G.player.inv = Math.max(G.player.inv, 1);
  banner('FIGHT!', '#e43b44');
}
function drawBossEntrance(b, t) {
  const def = BOSS_ENTRANCES[b.type] || { color: '#e43b44', move: 'stomp' };
  const reduced = motionPreference?.matches;
  const rise = clamp((t - .65) / 1, 0, 1), burst = clamp((t - 1.65) / .8, 0, 1);
  const x = Math.round(b.x), y = Math.round(b.y);
  ctx.save();
  ctx.fillStyle = def.color;
  // Pixel rings gather under the crown, then spread out on its signature beat.
  for (let i = 0; i < 28; i++) {
    const a = i * Math.PI * 2 / 28 + (reduced ? 0 : t * .35);
    const r = t < 1.65 ? 34 - rise * 14 : 20 + burst * 48;
    ctx.globalAlpha = t < 1.65 ? .65 : (1 - burst) * .8;
    ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + 12 + Math.sin(a) * r * .4), 2, 2);
  }
  ctx.globalAlpha = 1;
  if (def.move === 'stomp' && burst > 0 && burst < 1) {
    ctx.globalAlpha = 1 - burst;
    for (let i = 0; i < 18; i++) {
      const a = i * Math.PI * 2 / 18;
      const r = reduced ? 25 : 18 + burst * 44;
      ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y + Math.sin(a) * r * .4 - (reduced ? 8 : Math.sin(burst * Math.PI) * 26)), 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  if (def.move === 'roots') for (let i = 0; i < 9; i++) {
    const dx = (i - 4) * 9, h = Math.round((8 + (i % 3) * 6) * rise * (1 - burst * .7));
    ctx.fillStyle = '#743f39'; ctx.fillRect(x + dx, y + 14 - h, 3, h);
    ctx.fillStyle = def.color; ctx.fillRect(x + dx - 2, y + 14 - h, 5, 2);
  }
  let offset = 0, scale = 1, alpha = rise;
  if (!reduced) {
    if (def.move === 'stomp') { offset = -Math.sin(rise * Math.PI) * 42; scale = 1 + Math.sin(burst * Math.PI) * .18; }
    if (def.move === 'roots') offset = (1 - rise) * 24;
    if (def.move === 'ghost') {
      offset = -Math.sin(rise * Math.PI) * 22;
      for (const side of [-1, 1]) sheets[b.type].draw('walk', t * 1000, x + side * (1 - rise) * 48, y - 4 + offset, { alpha: (1 - rise) * .35 });
    }
    if (def.move === 'salute') offset = -Math.sin(rise * Math.PI) * 5;
  }
  sheets[b.type].draw('walk', t * 1000, x, Math.round(y - 4 + offset), { flip: b.flip, scale, alpha: alpha * (ETYPES[b.type].alpha || 1) });
  if (def.move === 'salute' && t > .65 && t < 2.5) {
    const h = Math.round(26 * rise);
    ctx.fillStyle = '#c0cbdc'; ctx.fillRect(x + 18, y - 7 - h, 2, h);
    ctx.fillStyle = '#fee761'; ctx.fillRect(x + 14, y - 9, 10, 2);
  }
  ctx.restore();
}
function wakeBosses(enraged) {
  if (curReg().state !== 'sleep') return;
  if(G.regionKey==='meadow'&&!meadowBossReady()) return;
  if(G.regionKey==='woods'&&(G.map.campState!=='restored'||G.map.lodgeState==='fighting')) return;
  if(fieldOn()&&!enraged){startRingArena();return;}   // the slice: the stone ring is an arena (field.js)
  const S = REGION_DEFS[G.regionKey], p = G.player, st = G.map.stone;
  S.bosses.forEach((t, i) => {
    const a = i / S.bosses.length * Math.PI * 2 + 1;
    if (enraged) spawnBoss(t, p.x + Math.cos(a) * 260, p.y + Math.sin(a) * 200, true);
    else spawnBoss(t, st.x + Math.cos(a) * 60, st.y + 40 + Math.sin(a) * 30, false);
  });
  G.banner = null; G.bannerQ = []; G.shake = 0;
  for (let i = 0; i < 6; i++) spawnAround(pick(S.pool(99)));
}
function updateSpawns(dt) {
  G.ringAsk = false;   // set again below, only while the hero stands at a quiet ring
  if(SLICE)updateField(dt);
  if(gatewayActive()){updateGatewayRitual(dt);return;}
  if(G.map.rooms){updateCrypt(dt);return;}
  const m = (G.time-curReg().enterT) / 60, S = REGION_DEFS[G.regionKey], R = curReg(), M = G.map, p = G.player;
  if (!G.begun) return;
  G.spawnT -= dt;
  const cap = R.night ? 220 : 160;
  if (!fieldOn() && G.spawnT <= 0 && G.enemies.length < cap && !(G.regionKey==='woods'&&(M.campState==='fighting'||M.lodgeState==='fighting'))) {
    G.spawnT = Math.max(0.14, 1.2 - m * 0.13) / (R.night ? 2 : 1);
    const n = 1 + Math.floor(m * 0.7);
    for (let i = 0; i < n; i++) spawnAround(pick(S.pool(m)));
  }
  const dm = M.stone ? Math.hypot(p.x - M.stone.x, p.y - M.stone.y) : 9e9;
  // a guardian already beaten is never walked into: its ring wakes again only when the hero asks at the stone (E, input.js)
  const beaten = fieldOn() && regionClears(G.regionKey) > 0;
  G.ringAsk = beaten && R.state === 'sleep' && dm < 100 && !G.arena && (G.regionKey !== 'meadow' || meadowBossReady()) && (G.regionKey !== 'woods' || (M.campState === 'restored' && M.lodgeState !== 'fighting'));
  if (R.state === 'sleep' && dm < 100 && !beaten) wakeBosses(false);
  if (!fieldOn() && R.state !== 'cleared' && !R.night && (G.regionKey!=='meadow'||meadowBossReady()) && (G.regionKey!=='woods'||M.campState==='restored'&&M.lodgeState!=='fighting')) {
    R.T -= dt;
    if (R.T <= 0) {
      R.T = 0; R.night = true; banner('NIGHT FALLS. '+S.name+' TURNS ON YOU.', '#b55088'); SFX.night(); G.shake = 0.4;
      if (R.state === 'sleep') wakeBosses(true);
      for (const e of G.enemies) if (!e.boss) { e.hp = e.maxHp = Math.ceil(e.hp * 1.5); e.speed *= 1.2; e.dmg++; }
    }
  }
  // beacons: walk up to light one, all three open the vault
  for (const bc of M.beacons) if (!bc.lit && Math.abs(p.x - bc.x) < 20 && Math.abs(p.y - bc.y) < 22) {
    bc.lit = true; bc.d = Object.assign({}, bc.d, { a: 'lit' }); R.beacons++;
    SFX.pickup(); addFx('levelup', 'burst', bc.x, bc.y - 4);
    if (R.beacons >= M.beacons.length && M.runegate && !M.runegate.open) {
      if(G.regionKey==='meadow'){META.story.beacons=true;saveMeta();}
      openGate(M.runegate); banner(M.key==='woods'?'BEACON GATE OPEN. THE ARCHIVE IS ACCESSIBLE.':META.gatewayLegacy?'BEACON GATE OPEN. VAULT TREASURE ACCESSIBLE.':'ALL THREE BEACONS BURN. FAR TO THE SOUTHEAST, AN OLD ARCH STIRS.', '#2ce8f5'); SFX.clear();
    } else banner(`BEACON ${R.beacons} / ${M.beacons.length} LIT`, '#fee761');
  }
  // the ford camp: lighting it unlocks it as a spawn point for good
  if (G.regionKey==='meadow' && M.camp && !META.camps.ford && Math.abs(p.x - M.camp.x) < 20 && Math.abs(p.y - M.camp.y) < 22) {
    META.camps.ford = 1; saveMeta(); SFX.clear();
    banner('THE FORD CAMP IS YOURS. YOU MAY SET OUT FROM HERE.', '#2ce8f5');
  }
  G.nearGate = null;
  for (const g of M.gates) if (Math.abs(p.x - g.x) < 40 && Math.abs(p.y - g.y) < 34) G.nearGate = g;
  G.nearHome = R.state === 'cleared' && dm < 40;
}
// Banners take turns on the message row (hud.js), never painted over each other: the newest speaks at once, and
// one it cut short comes back after it; a queued one gives way after a short read. The same words again only
// keep them up a little longer.
function banner(msg, color) {
  const b = G.banner, q = G.bannerQ || (G.bannerQ = []);
  if (b?.msg === msg) { b.t = 2.8; b.color = color; return; }
  if (q.some(o => o.msg === msg)) return;
  if (b && (b.age || 0) < 1.6) q.unshift(b);
  G.banner = { msg, color, t: 2.8, age: 0 };
  if (q.length > 3) q.pop();
}
function tickBanner(dt) {
  const b = G.banner, q = G.bannerQ || [];
  if (!b) { if (q.length) G.banner = q.shift(); return; }
  b.t -= dt; b.age = (b.age || 0) + dt;
  if (b.t <= 0 || (q.length && b.age >= 1.6)) G.banner = q.shift() || null;
}
