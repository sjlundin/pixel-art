function render() {
  if(!HUB.menu)hideKeeperMenu();
  const p = G.player, M = G.map;
  let lift = inWard(p.x, p.y) ? 46 : 0;
  if(M.key==='woods')for(const landmark of M.props)if(landmark.name==='ww_hollow_oak'){
    const dy=p.y-landmark.y;
    if(dy>=16&&dy<176)lift=Math.max(lift,112*clamp(1-Math.abs(p.x-landmark.x)/144,0,1)*clamp((176-dy)/112,0,1));
  }
  // Give tall approach landmarks headroom, fading smoothly back to the normal combat camera.
  if(!lift) for(const landmark of M.props) if(landmark.name==='windmill'||landmark.name==='town_gate'||landmark.name==='ww_ranger_lodge') {
    const dy=p.y-landmark.y;
    if(dy>=0 && dy<160) lift=Math.max(lift,52*clamp(1-Math.abs(p.x-landmark.x)/112,0,1)*clamp((160-dy)/96,0,1)*clamp(dy/24,0,1));
  }
  let camx = Math.round(clamp(p.x - W / 2, 0, M.pw - W)), camy = Math.round(clamp(p.y - H / 2 + 6 - lift, 0, M.ph - H));
  if (G.bossIntro) {
    const { queue, t, impact } = G.bossIntro, b = queue[0];
    let blend = Math.min(clamp(t / .65, 0, 1), clamp((3.8 - t) / .7, 0, 1));
    blend = blend * blend * (3 - 2 * blend);
    if (motionPreference?.matches) blend = 1;
    camx = Math.round(camx + (clamp(b.x - W / 2, 0, M.pw - W) - camx) * blend);
    camy = Math.round(camy + (clamp(b.y - H / 2 + 18, 0, M.ph - H) - camy) * blend);
    if (impact && t < 1.95 && !motionPreference?.matches) camy += Math.round(Math.sin(t * 90) * 3 * (1.95 - t) / .3);
  }
  if (G.shake > 0) { camx += irnd(-2, 2); camy += irnd(-2, 2); }
  aimCamera = { x: camx, y: camy };
  ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, H);
  drawMap(camx, camy);
  ctx.save(); ctx.translate(-camx, -camy);
  drawEnvironment(camx,camy,false);
  drawGardenWind(camx,camy,false);
  if(G.regionKey==='woods'&&M.errands?.tools.done) {
    for(const [i,a] of ['rope','stone','knife'].entries())sheets.ww_lost_tools.draw(a,0,(153+i)*TS+8,49*TS+8);
  }
  const sh = sheets.shadow;
  const vis = it => {
    const art=it.d && sheets[it.d.s], half=art ? art.w/2 : 90, tall=art ? art.h : 150;
    return it.x+half>camx && it.x-half<camx+W && it.y+24>camy && it.y-tall<camy+H;
  };
  const list = [];
  for (const q of M.props) if (vis(q.life ? {...q,x:q.life.x,y:q.life.y} : q)) {
    propShadow(q);
    list.push({ sy: q.sy+(q.life&&!motionPreference?.matches?q.life.y-q.y:0), prop: q });
  }
  for (const k of M.keepers) if (k.npc && keeperVisible(k) && !(k.shop==='apothecary'&&!META.story.morrel) && vis(k)) { sh.draw('idle', 0, k.x, k.y + 7); list.push({ sy: k.y + 8, keeper: k }); }
  for (const e of G.enemies) { const d = ETYPES[e.type]; if (e.boss) sh.draw('idle', 0, e.x, e.y + 14, { scale: 2 }); else sh.draw('idle', 0, e.x, e.y + (d.fly ? 10 : 7), { alpha: d.fly ? 0.5 : 1 }); list.push({ sy: e.y, e }); }
  // Match the hero's planted feet to base-anchored props and keepers, even for taller hero art.
  if (G.state !== 'over') { sh.draw('idle', 0, p.x, p.y + 7); list.push({ sy: p.y + 8, player: true }); }
  for (const pk of G.pickups) list.push({ sy: pk.kind === 'chest' ? pk.y + 6 : pk.y - 1000, pk });
  list.sort((a, b) => a.sy - b.sy);
  for (const it of list) {
    if (it.prop) drawProp(it.prop);
    else if (it.keeper) {
      const k=it.keeper;
      if(k.role==='morrel') {sheets.farm_supplies.draw('flour_sack',0,k.x-18,k.y+3);sheets.potion.draw('idle',HUB.t*1000,k.x-18,k.y-6);}
      sheets[k.npc].draw(HUB.menu && HUB.menu.t === k ? 'talk' : 'idle', k.at + HUB.t * 1000, k.x, k.y-(sheets[k.npc].h-16)/2, { flip: p.x < k.x - 2 });
    }
    else if (it.e) {
      const e = it.e, d = ETYPES[e.type], s = sheets[e.type];
      if (e.entering) {
        if (G.bossIntro?.queue[0] === e) drawBossEntrance(e, G.bossIntro.t);
        continue;
      }
      const bob = d.fly ? Math.sin(e.at / 150) * 2 : 0, frozen = G.freeze > 0 && !e.boss;
      if(e.lodgeCaptain) {
        ctx.fillStyle='#181425';ctx.fillRect(Math.round(e.x)-13,Math.round(e.y)-17,26,5);
        ctx.fillStyle='#feae34';ctx.fillRect(Math.round(e.x)-12,Math.round(e.y)-16,Math.ceil(24*e.hp/e.maxHp),3);
        sheets.ui_glyph.draw('star',0,e.x,e.y-23);
      }
      if (e.tele > 0) s.drawFrame(s.anim('walk').to, e.x, e.y + bob, { flip: e.flip, alpha: d.alpha });
      else s.draw('walk', frozen ? 0 : e.at, e.x, e.y - (e.boss ? 4 : 0) + bob, { flip: e.flip, white: e.flash > 0, alpha: frozen ? 0.7 : d.alpha });
      if (e.slow > 0 || frozen) { ctx.fillStyle = 'rgba(44,232,245,0.35)'; ctx.fillRect(Math.round(e.x) - 6, Math.round(e.y) - 6, 12, 12); }
      if (e.burn > 0) { ctx.fillStyle = 'rgba(247,118,34,0.35)'; ctx.fillRect(Math.round(e.x) - 5, Math.round(e.y) - 7 + Math.round(Math.sin(G.time * 20)), 10, 12); }
      if (e.boss) { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(e.x) - 17, Math.round(e.y) + 14, 34, 4); ctx.fillStyle = e.enraged ? '#b55088' : '#e43b44'; ctx.fillRect(Math.round(e.x) - 16, Math.round(e.y) + 15, Math.max(0, Math.round(32 * e.hp / e.maxHp)), 2); }
    } else if (it.player) {
      const shown = p.inv <= 0 || (G.frame % 6) < 3;
      const swings = G.projectiles.filter(pr => pr.type === 'slash' && !(pr.delay > 0));
      for (const pr of swings) if (Math.sin(swordAngle(pr, pr.t)) < 0) drawSword(pr);
      if (shown) sheets[G.hero.sheet].draw(p.anim, p.at, p.x, p.y-(sheets[G.hero.sheet].h-16)/2, { flip: p.flip });
      for (const pr of swings) if (Math.sin(swordAngle(pr, pr.t)) >= 0) drawSword(pr);
      if (G.mods.guardCd && p.guard <= 0) sheets.ui_glyph.draw('star', 0, p.x + 7, p.y - 9);
    } else if (it.pk) {
      const pk = it.pk, s = sheets[pk.kind];
      const by = pk.kind === 'chest' ? 0 : Math.sin(pk.t * 5) * 1.5;
      s.draw(pk.kind === 'chest' ? 'closed' : s.first.name, pk.t * 1000, pk.x, pk.y + by);
    }
  }
  for (const pr of G.projectiles) {
    if (pr.delay > 0 || pr.type === 'slash') continue;
    const s = sheets[pr.type];
    drawWeaponTrail(pr);
    drawWeaponAccent(pr);
    if (pr.type === 'whip') s.draw('swing', pr.t * 1000, pr.x, pr.y, { flip: pr.flip, scale: pr.scale });
    else if (pr.type === 'ice_shard') drawSnowflake(pr.x, pr.y, 5 + 7 * clamp(pr.t / pr.bloomAt, 0, 1), pr.t * 2);
    else if (pr.type === 'fireball') s.draw('fly', pr.t * 1000, pr.x, pr.y, { rot: pr.rot });
    else if (pr.type === 'lightning') s.draw('strike', pr.t * 1000, pr.x, pr.y);
    else s.draw(s.first.name, pr.t * 1000, pr.x, pr.y, { white: pr.type === 'bomb' && pr.life < 0.3 && Math.floor(pr.t * 20) % 2 === 0 });
  }
  drawOrbitWeapons('star', G.starPos, 32, 3.2, 'fly');
  drawOrbitWeapons('holy_book', G.bookPos, 54, 2.1, 'idle');
  for (const e of G.enemies) if (e.tele > 0) { ctx.strokeStyle = 'rgba(254,231,52,0.8)'; ctx.beginPath(); ctx.arc(e.bolt.x, e.bolt.y, 10 + Math.sin(G.time * 30) * 2, 0, 6.283); ctx.stroke(); }
  for (const e of G.enemies) if (e.aim) {
    const k = 1 - e.aimT / 0.4, ax = Math.round(e.aim.x), ay = Math.round(e.aim.y);
    ctx.strokeStyle = 'rgba(228,59,68,' + (0.7 + k * 0.3) + ')'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.lineDashOffset = -G.time * 40;
    ctx.beginPath(); ctx.moveTo(Math.round(e.x), Math.round(e.y) + 3); ctx.lineTo(ax, ay + 3); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.arc(ax, ay + 3, 12 - k * 5, 0, 6.283); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = 'rgba(228,59,68,' + (0.3 + k * 0.5) + ')'; ctx.beginPath(); ctx.arc(ax, ay + 3, 3, 0, 6.283); ctx.fill();
  }
  // a cleared waystone glows: it is the way home
  if(META.waypoints[G.regionKey]){
    const wp=waypointPosition(G.regionKey);
    sheets.waystone.draw('glow',G.frame*16,wp.x,wp.y);
    text('WAYPOINT',wp.x,wp.y-22,'#2ce8f5',6,'center');
  }
  if (curReg().state === 'cleared' && M.stone) {
    ctx.strokeStyle = `rgba(44,232,245,${0.4 + Math.sin(G.time * 4) * 0.3})`;
    ctx.beginPath(); ctx.arc(M.stone.x, M.stone.y + 4, 16 + Math.sin(G.time * 4) * 2, 0, 6.283); ctx.stroke();
  }
  for (const f of G.fx) {
    if (f.sheet === 'ice_bloom') {
      const u = clamp(f.t / 450, 0, 1), r = f.radius * (0.3 + 0.7 * Math.min(1, u * 3));
      ctx.save(); ctx.globalAlpha = (1 - u) * 0.7;
      ctx.fillStyle = '#2ce8f5'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1; ctx.stroke();
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        drawSnowflake(f.x + Math.cos(a) * r * 0.75, f.y + Math.sin(a) * r * 0.75, 4 * (1 - u) + 2, a);
      }
      ctx.restore();
    } else sheets[f.sheet].draw(f.anim, f.t, f.x, f.y, { scale: f.scale, alpha: f.alpha });
  }
  drawGardenWind(camx,camy,true);
  drawEnvironment(camx,camy,true);
  drawServiceLabel();
  // Draw above foliage so an important conversation cannot disappear behind a tree.
  if(!HUB.menu)for(const k of M.keepers)if(vis(k)) {
    const marker=keeperQuestMarker(k);if(!marker)continue;
    const x=Math.round(k.x),y=Math.round(k.y-(k.npc?Math.max(24,sheets[k.npc].h+4):28));
    ctx.fillStyle='#181425';ctx.fillRect(x-8,y-10,16,19);
    ctx.fillStyle=marker==='!'?'#fee761':'#a2e89a';ctx.fillRect(x-6,y-8,12,14);ctx.fillRect(x-2,y+6,4,2);
    text(marker,x,y-6,'#181425',10,'center');
  }
  for (const t of G.texts) text(t.str, Math.round(t.x), Math.round(t.y), t.color, 8, 'center');
  ctx.restore();
  if (curReg().night) { ctx.fillStyle = 'rgba(20,16,70,0.42)'; ctx.fillRect(0, 0, W, H); }
  else if (G.begun && curReg().state !== 'cleared' && curReg().T < 60) { ctx.fillStyle = `rgba(60,20,80,${(60 - curReg().T) / 60 * 0.3})`; ctx.fillRect(0, 0, W, H); }
  if (G.bossIntro) {
    const { queue, t } = G.bossIntro, b = queue[0], def = BOSS_ENTRANCES[b.type] || { color: '#e43b44', line: 'A CROWN AWAKENS' };
    ctx.fillStyle = '#181425'; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 48, W, 48);
    text(def.line, W / 2, 14, def.color, 6, 'center');
    text((b.enraged ? 'ENRAGED ' : '') + ETYPES[b.type].title, W / 2, H - 36, def.color, 12, 'center');
    text(t < 3.1 ? 'AWAKENING' : 'READY YOURSELF', W / 2, H - 16, '#c0cbdc', 6, 'center');
  } else drawHud();
  if (HUB.menu) drawMenu(HUB.menu, 1 / 60);
  else if (G.state === 'levelup') drawLevelUp();
  else if (G.state === 'choice') drawChoice();
  else if (G.state === 'map') drawMapOverlay();
  else if (G.state === 'pause') { dim(); text('V / CLICK: SWORD AIM ' + (manualSwordAim ? 'MANUAL' : 'AUTO'), W / 2, H / 2 + 58, '#fee761', 7, 'center'); text('MANUAL: MOUSE TO AIM, WASD / ARROWS TO MOVE', W / 2, H / 2 + 72, '#c0cbdc', 6, 'center'); text('PAUSED', W / 2, H / 2 - 12, '#fee761', 16, 'center'); text('P TO RESUME   M FOR THE MAP', W / 2, H / 2 + 14, '#c0cbdc', 8, 'center'); text(G.risk ? 'Q TO GIVE UP. EVERYTHING AT STAKE IS LOST.' : 'Q TO GIVE UP AND WALK BACK TO THE WARD', W / 2, H / 2 + 30, G.risk ? '#e43b44' : '#8b9bb4', 6, 'center'); text(G.begun ? 'T TO GIVE UP AND RETURN TO THE TITLE AND YOUR FILES' : 'T FOR THE TITLE AND YOUR FILES', W / 2, H / 2 + 40, '#8b9bb4', 6, 'center'); }
  else if (G.state === 'over') drawOver();
  else if (G.state === 'clear') drawClear();
  if(G.openingThought&&G.state==='play')drawOpeningThought();
  if(G.waypointTutorial&&G.state==='play'){
    dim(.8);drawPanel(32,56,416,164,true);
    text('WAYPOINT UNLOCKED',W/2,72,'#2ce8f5',14,'center');
    text('YOUR JOURNEY IS NOW ON THE WORLD MAP.',W/2,102,'#fee761',8,'center');
    text('ENTER A ZONE TO UNLOCK ITS WAYPOINT FOR GOOD.',W/2,122,'#c0cbdc',8,'center');
    text('IN MAPLE GARDEN, PRESS M AND SELECT A WAYPOINT.',W/2,142,'#c0cbdc',8,'center');
    text('CHOOSE FAST TRAVEL TO VISIT IT AGAIN.',W/2,158,'#c0cbdc',8,'center');
    text('OUTSIDE TOWN, FOLLOW THE CONNECTING TRAILS.',W/2,174,'#c0cbdc',8,'center');
    text('M: OPEN WORLD MAP     ENTER: CONTINUE',W/2,198,'#fee761',8,'center');
  }
  if (touch && G.state === 'play') {
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(touch.ox, touch.oy, 24, 0, 6.283); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)'; const dx = touch.x - touch.ox, dy = touch.y - touch.oy, d = Math.hypot(dx, dy) || 1, l = Math.min(d, 24);
    ctx.beginPath(); ctx.arc(touch.ox + dx / d * l, touch.oy + dy / d * l, 8, 0, 6.283); ctx.fill();
  }
}
