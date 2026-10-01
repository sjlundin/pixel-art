// Read-only explanation of the clocks in updateSpawns/spawnEnemy/enterRegion.
let pressureBack='play';
function pressureSnapshot(){
  const r=curReg(),m=G.map,s=REGION_DEFS[G.regionKey],minutes=G.time/60;
  const regional=Math.max(0,G.time-r.enterT),ritual=gatewayActive(),safe=!G.begun||inWard(G.player.x,G.player.y);
  const ready=G.regionKey==='meadow'?meadowBossReady():m.campState==='restored'&&m.lodgeState!=='fighting';
  const defense=G.regionKey==='woods'&&(m.campState==='fighting'||m.lodgeState==='fighting');
  const clock=safe?'SAFE':ritual?'RITUAL':r.state==='cleared'?'DAWN':r.night?'NIGHT':ready?'QUEST RUNNING':'QUEST WAITING';
  const reason=safe?'Maple Garden is safe. Departure starts expedition pressure.':ritual?'Quest countdown waits during the Covenant Candle ritual.':r.state==='cleared'?'Guardian defeated. The night countdown has ended; ordinary enemies still scale.':r.night?'Night strengthens enemies and doubles the spawn rate.':ready?'The quest countdown is running. At zero, night falls.':G.regionKey==='meadow'?'Quest countdown waits until Morrel is home and Violet can face the King.':'Quest countdown waits for restored Lanternrest and pauses during lodge defense.';
  return {clock,reason,safe,ritual,defense,regional,global:G.time,
    hp:(1+Math.min(minutes,14)*.4)*s.hpMul*(r.night?1.5:1),
    speed:(1+Math.min(.5,minutes*.06))*(r.night?1.2:1),extraDamage:(minutes>5?1:0)+(r.night?1:0),
    interval:Math.max(.14,1.2-regional/60*.13)/(r.night?2:1),group:1+Math.floor(regional/60*.7),
    pool:[...new Set(s.pool(regional/60))]};
}
function openPressure(){pressureBack=G.state;G.state='pressure';SFX.select();}
function closePressure(){G.state=pressureBack;SFX.select();}
function renderPressure(){
  const s=pressureSnapshot();menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,960,540);menuCtx.fillStyle='#131626';menuCtx.fillRect(0,0,960,540);
  uiSurface(12,12,936,516,false,true);uiText('Pressure & clocks',40,32,MENU_INK.gold,UI_TYPE.title);
  uiButton('Back [Esc]',724,26,202,40,closePressure);
  uiText(s.clock+' / '+(s.ritual?'FILL THE RUNE RING':fmtTime(curReg().T)),40,92,MENU_INK.gold,16);
  uiParagraph(s.reason,40,122,872,MENU_INK.body,14,22);
  uiText('EXPEDITION '+fmtTime(s.global)+' / ORDINARY ENEMIES',40,186,MENU_INK.gold,16);
  uiParagraph(`New foes: ${s.hp.toFixed(2)}x health, ${s.speed.toFixed(2)}x speed, +${s.extraDamage} hit damage. Strength rises with active expedition time, even while the quest countdown waits.`,40,216,872,MENU_INK.body,14,22);
  uiText('REGIONAL TIME '+fmtTime(s.regional),40,290,MENU_INK.gold,16);
  const names=s.pool.map(k=>k.replace(/^ww_/,'').replaceAll('_',' ')).join(', ');
  uiParagraph(s.ritual?'Ordinary spawns pause. Summons strengthen as the rune ring fills; retries empty the ring. Expedition and regional pressure still rise and resume afterward.':s.defense?'Local defense pauses ordinary spawns. Expedition pressure still rises. Defeat the marked defenders to finish.':`Current mix: ${names}. Groups of ${s.group} about every ${s.interval.toFixed(2)}s, subject to the crowd cap. Regional visits retain their elapsed time; time away is excluded.`,40,320,872,MENU_INK.body,14,22);
  uiParagraph('All clocks stop while reading or paused. Sand Glass extends quest countdowns, not the ritual. A new expedition resets these clocks.',40,446,872,MENU_INK.muted,14,22);
}
