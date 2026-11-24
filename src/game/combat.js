// ------------------------------------------------------------ combat
function addFx(sheet, anim, x, y, o = {}) { G.fx.push(Object.assign({ sheet, anim, x, y, t: 0 }, o)); }
function addText(str, x, y, color = '#fee761') { G.texts.push({ str, x, y, t: 0, color }); }
// `quiet` = a burn tick or an arc: no sound, no spark, small text. Resonance (two weapons of one element) adds crits
// (steel), burning (fire), arcs (shock) and slows (frost) here; holy heals in killEnemy.
function damageEnemy(e, dmg, kx = 0, ky = 0, elem = 'steel', quiet = false, source = null) {
  if (e.dead || G.bossIntro || e.entering) return;
  const d = ETYPES[e.type], res = e.boss ? 0 : (d.tank ? 0.3 : 1) * G.mods.kb, mul = elemMul(e.type, elem), b = beast(e.type);   // bosses cannot be shoved
  let crit = false;
  if (mul !== 1) { dmg = Math.max(1, Math.round(dmg * mul)); if (!b.known[elem]) { b.known[elem] = 1; addText(mul > 1 ? `WEAK TO ${ELEMENTS[elem].name}!` : `RESISTS ${ELEMENTS[elem].name}`, e.x, e.y - 20, ELEMENTS[elem].color); } }
  if (!quiet && G.res.steel && elem === 'steel' && Math.random() < 0.12) { dmg *= 2; crit = true; }
  if (!quiet && G.res.fire && elem === 'fire') { e.burn = 2; e.burnDmg = Math.max(1, Math.round(dmg * 0.2)); e.combatBurnSource = combatChannel(source, 'resonanceBurn'); }
  if (!quiet && G.res.frost && elem === 'frost') { trackCombatSlow(e, 1, source); e.slow = Math.max(e.slow, 1); }
  b.met = 1;
  const beforeHp = e.hp;
  e.hp -= dmg; e.flash = 0.08; e.kx += kx * res; e.ky += ky * res;
  recordCombatDamage(e, beforeHp, source);
  if (kx * res || ky * res) recordCombatUtility(source, 'knockbacks');
  if (quiet) addText(String(dmg), e.x + rnd(-4, 4), e.y - 8, elem === 'fire' ? '#f77622' : '#fee761');
  else {
    addText(String(dmg) + (mul > 1 ? '!' : '') + (crit ? ' CRIT' : ''), e.x + rnd(-4, 4), e.y - 10, crit ? '#ffffff' : mul > 1 ? ELEMENTS[elem].color : mul < 1 ? '#8b9bb4' : dmg >= 10 ? '#f77622' : '#fee761');
    addFx('hit', 'hit', e.x + rnd(-3, 3), e.y + rnd(-3, 3));
    SFX.hit();
    if (G.res.shock && elem === 'shock' && Math.random() < 0.2) {
      let best = null, bd = 48;
      for (const o of G.enemies) { if (o === e || o.dead) continue; const od = dist(o, e); if (od < bd) { bd = od; best = o; } }
      if (best) { addFx('lightning', 'strike', best.x, best.y - 10); damageEnemy(best, Math.max(1, Math.round(dmg * 0.6)), 0, 0, 'shock', true, combatChannel(source, 'resonanceArc')); }
    }
  }
  if (e.hp <= 0) killEnemy(e);
}
// A melee hit knocks a beast out of whatever it was about to do: the spiny's wind-up or roll
// (it stands stunned, then winds up again), the storm cloud's bolt telegraph, any wind-up or rush.
// Bosses are too big to stagger. Returns whether an attack was actually cut short.
function interruptEnemy(e, source = null) {
  if (e.dead || e.boss) return false;
  const d = ETYPES[e.type];
  let cut = false;
  if (d.charger && (e.aim || e.charge > 0.8)) { e.aim = null; e.vx = e.vy = 0; e.charge = 1.1; cut = true; }
  if (e.tele > 0) { e.tele = 0; e.cd1 = 2.5; cut = true; }
  if (e.wind > 0 || e.rush > 0) { e.wind = e.rush = 0; e.vx = e.vy = 0; cut = true; }
  if (cut) recordCombatUtility(source, 'interrupts');
  return cut;
}
// Ordinary kills: one bonus roll after the guaranteed XP gem. Base widths are per 1,000
// kills; Luck adds probability to the heart/acorn bands, never subtracting from another.
// Total stays .095 + 4*Luck (at most .315 for shrine 5 + Clover 3). The two acorn bands
// retain the original zero-Luck roll mapping. Boss loot does not use this table.
const ENEMY_DROP_BANDS = [
  {kind:'heart', base:12, luck:1}, {kind:'acorn', base:28, luck:1},
  {kind:'magnet', base:5, luck:0}, {kind:'clock', base:4, luck:0},
  {kind:'bomb_crate', base:6, luck:0}, {kind:'acorn', base:40, luck:2},
];
function enemyDropKind(roll, luck) {
  let base = 0, bonus = 0;
  for (const band of ENEMY_DROP_BANDS) {
    base += band.base; bonus += band.luck;
    if (roll < base / 1000 + bonus * luck) return band.kind;
  }
  return null;
}
function killEnemy(e) {
  if(e.dead)return;
  recordCombatKill(e);
  const d = ETYPES[e.type]; G.kills++; e.dead = true; beast(e.type).kills++;
  if(e.lodgeGuard && G.map.lodgeState==='fighting') {
    G.map.lodgeKills++;
    if(G.map.lodgeKills===5){G.map.lodgeState='cleared';banner('THE LODGE IS SAFE. RETURN TO FERN.','#2ce8f5');}
  }
  if(e.campGuard && G.map.campState==='fighting') {
    G.map.campKills++;
    if(G.map.campKills===6){G.map.campState='cleared';banner('ROOTS CLEARED. RESTORE THE LANTERNREST WAYSTONE.','#2ce8f5');}
  }
  addFx('poof', 'poof', e.x, e.y); SFX.kill();
  if (G.res.holy && ++G.holyKills >= 25) { G.holyKills = 0; const p = G.player; if (p.hp < p.maxHp) { p.hp++; addText('+HP', p.x, p.y - 14, '#ffffff'); } }
  if (e.boss) {
    const R = G.reg[e.region]; R.bossesLeft--; G.shake = 0.5; addFx('explosion', 'boom', e.x, e.y);
    for (let i = 0; i < 6; i++) dropGem(e.x + rnd(-14, 14), e.y + rnd(-10, 10), 'gem_red', 10);
    for (let i = 0; i < 8; i++) G.pickups.push({ kind: 'acorn', x: e.x + rnd(-20, 20), y: e.y + rnd(-14, 14), t: 0 });
    if (e.region === 'crypt') cryptBossFell(e);
    else if (R.bossesLeft <= 0) {   // region cleared: dawn breaks there, and the way home opens in a moment
      R.state = 'cleared'; R.night = false; R.clearT = G.time; if (!G.cleared.includes(e.region)) G.cleared.push(e.region);
      if(e.region==='meadow'&&META.story.rescue&&!META.story.violet){META.story.violet=true;saveMeta();G.notes.push('VIOLET IS SAFE! MEET HER IN THE TOWN SQUARE.');}
      banner(G.risk ? 'QUEST COMPLETE! DAWN BREAKS.' : 'QUEST COMPLETE!', '#fee761'); G.choiceAt = G.time + 2.2;
    } else banner(`${ETYPES[e.type].title} FALLS! ${R.bossesLeft} LEFT`, '#fee761');
  } else {
    // The shorter summoning preserves build growth while its waves arrive sooner.
    const v = d.xp*(e.ritual?GATEWAY_RITUAL.xpMultiplier:1), kind = v >= 10 ? 'gem_red' : v >= 3 ? 'gem_green' : 'gem_blue';
    if (!fieldQuiet()) dropGem(e.x, e.y, kind, v);   // the slice's field gives no XP (field.js)
    const reward = enemyDropKind(Math.random(), G.mods.luck);
    if (reward) G.pickups.push({ kind: reward, x: e.x, y: e.y, t: 0 });
    if (G.mods.hex && Math.random() < G.mods.hex) explode(e.x, e.y, Math.max(2, Math.round(4 * G.mods.dmg)), 24, true, 'fire', 0, combatSource('hero:violet', 'hex', e.combatLethalSource?.owner || null));
  }
}
function dropGem(x, y, kind, v) { G.pickups.push({ kind, x: x + rnd(-3, 3), y: y + rnd(-3, 3), v, t: 0, pull: false }); }
function nearestEnemies(n, maxD = 260) {
  const p = G.player;
  return G.enemies.filter(e => !e.dead && dist(e, p) < maxD).sort((a, b) => dist(a, p) - dist(b, p)).slice(0, n);
}
