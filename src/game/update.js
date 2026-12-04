// ------------------------------------------------------------ update
function moveDir() {
  let mx = 0, my = 0;
  if (keys['arrowleft'] || keys['a']) mx -= 1; if (keys['arrowright'] || keys['d']) mx += 1;
  if (keys['arrowup'] || keys['w']) my -= 1; if (keys['arrowdown'] || keys['s']) my += 1;
  if (touch) { const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy); if (d > 6) { mx = dx / Math.max(d, 24); my = dy / Math.max(d, 24); } }
  if (G.bot) { const b = botDir(); mx = b.x; my = b.y; }
  return { mx, my };
}
function botDir() {   // debug autopilot: score 16 headings by predicted clearance, gems, walls and the quest goal
  const p = G.player, M = G.map, b = G.bot, look = 40;
  const near = G.enemies.filter(e => dist(e, p) < 170).map(e => { const d = dist(e, p) || 1; return { x: e.x + (p.x - e.x) / d * e.speed * 0.5, y: e.y + (p.y - e.y) / d * e.speed * 0.5, boss: e.boss }; });
  let gem = null, gd = 120;
  for (const pk of G.pickups) if (pk.kind.startsWith('gem') || pk.kind === 'heart' || pk.kind === 'chest') { const d = dist(pk, p); if (d < gd) { gd = d; gem = pk; } }
  const st = M.stone, goal = (G.time > b.goAt && curReg().state !== 'cleared' && st) ? { x: st.x, y: st.y } : null;
  let best = null, bs = -1e9;
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, dx = Math.cos(a), dy = Math.sin(a), qx = p.x + dx * look, qy = p.y + dy * look;
    let sc = 0, minD = 200;
    for (const e of near) { const d = Math.hypot(e.x - qx, e.y - qy); if (d < minD) minD = d; if (e.boss && d < 60) sc -= 60 - d; }
    sc += Math.min(minD, 90);
    if (footBlocked(qx, qy) || footBlocked(p.x + dx * 12, p.y + dy * 12)) sc -= 200;
    if (inWard(qx, qy)) sc -= 300;
    if (qx < 60 || qx > M.pw - 60 || qy < 60 || qy > M.ph - 60) sc -= 80;
    if (gem) sc += ((gem.x - p.x) * dx + (gem.y - p.y) * dy) / Math.max(1, gd) * 18;
    if (goal) { const d = Math.hypot(goal.x - p.x, goal.y - p.y) || 1; sc += ((goal.x - p.x) * dx + (goal.y - p.y) * dy) / d * 30; }
    if (b.last) sc += (b.last.x * dx + b.last.y * dy) * 10;
    if (near.length && near.length < 10 && p.hp > 2) { const e = near[0]; const d = Math.hypot(e.x - p.x, e.y - p.y) || 1; sc += ((e.x - p.x) * dx + (e.y - p.y) * dy) / d * 14; }
    if (sc > bs) { bs = sc; best = { x: dx, y: dy }; }
  }
  b.last = best || { x: 1, y: 0 }; return b.last;
}
function update(dt) {
  G.frame++;
  if(G.state==='review') return; // Review pages own their animation clock and pause control.
  if (HUB.menu) { HUB.t += dt; return; }
  HUB.t += dt;
  if (G.state === 'clear') { G.clearT += dt; return; }
  if (G.state === 'recall') { updateRecallFlight(dt); return; }
  if (G.state === 'itemget') { G.itemGet.t += dt; return; }
  if (G.state !== 'play') return;
  if (G.landing) { updateRecallLanding(dt); return; }   // the drop into town runs before any first-run prompt
  if (G.waypointTutorial || G.openingThought) return;
  if(G.gatewayThought){G.gatewayThought=false;openKeeper({hero:'violet',menu:'errand',role:'gatewayLead',who:'VIOLET',npc:HEROES.violet.sheet,title:'A FLAME BEFORE THE WOODS'});return;}
  if (G.bossIntro) { updateBossIntro(dt); return; }
  if (updateCryptShift(dt)) return;   // the camera sliding between crypt rooms holds the world still
  updateEnvironment(dt);
  const p = G.player, M = G.map, wasInWard = inWard(G.player.x,G.player.y);
  { const R = curReg(); G.night = R.night; G.questT = R.T; G.bossesUp = R.state !== 'sleep'; }
  if (G.questShow > 0 && hudMessage()?.kind === 'quest') G.questShow = Math.max(0, G.questShow - dt);   // it waits while the row is busy (hud.js)
  // stepping out of the Ward is what begins a run
  if (!G.begun && !inWard(p.x, p.y)) beginRun();
  // Enemy strength and wave size use this clock; safe time in town is not run time.
  if (G.begun && !inWard(p.x,p.y)) G.time += dt;
  // the nearest keeper you could talk to, but only while the Ward is quiet
  HUB.near = null;
  {
    let bd = 22;
    for (const k of M.keepers) { if (!keeperVisible(k) || (!k.field && !inWard(p.x,p.y))) continue; const d = Math.hypot(k.x - p.x, k.y - p.y); if (d < bd) { bd = d; HUB.near = k; } }
  }
  // a changed objective is shown on screen for a few seconds; the map (M) keeps the full list
  { const objective = worldObjective(); if (objective !== G.objectiveShown) { G.objectiveShown = objective; G.questShow = 6; } }
  if (G.choiceAt && G.time >= G.choiceAt) { G.choiceAt = 0; openChoice(false); return; }
  if (G.pendingLevels > 0 && G.time > 0.6) { G.pendingLevels--; levelUp(); return; }   // growth stat
  // movement with terrain collision (slide along walls)
  const { mx: mx0, my: my0 } = moveDir(); let mx = mx0, my = my0;
  let ml = Math.hypot(mx, my);
  if (ml > 1) { mx /= ml; my /= ml; ml = 1; }
  if (updateRoll(dt)) { /* the tumble (roll.js) moved the hero this frame */ }
  else if (ml > 0.01) {
    const sp = p.speed * (p.haste > 0 ? 1.45 : 1), nx = p.x + mx * sp * dt, ny = p.y + my * sp * dt;
    const blocked=(x,y)=>{
      if(inWard(p.x,p.y)&&!inWard(x,y)&&!canAdventure()){
        if(!G.banner||G.banner.t<1)banner(journeyReminder(),'#fee761');
        return true;
      }
      return footBlocked(x,y);
    };
    if (!blocked(nx, p.y)) p.x = nx; if (!blocked(p.x, ny)) p.y = ny;
    p.face = { x: mx / ml, y: my / ml };
    if (Math.abs(mx) > 0.05) p.flip = mx < 0;
    if (p.anim === 'idle') { p.anim = 'walk'; p.at = 0; }
  } else if (p.anim === 'walk') { p.anim = 'idle'; p.at = 0; }
  p.x = clamp(p.x, 24, M.pw - 24); p.y = clamp(p.y, 24, M.ph - 24);
  p.at += dt * 1000; p.inv = Math.max(0, p.inv - dt); p.haste = Math.max(0, p.haste - dt); p.guard = Math.max(0, p.guard - dt);
  if (p.anim === 'hurt' && p.inv < 0.5) { p.anim = ml > 0.01 ? 'walk' : 'idle'; }
  G.freeze = Math.max(0, G.freeze - dt);
  G.gateCooldown=Math.max(0,(G.gateCooldown||0)-dt);
  if(!G.gateCooldown&&ml>0.01)for(const g of M.gates){
    if(Math.abs(p.x-g.x)<20&&Math.abs(p.y-g.y)<24&&travelGate(g))return;
  }
  if(inWard(p.x,p.y)){
    if(G.begun && !wasInWard) { goHome(); return; }
    G.nearGate=null;G.nearHome=false;
    tickBanner(dt);
    G.shake=Math.max(0,G.shake-dt);   // the ward returns before the shared decay below
    return;
  }
  updateSpawns(dt);
  if (G.bossIntro) return;
  advanceCombatStats(dt);
  if (!inWard(p.x, p.y) || G.enemies.length) updateWeapons(dt);
  updateProjectiles(dt);
  updateCuttables(dt);
  if (G.state !== 'play') return;
  // enemies
  const grid = new Map();
  for (const e of G.enemies) { if (e.dead) continue; const k = ((e.x / 16) | 0) + ',' + ((e.y / 16) | 0); let c = grid.get(k); if (!c) { c = []; grid.set(k, c); } c.push(e); }
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = ETYPES[e.type]; e.flash = Math.max(0, e.flash - dt);
    const dx = p.x - e.x, dy = p.y - e.y, dd = Math.hypot(dx, dy) || 1;
    if (G.freeze > 0 && !e.boss) { if (dd < e.r + 5) hurtPlayer(e.dmg, e.x, e.y); continue; }
    e.at += dt * 1000; e.slow = Math.max(0, e.slow - dt);
    if (e.burn > 0) { e.burn -= dt; e.burnT -= dt; if (e.burnT <= 0) { e.burnT = 0.5; damageEnemy(e, e.burnDmg, 0, 0, 'fire', true, e.combatBurnSource); if (e.dead) continue; } }
    recordCombatSlow(e, dt);
    const spd = e.speed * (e.slow > 0 ? 0.5 : 1);
    // a walker heads down the route to the hero (world.js navDir): straight at them over open ground, round whatever
    // stands between otherwise; flyers and bosses cross terrain and keep the bee-line
    const walker = !d.fly && !e.boss, nav = walker && !d.still ? navDir(e) : null;
    const ux = nav ? nav.x : dx / dd, uy = nav ? nav.y : dy / dd;
    if (walker && solidAt(e.x, e.y + 3)) Object.assign(e, reachSpot(e.x, e.y, compAt(p.x, p.y + 3)));   // feet in a wall (something closed on it): step out to open ground
    let vx = ux * spd, vy = uy * spd;
    if (e.pack) ({ vx, vy } = packSteer(e, vx, vy, dd, spd, dt));   // a field pack beast (field.js)
    if (d.still) { vx = vy = 0; }
    // a walker on a detour steps sideways along whatever blocked it instead of pushing into it
    if (nav) e.detour = 0;   // the sidestep is only for a walker with no route to follow
    if (e.detour > 0) { e.detour -= dt; vx = -dy / dd * spd * e.side; vy = dx / dd * spd * e.side; }
    if (d.hop) { const ph = (e.at % 500) / 500; const f = ph < 0.5 ? (d.hopMul || 1.8) : 0.2; vx *= f; vy *= f; }
    if (d.wobble) { e.wob += dt * 6; vx += Math.cos(e.wob) * 30; vy += Math.sin(e.wob * 1.3) * 30; }
    if (d.zigzag) { e.wob += dt * 4; const s = Math.sin(e.wob) * spd * 1.2; vx += -dy / dd * s; vy += dx / dd * s; }
    if (d.charger) {   // spiny: wind up (flash + target ring where the roll ends), lock the aim, then roll
      e.charge -= dt;
      if (e.aim) {
        e.aimT -= dt; vx = vy = 0;
        if (e.aimT <= 0) { e.aim = null; e.charge = 1.3; SFX.shoot(); }
      } else {
        if (e.charge <= 0) {
          if (dd < 220) { e.vx = ux * spd * 2.4; e.vy = uy * spd * 2.4; e.aim = { x: e.x + e.vx * 0.5, y: e.y + e.vy * 0.5 }; e.aimT = 0.5; e.flash = 0.5; e.flip = e.vx < 0; beep(240, 0.1, 'square', 0.03, 260); }
          else { e.charge = 1.3; e.vx = e.vy = 0; }   // out of range: the last roll is over, it does not coast on across the map
        }
        // between rolls it creeps on its last heading; with nothing in range to roll at it walks like any other beast
        // (down the route to the hero, or packSteer's way home) instead of standing where the last roll left it
        if (e.vx || e.vy || dd < 220) { const f = e.charge > 0.8 ? 1 : 0.15; vx = e.vx * f; vy = e.vy * f; }
      }
    }
    if (d.hover) {   // storm cloud: hang above and to the side, then drop a bolt where you stand
      const gx = p.x + e.side * 40, gy = p.y - 46, gd = Math.hypot(gx - e.x, gy - e.y) || 1;
      vx = (gx - e.x) / gd * Math.min(spd, gd * 3); vy = (gy - e.y) / gd * Math.min(spd, gd * 3);
      e.cd1 -= dt;
      if (e.cd1 <= 0 && e.tele <= 0 && dd < 110) { e.tele = 0.7; e.bolt = { x: p.x, y: p.y }; }
      if (e.tele > 0) { e.tele -= dt; vx *= 0.2; vy *= 0.2; if (e.tele <= 0) { e.cd1 = 3.5; G.bolts.push({ x: e.bolt.x, y: e.bolt.y, t: 0, dmg: e.dmg }); addFx('lightning', 'strike', e.bolt.x, e.bolt.y - 10); beep(1200, 0.12, 'square', 0.04, -900); } }
    }
    if (e.boss) bossBrain(e, dt, dx, dy, dd);
    if (e.rush > 0) { e.rush -= dt; vx = e.vx; vy = e.vy; }
    if (e.wind > 0) { e.wind -= dt; vx = vy = 0; }
    // separation (a boss is not shoved by the crowd around it)
    const gx = (e.x / 16) | 0, gy = (e.y / 16) | 0; let sx = 0, sy = 0;
    if (!e.boss) for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const cell = grid.get((gx + ox) + ',' + (gy + oy)); if (!cell) continue;
      for (const o of cell) { if (o === e) continue; const ddx = e.x - o.x, ddy = e.y - o.y, dl = Math.hypot(ddx, ddy) || 0.01, min = e.r + o.r; if (dl < min) { sx += ddx / dl * (min - dl); sy += ddy / dl * (min - dl); } }
    }
    const ox0 = e.x, oy0 = e.y, nx = e.x + (vx + e.kx) * dt + sx * 0.5, ny = e.y + (vy + e.ky) * dt + sy * 0.5;
    if (d.fly || e.boss) { e.x = nx; e.y = ny; }
    else {   // ground enemies walk around terrain: a blocked axis slides along the free one
      const bx = solidAt(nx, e.y + 3), by = solidAt(e.x, ny + 3);
      if (!bx) e.x = nx; if (!by) e.y = ny;
      // Heading into something and getting nowhere (a lone tree dead ahead, a treeline): step sideways along it until
      // the way ahead is open again (at most four seconds before trying head-on once more); blocked while sidestepping
      // (a corner) means turn round.
      const want = Math.hypot(vx, vy) * dt, got = Math.hypot(e.x - ox0, e.y - oy0);
      e.blocked = (bx || by) && want > 0.15 && got < want * 0.3;
      if (e.blocked) { if (e.detour > 0) e.side = -e.side; e.detour = 4; }
      else if (e.detour > 0 && !solidAt(e.x + dx / dd * 10, e.y + dy / dd * 10 + 3)) e.detour = 0;
    }
    e.x = clamp(e.x, 20, M.pw - 20); e.y = clamp(e.y, 20, M.ph - 20);
    if (M.rooms) cryptConfine(e);
    e.kx *= Math.pow(0.02, dt); e.ky *= Math.pow(0.02, dt);
    e.flip = vx < -1 ? true : vx > 1 ? false : e.flip;
    if (dd < e.r + 5 && !e.air) hurtPlayer(e.dmg, e.x, e.y);   // a leaping boss is overhead (boss_patterns.js)
    // Out of sight, no headway on the hero for three seconds and still running into things: it spawned behind a
    // treeline or wandered into a pocket. Bring it back from a side it can come from rather than let it pile up there.
    if (!d.fly && !e.boss && !d.still && !e.pack) {
      if (dd < e.near - 2) { e.near = dd; e.noGain = 0; } else e.noGain += dt;
      e.blockAgo = e.blocked ? 0 : e.blockAgo + dt;
      if (e.noGain > 3 && e.blockAgo < 1.5 && offScreen(e.x, e.y)) relocate(e);
    }
    if (dd > 560 && !e.boss && !e.pack) relocate(e);
  }
  G.enemies = G.enemies.filter(e => !e.dead);
  // storm bolts land a moment after the flash
  for (const b of G.bolts) { b.t += dt; if (!b.hit && b.t > 0.05) { b.hit = true; if (dist(b, p) < 14) hurtPlayer(b.dmg, null); } }
  G.bolts = G.bolts.filter(b => b.t < 0.3);
  // pickups
  for (const pk of G.pickups) {
    pk.t += dt; const dd = dist(pk, p) || 0.01;
    const isGem = pk.kind.startsWith('gem'), still = pk.kind === 'chest';
    if (isGem && (pk.pull || dd < p.magnet)) pk.pull = true;
    if (pk.pull || (!isGem && !still && dd < 22)) { const sp = 260 + pk.t * 200; pk.x += (p.x - pk.x) / dd * Math.min(sp * dt, dd); pk.y += (p.y - pk.y) / dd * Math.min(sp * dt, dd); }
    if (dd < (still ? 12 : 8)) {
      pk.got = true; SFX.pickup();
      if (isGem) gainXp(pk.v);
      else if (pk.kind === 'heart') { p.hp = Math.min(p.maxHp, p.hp + 1); addText('+HP', p.x, p.y - 14, '#e43b44'); }
      else if (pk.kind === 'acorn') { G.acorns++; addText('+ACORN', p.x, p.y - 14, '#b86f50'); }
      else if (pk.kind === 'magnet') { for (const o of G.pickups) if (o.kind.startsWith('gem')) o.pull = true; addText('MAGNET!', p.x, p.y - 14, '#2ce8f5'); }
      else if (pk.kind === 'clock') { G.freeze = 4; addText('FREEZE!', p.x, p.y - 14, '#2ce8f5'); SFX.freeze(); }
      else if (pk.kind === 'bomb_crate') { explode(p.x, p.y, Math.max(10, Math.round(30 * G.mods.dmg)), 70, false, 'fire', 0, combatSource('pickup:bomb_crate')); addText('KABOOM!', p.x, p.y - 14, '#f77622'); }
      else if (pk.kind === 'key' || pk.kind === 'crypt_heart' || pk.kind === 'warden_oath') cryptPickup(pk);
      else if (pk.kind === 'chest') { addText('TREASURE!', p.x, p.y - 14, '#fee761'); G.acorns += 3; openChest(false); addFx('levelup', 'burst', pk.x, pk.y); }
    }
  }
  G.pickups = G.pickups.filter(pk => !pk.got);
  if (G.state !== 'play') return; // Finish queued pickup rewards before approaching world chests.
  // the chest in the orchard and the vault behind the rune gate: walk into them
  for (const q of G.map.props) {
    if (q.taken || (q.name !== 'chest' && q.name !== 'vault')) continue;
    if (Math.abs(p.x - q.x) > 16 || Math.abs(p.y - q.y) > 18) continue;
    if(claimGatewayChest(q))continue;
    if(q.name==='vault' && G.map.runegate && !G.map.runegate.open)continue;
    q.taken = true; q.d = Object.assign({}, q.d, { a: 'open' });
    const vault = q.name === 'vault';
    if(vault && G.regionKey==='woods' && !META.story.bookRecovered && !META.story.bookHandedIn && !G.carriedBook) {
      G.carriedBook=true;
      banner('A LOST BOOK! CARRY IT HOME TO ELWIN.', '#2ce8f5');
    }
    G.acorns += vault ? 10 : 3;
    addText(vault ? 'VAULT TREASURE!' : 'TREASURE!', p.x, p.y - 14, '#fee761');
    addFx('levelup', 'burst', q.x, q.y);
    if (fieldQuiet() && !vault) G.acorns += 7; else openChest(vault);   // the slice's field chests hold acorns, not levels
    return;
  }
  // fx & texts
  for (const f of G.fx) { f.t += dt * 1000; if (f.follow) { f.x = p.x; f.y = p.y; } }
  G.fx = G.fx.filter(f => f.sheet === 'ice_bloom' ? f.t < 450 : !sheets[f.sheet].done(f.anim, f.t));
  for (const t of G.texts) { t.t += dt; t.y -= 22 * dt; }
  G.texts = G.texts.filter(t => t.t < 0.7);
  tickBanner(dt);
  G.shake = Math.max(0, G.shake - dt);
}
// Boss signature moves. King: spore bursts of shroomps, faster when hurt. Spook: blinks next to you and calls ghosts.
// Knight: winds up, then charges; calls skeletons.
function bossBrain(e, dt, dx, dy, dd) {
  if (SLICE && patternBoss(e, dt, dx, dy, dd)) return;   // the slice's pattern bosses (boss_patterns.js)
  e.cd1 -= dt; e.cd2 -= dt;
  if(e.type==='ww_hollow_oak_boss' && e.cd1<=0){e.cd1=8;for(let i=0;i<3;i++){const p=freeSpot(e.x+Math.cos(i*2.094)*32,e.y+Math.sin(i*2.094)*32);spawnEnemy('ww_briarling',p.x,p.y);}addText('ROOTS AWAKEN!',e.x,e.y-24,'#c98ee6');}
  if (e.type === 'king_shroomp') {
    if (e.hp < e.maxHp * 0.5) e.speed = Math.max(e.speed, ETYPES.king_shroomp.speed * 1.6 * (e.enraged ? 1.3 : 1));
    if (e.cd1 <= 0) { e.cd1 = 7; for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283; const s = spawnEnemy('shroomp', e.x + Math.cos(a) * 22, e.y + Math.sin(a) * 22); s.kx = Math.cos(a) * 120; s.ky = Math.sin(a) * 120; } addFx('poof', 'poof', e.x, e.y - 8); addText('SPORES!', e.x, e.y - 22, '#b55088'); }
  } else if (e.type === 'grand_spook') {
    if (e.cd1 <= 0) { e.cd1 = 5; const a = rnd(0, 6.283), f = freeSpot(G.player.x + Math.cos(a) * 64, G.player.y + Math.sin(a) * 64); addFx('poof', 'poof', e.x, e.y); e.x = f.x; e.y = f.y; addFx('poof', 'poof', e.x, e.y); e.flash = 0.15; }
    if (e.cd2 <= 0) { e.cd2 = 9; for (let i = 0; i < 3; i++) spawnEnemy('ghost', e.x + rnd(-20, 20), e.y + rnd(-16, 16)); addText('BOO!', e.x, e.y - 22, '#c0cbdc'); }
  } else if (e.type === 'bone_knight') {
    if (e.cd1 <= 0 && !e.wind && !e.rush) { e.cd1 = 4.5; e.wind = 0.6; e.flash = 0.6; addText('!', e.x, e.y - 24, '#e43b44'); }
    if (e.wind > 0 && e.wind - dt <= 0) { e.rush = 0.7; e.vx = dx / dd * 230; e.vy = dy / dd * 230; }
    if (e.cd2 <= 0) { e.cd2 = 12; for (let i = 0; i < 3; i++) spawnEnemy('skeleton', e.x + rnd(-20, 20), e.y + rnd(-16, 16)); addText('RISE!', e.x, e.y - 22, '#c0cbdc'); }
  } else if (e.type === 'gravekeeper') {   // classic: he only walks and calls the buried (his patterns are the slice's, crypt_gravekeeper.js)
    if (e.cd2 <= 0) { e.cd2 = 11; for (let i = 0; i < 2; i++) spawnEnemy('skeleton', e.x + rnd(-20, 20), e.y + rnd(-16, 16)); addText('RISE!', e.x, e.y - 22, '#c0cbdc'); }
  }
}
function gainXp(v) {
  G.xp += v * G.player.xpMul;
  while (G.xp >= G.xpNext) { G.xp -= G.xpNext; levelUp(); }
}
