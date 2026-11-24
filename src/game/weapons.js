// Short, bounded world-space trails. Sample in simulation time so pausing,
// repeated renders and different refresh rates cannot grow or animate them.
const WEAPON_TRAILS = {
  fireball: ['#a22633', '#f77622', '#fee761'],
  boomerang: ['#743f39', '#feae34', '#fee761'], axe: ['#3a4466', '#8b9bb4', '#c0cbdc'],
  hammer: ['#3a4466', '#8b9bb4', '#ffffff'], orb: ['#68386c', '#c98ee6', '#ffffff'],
};
function shoot(type, x, y, vx, vy, dmg, extra = {}) {
  const pr = Object.assign({ type, x, y, vx, vy, dmg, t: 0, hits: {}, life: 3, source: combatSource(WEAPONS[type] ? 'weapon:' + type : 'unattributed'), elem: (WEAPONS[type] && WEAPONS[type].elem) || 'steel' }, extra);
  if (WEAPON_TRAILS[type]) { pr.trail = [{ x, y }]; pr.trailT = 0; }
  G.projectiles.push(pr); return pr;
}
// One pose drives both the sword and its swept collision. Lock the aim at
// release, but keep the hand attached while walking. Times are in seconds.
const SWORD = { windup: 0.055, end: 0.225, duration: 0.34, halfArc: 1.15, reach: 20 };
function swordAimAngle() {
  const p = G.player;
  const target = manualSwordAim
    ? (aimPointer && { x: aimPointer.x + aimCamera.x, y: aimPointer.y + aimCamera.y })
    : nearestEnemies(1)[0];
  if (!target || Math.hypot(target.x - p.x, target.y - p.y) < 1) return Math.atan2(p.face.y, p.face.x);
  return Math.atan2(target.y - p.y, target.x - p.x);
}
function aimSword(pr) {
  pr.rot = swordAimAngle();
  pr.swingDir = (Math.cos(pr.rot) < 0 ? -1 : 1) * pr.cutDirection;
  pr.follow = { dx: Math.cos(pr.rot) * 5, dy: 3 + Math.sin(pr.rot) * 4 };
}
function swordAngle(pr, t) {
  const u = clamp((t - SWORD.windup) / (SWORD.end - SWORD.windup), 0, 1);
  const sweep = u * u * (3 - 2 * u);
  const wind = t < SWORD.windup ? 0.15 * (1 - t / SWORD.windup) : 0;
  const settle = t > SWORD.end ? 0.12 * clamp((t - SWORD.end) / (SWORD.duration - SWORD.end), 0, 1) : 0;
  return pr.rot + pr.swingDir * (-SWORD.halfArc + 2 * SWORD.halfArc * sweep + wind - settle);
}
function swingSword(angle, dmg, scale, delay = 0, swingDir = 1, rank = 1, speed = 1) {
  const follow = { dx: Math.cos(angle) * 5, dy: 3 + Math.sin(angle) * 4 };
  return shoot('slash', G.player.x + follow.dx, G.player.y + follow.dy, 0, 0, dmg,
    { rot: angle, life: SWORD.duration / speed, scale, delay, swingDir, rank, speed, follow });
}
function swordHits(pr, e, dt) {
  const from = Math.max(SWORD.windup, pr.t - dt), to = Math.min(SWORD.end, pr.t);
  if (to <= from) return false; // Wind-up and recovery never deal damage.
  const dx = e.x - pr.x, dy = e.y - pr.y, d = Math.hypot(dx, dy);
  const reach = SWORD.reach * pr.scale;
  if (d > reach + e.r) return false;
  const a = swordAngle(pr, from), b = swordAngle(pr, to), mid = (a + b) / 2;
  const delta = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - mid), Math.cos(Math.atan2(dy, dx) - mid)));
  if (delta <= Math.abs(b - a) / 2) return true;
  // Circle against each end of this frame's swept sector, including the tip.
  return [a, b].some(angle => {
    const along = clamp(dx * Math.cos(angle) + dy * Math.sin(angle), 0, reach);
    return Math.hypot(dx - along * Math.cos(angle), dy - along * Math.sin(angle)) <= e.r;
  });
}
// weapon level helpers: G.weapons[k] is 1..5, or 6 once evolved (Lv 5 stats times the EVOS multipliers)
const wEvo = k => G.weapons[k] >= 6 ? EVOS[k] : null;
const wLv = k => Math.min(4, G.weapons[k] - 1);
function orbit(key, radius, angSpeed, kb, store) {
  const p = G.player, lv = wLv(key), ev = wEvo(key), n = WEAPONS[key].count[lv] + G.mods.amount + (ev && ev.count || 0), dmg = Math.max(1, Math.round(WEAPONS[key].dmg[lv] * G.mods.dmg * (ev ? ev.dmg : 1)));
  const arr = G[store] || (G[store] = []), rr = radius * G.mods.area * (ev && ev.radius || 1), sp = angSpeed * (ev && ev.spin || 1), kbb = kb * (ev && ev.kb || 1);
  for (let i = 0; i < n; i++) {
    const a = G.orbitA * sp + i * Math.PI * 2 / n, sx = p.x + Math.cos(a) * rr, sy = p.y + Math.sin(a) * rr;
    arr[i] = { x: sx, y: sy };
    for (const e of G.enemies) {
      if (e.dead || Math.abs(e.x - sx) > 10 || Math.abs(e.y - sy) > 10) continue;
      const k = key + i;
      if (e.hits[k] == null || G.time - e.hits[k] > 0.4) { e.hits[k] = G.time; damageEnemy(e, dmg, Math.cos(a) * kbb, Math.sin(a) * kbb, WEAPONS[key].elem || 'steel', false, combatSource('weapon:' + key)); }
    }
  }
  arr.length = n;
}
function updateWeapons(dt) {
  const p = G.player;
  for (const k in G.weapons) {
    const lv = wLv(k), wd = WEAPONS[k], ev = wEvo(k);
    if (k === 'star' || k === 'holy_book') continue;
    G.cds[k] = (G.cds[k] || 0) - dt * 1000;
    if (G.cds[k] > 0) continue;
    const cnt = (wd.count ? wd.count[lv] + G.mods.amount : 1) + (ev && ev.count || 0), targets = nearestEnemies(cnt);
    if (!['slash', 'bomb', 'boomerang', 'axe', 'hammer', 'whip'].includes(k) && targets.length === 0) { G.cds[k] = 200; continue; }
    G.cds[k] = wd.cd[lv] * G.mods.cd * (ev && ev.cd || 1); const dmg = Math.max(1, Math.round(wd.dmg[lv] * G.mods.dmg * (ev ? ev.dmg : 1))), area = G.mods.area * (ev && ev.area || 1);
    if (k === 'slash') {
      // Cut at the nearest beast; with nobody close, cut where the hero faces. The sweep always
      // falls top to bottom, so it mirrors when the target is on the left.
      const a = swordAimAngle();
      const dir = Math.cos(a) < 0 ? -1 : 1;
      const scale = (lv >= 4 ? 1.35 : lv >= 2 ? 1.15 : 1) * area, rank = G.weapons[k];
      // Fit the entire combo inside the cooldown, even with haste upgrades.
      // The returning cut starts after the first finishes: one held sword.
      const speed = Math.max(1, SWORD.duration * (lv >= 3 ? 2 : 1) / (G.cds[k] / 1000 * 0.9));
      swingSword(a, dmg, scale, 0, dir, rank, speed).cutDirection = 1;
      if (lv >= 3) swingSword(a, dmg, scale, SWORD.duration / speed, -dir, rank, speed).cutDirection = -1;
      SFX.shoot();
    } else if (k === 'whip') {
      const dir = p.flip ? -1 : 1, sc = (lv >= 4 ? 1.3 : lv >= 1 ? 1.15 : 1) * area;
      shoot('whip', p.x + dir * 20 * sc, p.y - 2, 0, 0, dmg, { life: 0.2, flip: dir < 0, scale: sc, box: { w: 34 * sc, h: 12 * sc }, follow: { dx: dir * 20 * sc, dy: -2 } });
      if (lv >= 2 || ev) shoot('whip', p.x - dir * 20 * sc, p.y - 2, 0, 0, dmg, { life: 0.2, flip: dir > 0, scale: sc, box: { w: 34 * sc, h: 12 * sc }, follow: { dx: -dir * 20 * sc, dy: -2 }, delay: 0.1 });
      SFX.shoot();
    } else if (k === 'fireball') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x); shoot('fireball', p.x, p.y, Math.cos(a) * 170, Math.sin(a) * 170, dmg, { rot: a, pierce: lv >= 3 || !!ev, boom: ev ? ev.boom * area : 0 }); }
      SFX.shoot();
    } else if (k === 'ice_shard') {
      for (let i = 0; i < cnt; i++) {
        const e = targets[i % targets.length], a = Math.atan2(e.y - p.y, e.x - p.x);
        const reach = Math.min(150, dist(e, p)), flight = 0.55;
        shoot('ice_shard', p.x, p.y, 0, 0, dmg, { startX: p.x, startY: p.y,
          endX: p.x + Math.cos(a) * reach, endY: p.y + Math.sin(a) * reach,
          flight, bloomAt: 0.8, life: 0.8, aoe: wd.radius[lv] * area, slow: ev ? ev.slow : wd.slow[lv] });
      }
      SFX.shoot();
    } else if (k === 'boomerang') {
      for (let i = 0; i < cnt; i++) {
        const tgt = targets[i % Math.max(1, targets.length)];
        const a = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : Math.atan2(p.face.y, p.face.x) + i * 0.8;
        shoot('boomerang', p.x, p.y, Math.cos(a) * 190, Math.sin(a) * 190, dmg, { life: ev ? ev.life : 6, pierce: true, hitCd: 0.35, ret: false, out: ev ? 1.3 : 0.55 });
      }
      SFX.shoot();
    } else if (k === 'hammer') {
      for (let i = 0; i < cnt; i++) {
        const a = Math.atan2(p.face.y, p.face.x) + [0, Math.PI, Math.PI / 2, -Math.PI / 2][i % 4];
        shoot('hammer', p.x, p.y - 4, Math.cos(a) * 150, Math.sin(a) * 150, dmg, { life: 1.4, pierce: true, kb: 180 * (ev ? ev.kb : 1), hitCd: 0.6 });
      }
      SFX.shoot();
    } else if (k === 'lightning') {
      for (const e of targets) { shoot('lightning', e.x, e.y - 10, 0, 0, dmg, { life: 0.21, aoe: 16 * area }); }
      G.shake = Math.max(G.shake, 0.12); beep(1200, 0.12, 'square', 0.04, -900);
    } else if (k === 'axe') {
      for (let i = 0; i < cnt; i++) {
        const dir = (i % 2 === 0 ? 1 : -1) * (p.face.x >= 0 ? 1 : -1);
        shoot('axe', p.x, p.y - 6, dir * rnd(35, 70) * (1 + Math.floor(i / 2) * 0.4), -rnd(200, 240), dmg, { life: 2.2, pierce: true, grav: 420 });
      }
      SFX.shoot();
    } else if (k === 'bomb') {
      shoot('bomb', p.x, p.y + 2, 0, 0, dmg, { life: 1.1, fuse: true, aoe: (lv >= 4 ? 46 : 36) * area, cluster: ev ? ev.cluster : 0 });
    } else if (k === 'orb') {
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x) + rnd(-1, 1); shoot('orb', p.x, p.y, Math.cos(a) * 90, Math.sin(a) * 90, dmg, { life: ev ? ev.life : 4, pierce: true, hitCd: 0.5, home: e, pull: ev ? ev.pull : 0 }); }
      SFX.shoot();
    }
  }
  G.orbitA += dt;
  if (G.weapons.star) orbit('star', 32, 3.2, 40, 'starPos'); else G.starPos = null;
  if (G.weapons.holy_book) orbit('holy_book', 54, 2.1, 110, 'bookPos'); else G.bookPos = null;
}
function updateProjectiles(dt) {
  const p = G.player;
  for (const pr of G.projectiles) {
    if (pr.type === 'slash' && pr.cutDirection && pr.t < SWORD.windup) aimSword(pr);
    if (pr.delay > 0) { pr.delay -= dt; if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; } continue; }
    pr.t += dt * (pr.type === 'slash' ? pr.speed : 1); pr.life -= dt;
    if (pr.type === 'ice_shard') {
      // Land at the aim point, grow briefly, then hit once. No contact damage.
      const u = clamp(pr.t / pr.flight, 0, 1), travel = 1 - (1 - u) * (1 - u);
      pr.x = pr.startX + (pr.endX - pr.startX) * travel;
      pr.y = pr.startY + (pr.endY - pr.startY) * travel;
      if (pr.life <= 0) {
        for (const e of G.enemies) if (!e.dead && !e.entering && dist(e, pr) < pr.aoe + e.r) {
          trackCombatSlow(e, pr.slow, pr.source); e.slow = Math.max(e.slow || 0, pr.slow);
          damageEnemy(e, pr.dmg, 0, 0, pr.elem, false, pr.source);
        }
        addFx('ice_bloom', 'burst', pr.x, pr.y, { radius: pr.aoe });
        beep(850, 0.16, 'triangle', 0.035, -550);
      }
      continue;
    }
    if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; }
    if (pr.grav) pr.vy += pr.grav * dt;
    if (pr.home && !pr.home.dead) {
      const a = Math.atan2(pr.home.y - pr.y, pr.home.x - pr.x), sp = Math.hypot(pr.vx, pr.vy), ca = Math.atan2(pr.vy, pr.vx);
      let d = a - ca; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      const na = ca + clamp(d, -4 * dt, 4 * dt); pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
    } else if (pr.home && pr.home.dead) { const n = nearestEnemies(1); pr.home = n[0] || null; }
    if (pr.pull) for (const e of G.enemies) { if (e.dead || e.boss) continue; const dd = dist(e, pr); if (dd < pr.pull && dd > 2) { e.kx += (pr.x - e.x) / dd * 140 * dt * 8; e.ky += (pr.y - e.y) / dd * 140 * dt * 8; if(dt>0)recordCombatUtility(pr.source, 'pulls'); } }   // Gravity Orb
    if (pr.type === 'boomerang') {
      if (!pr.ret && pr.t > pr.out) pr.ret = true;
      if (pr.ret) {
        const a = Math.atan2(p.y - pr.y, p.x - pr.x); pr.vx += Math.cos(a) * 700 * dt; pr.vy += Math.sin(a) * 700 * dt;
        const sp = Math.hypot(pr.vx, pr.vy); if (sp > 230) { pr.vx *= 230 / sp; pr.vy *= 230 / sp; }
        if (pr.t > pr.out + 0.35 && dist(pr, p) < 12) {
          pr.life = 0;
          addFx('hit', 'hit', p.x, p.y - 3, { scale: 0.5, alpha: 0.65 });
        }
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.trail) {
      pr.trailT += dt;
      if (pr.trailT >= 1 / 30) {
        pr.trailT %= 1 / 30;
        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 6) pr.trail.shift();
      }
    }
    if (pr.fuse) { if (pr.life <= 0) explode(pr.x, pr.y, pr.dmg, pr.aoe, false, pr.elem, pr.cluster, pr.source); continue; }
    if (pr.type === 'lightning') { if (pr.t < dt * 1.5) { for (const e of G.enemies) if (!e.dead && dist(e, { x: pr.x, y: pr.y + 10 }) < pr.aoe) damageEnemy(e, pr.dmg, 0, 0, pr.elem, false, pr.source); } continue; }
    const rr = (pr.type === 'orb' ? 6 : 9) * G.mods.area;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (pr.hits[e.id] != null && (!pr.hitCd || G.time - pr.hits[e.id] < pr.hitCd)) continue;
      if (pr.type === 'slash') { if (!swordHits(pr, e, dt * pr.speed)) continue; }
      else if (pr.box) { if (Math.abs(e.x - pr.x) > pr.box.w / 2 + e.r || Math.abs(e.y - pr.y) > pr.box.h / 2 + e.r) continue; }
      else if (Math.abs(e.x - pr.x) > rr + e.r || Math.abs(e.y - pr.y) > rr + e.r) continue;
      pr.hits[e.id] = G.time;
      const kb = pr.kb || (pr.type === 'slash' || pr.type === 'whip' ? 90 : 40), a = Math.atan2(e.y - p.y, e.x - p.x);
      damageEnemy(e, pr.dmg, Math.cos(a) * kb, Math.sin(a) * kb, pr.elem, false, pr.source);
      if (WEAPONS[pr.type] && WEAPONS[pr.type].melee) interruptEnemy(e, pr.source);
      if (pr.slow) { trackCombatSlow(e, pr.slow, pr.source); e.slow = Math.max(e.slow, pr.slow); }
      if (pr.boom) explode(pr.x, pr.y, Math.max(1, Math.round(pr.dmg * 0.6)), pr.boom, true, 'fire', 0, combatChannel(pr.source, 'explosion'));   // Inferno
      if (!pr.pierce && !pr.box && pr.type !== 'slash') { pr.life = 0; break; }
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0 || pr.delay > 0);
}
function explode(x, y, dmg, r, quiet, elem = 'fire', cluster = 0, source = null) {
  addFx('explosion', 'boom', x, y); if (!quiet) { G.shake = Math.max(G.shake, 0.3); SFX.boom(); }
  for (const e of G.enemies) if (!e.dead && dist(e, { x, y }) < r + e.r) { const a = Math.atan2(e.y - y, e.x - x); damageEnemy(e, dmg, Math.cos(a) * 120, Math.sin(a) * 120, elem, false, source); }
  for (let i = 0; i < cluster; i++) shoot('bomb', x + rnd(-30, 30), y + rnd(-22, 22), 0, 0, Math.max(1, Math.round(dmg * 0.5)), { life: 0.45 + i * 0.12, fuse: true, aoe: r * 0.65, elem: 'fire', source: combatChannel(source, 'childExplosion') });   // Cluster Bomb
}
function hurtPlayer(dmg, fromX, fromY) {
  if (G.bossIntro) return;
  const p = G.player; if (p.inv > 0) return;
  if (rollDodges()) { if (SLICE) oathRiposte(); return; }
  if (G.mods.guardCd && p.guard <= 0) { recordCombatUtility(combatSource('hero:' + G.heroKey), 'guards'); p.guard = G.mods.guardCd; p.inv = 0.6; addText('GUARD!', p.x, p.y - 16, '#2ce8f5'); addFx('levelup', 'burst', p.x, p.y, { follow: true }); SFX.guard(); return; }
  p.hp -= dmg; p.inv = 0.8; p.anim = 'hurt'; p.at = 0; G.shake = 0.2; SFX.hurt();
  hurtGatewayCandle();
  if (G.mods.quickstep) { p.haste = G.mods.quickstep; recordCombatUtility(combatSource('hero:' + G.heroKey), 'quicksteps'); }
  if (fromX != null) { const dx = p.x - fromX, dy = p.y - fromY, dd = Math.hypot(dx, dy) || 1; const nx = p.x + dx / dd * 10, ny = p.y + dy / dd * 10; if (!footBlocked(nx, ny)) { p.x = nx; p.y = ny; } }
  if (p.hp <= 0) {
    if (G.mods.revives > 0) {   // shrine revive: back on your feet once, enemies thrown back
      G.mods.revives--; G.revivesUsed = (G.revivesUsed || 0) + 1; p.hp = p.maxHp; p.inv = 2.5; G.shake = 0.5; banner('REVIVED!', '#63c74d'); SFX.levelup();
      addFx('levelup', 'burst', p.x, p.y, { follow: true }); addFx('explosion', 'boom', p.x, p.y);
      for (const o of G.enemies) { const od = dist(o, p) || 1; if (od < 90 && !o.boss) { o.kx += (o.x - p.x) / od * 260; o.ky += (o.y - p.y) / od * 260; } }
    } else { p.hp = 0; gameOver(); addFx('poof', 'poof', p.x, p.y); }
  }
}

