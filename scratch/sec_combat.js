// ------------------------------------------------------------ combat
function addFx(sheet, anim, x, y, o = {}) { G.fx.push(Object.assign({ sheet, anim, x, y, t: 0 }, o)); }
function addText(str, x, y, color = '#fee761') { G.texts.push({ str, x, y, t: 0, color }); }
// `quiet` = a burn tick or an arc: no sound, no spark, small text. Resonance (two weapons of one element) adds crits
// (steel), burning (fire), arcs (shock) and slows (frost) here; holy heals in killEnemy.
function damageEnemy(e, dmg, kx = 0, ky = 0, elem = 'steel', quiet = false) {
  if (e.dead) return;
  const d = ETYPES[e.type], res = (d.tank ? 0.3 : 1) * G.mods.kb, mul = elemMul(e.type, elem), b = beast(e.type);
  let crit = false;
  if (mul !== 1) { dmg = Math.max(1, Math.round(dmg * mul)); if (!b.known[elem]) { b.known[elem] = 1; addText(mul > 1 ? `WEAK TO ${ELEMENTS[elem].name}!` : `RESISTS ${ELEMENTS[elem].name}`, e.x, e.y - 20, ELEMENTS[elem].color); } }
  if (!quiet && G.res.steel && elem === 'steel' && Math.random() < 0.12) { dmg *= 2; crit = true; }
  if (!quiet && G.res.fire && elem === 'fire') { e.burn = 2; e.burnDmg = Math.max(1, Math.round(dmg * 0.2)); }
  if (!quiet && G.res.frost && elem === 'frost') e.slow = Math.max(e.slow, 1);
  b.met = 1;
  e.hp -= dmg; e.flash = 0.08; e.kx += kx * res; e.ky += ky * res;
  if (quiet) addText(String(dmg), e.x + rnd(-4, 4), e.y - 8, elem === 'fire' ? '#f77622' : '#fee761');
  else {
    addText(String(dmg) + (mul > 1 ? '!' : '') + (crit ? ' CRIT' : ''), e.x + rnd(-4, 4), e.y - 10, crit ? '#ffffff' : mul > 1 ? ELEMENTS[elem].color : mul < 1 ? '#8b9bb4' : dmg >= 10 ? '#f77622' : '#fee761');
    addFx('hit', 'hit', e.x + rnd(-3, 3), e.y + rnd(-3, 3));
    SFX.hit();
    if (G.res.shock && elem === 'shock' && Math.random() < 0.2) {
      let best = null, bd = 48;
      for (const o of G.enemies) { if (o === e || o.dead) continue; const od = dist(o, e); if (od < bd) { bd = od; best = o; } }
      if (best) { addFx('lightning', 'strike', best.x, best.y - 10); damageEnemy(best, Math.max(1, Math.round(dmg * 0.6)), 0, 0, 'shock', true); }
    }
  }
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  const d = ETYPES[e.type]; G.kills++; e.dead = true; beast(e.type).kills++;
  addFx('poof', 'poof', e.x, e.y); SFX.kill();
  if (G.res.holy && ++G.holyKills >= 25) { G.holyKills = 0; const p = G.player; if (p.hp < p.maxHp) { p.hp++; addText('+HP', p.x, p.y - 14, '#ffffff'); } }
  if (e.boss) {
    const R = G.reg[e.region]; R.bossesLeft--; G.shake = 0.5; addFx('explosion', 'boom', e.x, e.y);
    for (let i = 0; i < 6; i++) dropGem(e.x + rnd(-14, 14), e.y + rnd(-10, 10), 'gem_red', 10);
    for (let i = 0; i < 8; i++) G.pickups.push({ kind: 'acorn', x: e.x + rnd(-20, 20), y: e.y + rnd(-14, 14), t: 0 });
    if (R.bossesLeft <= 0) {   // region cleared: dawn breaks there, and the way home opens in a moment
      R.state = 'cleared'; R.night = false; R.clearT = G.time; G.cleared.push(e.region);
      banner(G.risk ? 'QUEST COMPLETE! DAWN BREAKS.' : 'QUEST COMPLETE!', '#fee761'); G.choiceAt = G.time + 2.2;
    } else banner(`${ETYPES[e.type].title} FALLS! ${R.bossesLeft} LEFT`, '#fee761');
  } else {
    const v = d.xp, kind = v >= 10 ? 'gem_red' : v >= 3 ? 'gem_green' : 'gem_blue';
    dropGem(e.x, e.y, kind, v);
    const r = Math.random(), lk = G.mods.luck;
    if (r < 0.012 + lk) G.pickups.push({ kind: 'heart', x: e.x, y: e.y, t: 0 });
    else if (r < 0.04 + 2 * lk) G.pickups.push({ kind: 'coin', x: e.x, y: e.y, t: 0 });
    else if (r < 0.045 + 2 * lk) G.pickups.push({ kind: 'magnet', x: e.x, y: e.y, t: 0 });
    else if (r < 0.049 + lk) G.pickups.push({ kind: 'clock', x: e.x, y: e.y, t: 0 });
    else if (r < 0.055 + lk) G.pickups.push({ kind: 'bomb_crate', x: e.x, y: e.y, t: 0 });
    else if (r < 0.095 + 4 * lk) G.pickups.push({ kind: 'acorn', x: e.x, y: e.y, t: 0 });
    if (G.mods.hex && Math.random() < G.mods.hex) explode(e.x, e.y, Math.max(2, Math.round(4 * G.mods.dmg)), 24, true, 'fire');
  }
}
function dropGem(x, y, kind, v) { G.pickups.push({ kind, x: x + rnd(-3, 3), y: y + rnd(-3, 3), v, t: 0, pull: false }); }
function nearestEnemies(n, maxD = 260) {
  const p = G.player;
  return G.enemies.filter(e => !e.dead && dist(e, p) < maxD).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, n);
}
function shoot(type, x, y, vx, vy, dmg, extra = {}) { const pr = Object.assign({ type, x, y, vx, vy, dmg, t: 0, hits: {}, life: 3, elem: (WEAPONS[type] && WEAPONS[type].elem) || 'steel' }, extra); G.projectiles.push(pr); return pr; }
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
      if (e.hits[k] == null || G.time - e.hits[k] > 0.4) { e.hits[k] = G.time; damageEnemy(e, dmg, Math.cos(a) * kbb, Math.sin(a) * kbb, WEAPONS[key].elem || 'steel'); }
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
      const f = p.face, a = Math.atan2(f.y, f.x);
      shoot('slash', p.x + f.x * 14, p.y + f.y * 14, 0, 0, dmg, { rot: a, life: 0.21, scale: (lv >= 4 ? 1.35 : lv >= 2 ? 1.15 : 1) * area, follow: { dx: f.x * 14, dy: f.y * 14 } });
      if (lv >= 3) shoot('slash', p.x - f.x * 14, p.y - f.y * 14, 0, 0, dmg, { rot: a + Math.PI, life: 0.21, scale: (lv >= 4 ? 1.35 : 1.15) * area, follow: { dx: -f.x * 14, dy: -f.y * 14 }, delay: 0.1 });
      if (ev) shoot('slash', p.x + f.x * 22, p.y + f.y * 22, 0, 0, dmg * 2, { rot: a, life: 0.24, scale: 2.2 * area, follow: { dx: f.x * 22, dy: f.y * 22 }, delay: 0.22 });   // Comet Blade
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
      for (const e of targets) { const a = Math.atan2(e.y - p.y, e.x - p.x); shoot('ice_shard', p.x, p.y, Math.cos(a) * 210, Math.sin(a) * 210, dmg, { rot: a, pierce: true, slow: ev ? ev.slow : lv >= 3 ? 2.6 : 1.8, life: 1.4 }); }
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
    if (pr.delay > 0) { pr.delay -= dt; if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; } continue; }
    pr.t += dt; pr.life -= dt;
    if (pr.follow) { pr.x = p.x + pr.follow.dx; pr.y = p.y + pr.follow.dy; }
    if (pr.grav) pr.vy += pr.grav * dt;
    if (pr.home && !pr.home.dead) {
      const a = Math.atan2(pr.home.y - pr.y, pr.home.x - pr.x), sp = Math.hypot(pr.vx, pr.vy), ca = Math.atan2(pr.vy, pr.vx);
      let d = a - ca; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283;
      const na = ca + clamp(d, -4 * dt, 4 * dt); pr.vx = Math.cos(na) * sp; pr.vy = Math.sin(na) * sp;
    } else if (pr.home && pr.home.dead) { const n = nearestEnemies(1); pr.home = n[0] || null; }
    if (pr.pull) for (const e of G.enemies) { if (e.dead || e.boss) continue; const dd = dist(e, pr); if (dd < pr.pull && dd > 2) { e.kx += (pr.x - e.x) / dd * 140 * dt * 8; e.ky += (pr.y - e.y) / dd * 140 * dt * 8; } }   // Gravity Orb
    if (pr.type === 'boomerang') {
      if (!pr.ret && pr.t > pr.out) pr.ret = true;
      if (pr.ret) {
        const a = Math.atan2(p.y - pr.y, p.x - pr.x); pr.vx += Math.cos(a) * 700 * dt; pr.vy += Math.sin(a) * 700 * dt;
        const sp = Math.hypot(pr.vx, pr.vy); if (sp > 230) { pr.vx *= 230 / sp; pr.vy *= 230 / sp; }
        if (pr.t > pr.out + 0.35 && dist(pr, p) < 12) pr.life = 0;
      }
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt;
    if (pr.fuse) { if (pr.life <= 0) explode(pr.x, pr.y, pr.dmg, pr.aoe, false, pr.elem, pr.cluster); continue; }
    if (pr.type === 'lightning') { if (pr.t < dt * 1.5) { for (const e of G.enemies) if (!e.dead && dist(e, { x: pr.x, y: pr.y + 10 }) < pr.aoe) damageEnemy(e, pr.dmg, 0, 0, pr.elem); } continue; }
    const rr = pr.type === 'slash' ? 14 * (pr.scale || 1) : (pr.type === 'orb' ? 6 : 9) * G.mods.area;
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (pr.hits[e.id] != null && (!pr.hitCd || G.time - pr.hits[e.id] < pr.hitCd)) continue;
      if (pr.box) { if (Math.abs(e.x - pr.x) > pr.box.w / 2 + e.r || Math.abs(e.y - pr.y) > pr.box.h / 2 + e.r) continue; }
      else if (Math.abs(e.x - pr.x) > rr + e.r || Math.abs(e.y - pr.y) > rr + e.r) continue;
      pr.hits[e.id] = G.time;
      const kb = pr.kb || (pr.type === 'slash' || pr.type === 'whip' ? 90 : 40), a = Math.atan2(e.y - p.y, e.x - p.x);
      damageEnemy(e, pr.dmg, Math.cos(a) * kb, Math.sin(a) * kb, pr.elem);
      if (pr.slow) e.slow = Math.max(e.slow, pr.slow);
      if (pr.boom) explode(pr.x, pr.y, Math.max(1, Math.round(pr.dmg * 0.6)), pr.boom, true, 'fire');   // Inferno
      if (!pr.pierce && !pr.box && pr.type !== 'slash') { pr.life = 0; break; }
    }
  }
  G.projectiles = G.projectiles.filter(pr => pr.life > 0 || pr.delay > 0);
}
function explode(x, y, dmg, r, quiet, elem = 'fire', cluster = 0) {
  addFx('explosion', 'boom', x, y); if (!quiet) { G.shake = Math.max(G.shake, 0.3); SFX.boom(); }
  for (const e of G.enemies) if (!e.dead && dist(e, { x, y }) < r + e.r) { const a = Math.atan2(e.y - y, e.x - x); damageEnemy(e, dmg, Math.cos(a) * 120, Math.sin(a) * 120, elem); }
  for (let i = 0; i < cluster; i++) shoot('bomb', x + rnd(-30, 30), y + rnd(-22, 22), 0, 0, Math.max(1, Math.round(dmg * 0.5)), { life: 0.45 + i * 0.12, fuse: true, aoe: r * 0.65, elem: 'fire' });   // Cluster Bomb
}
function hurtPlayer(dmg, fromX, fromY) {
  const p = G.player; if (p.inv > 0) return;
  if (G.mods.guardCd && p.guard <= 0) { p.guard = G.mods.guardCd; p.inv = 0.6; addText('GUARD!', p.x, p.y - 16, '#2ce8f5'); addFx('levelup', 'burst', p.x, p.y, { follow: true }); SFX.guard(); return; }
  p.hp -= dmg; p.inv = 0.8; p.anim = 'hurt'; p.at = 0; G.shake = 0.2; SFX.hurt();
  if (G.mods.quickstep) p.haste = G.mods.quickstep;
  if (fromX != null) { const dx = p.x - fromX, dy = p.y - fromY, dd = Math.hypot(dx, dy) || 1; const nx = p.x + dx / dd * 10, ny = p.y + dy / dd * 10; if (!footBlocked(nx, ny)) { p.x = nx; p.y = ny; } }
  if (p.hp <= 0) {
    if (G.mods.revives > 0) {   // shrine revive: back on your feet once, enemies thrown back
      G.mods.revives--; p.hp = p.maxHp; p.inv = 2.5; G.shake = 0.5; banner('REVIVED!', '#63c74d'); SFX.levelup();
      addFx('levelup', 'burst', p.x, p.y, { follow: true }); addFx('explosion', 'boom', p.x, p.y);
      for (const o of G.enemies) { const od = dist(o, p) || 1; if (od < 90 && !o.boss) { o.kx += (o.x - p.x) / od * 260; o.ky += (o.y - p.y) / od * 260; } }
    } else { p.hp = 0; gameOver(); addFx('poof', 'poof', p.x, p.y); }
  }
}

