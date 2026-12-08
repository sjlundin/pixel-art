// The clocks the game still has, and what reading the '?' panel does to them. Enemy strength follows ARENA time
// (enemyMinutes in src/game/field.js): flat in the field however old the expedition is, from minute zero inside each
// arena, and the Covenant Candle sets its summons by its own ring. Expedition time runs only outside the Ward, the
// King's ring counts its summoning down, and the panel (like a pause) holds every one of them still.
// The region quest clock, nightfall and the wave pools by minute went with the blended game: field_slice.cjs has
// 'no nightfall clock in the field' and 'nothing but packs'.
const assert=require('node:assert/strict'),load=require('../harness.cjs');
const TIMES=[0,42,108,168,240,300,300.01,840,1200];   // seconds: either side of every step of spawnEnemy's curve
(async()=>{
 // spawnEnemy's curve (src/game/spawning.js) at `mins` minutes of the clock that counts where the hero stands
 const strength=(m,mins)=>{const d=m.ETYPES.slime,S=m.REGION_DEFS[m.G.regionKey];return {hp:Math.ceil(d.hp*(1+Math.min(mins,14)*.4)*S.hpMul),speed:d.speed*(1+Math.min(.5,mins*.06)),dmg:d.dmg+(mins>5?1:0)};};
 const spawned=m=>{const e=m.spawnEnemy('slime',m.G.player.x+80,m.G.player.y);m.G.enemies=m.G.enemies.filter(o=>o!==e);return {hp:e.hp,speed:e.speed,dmg:e.dmg};};
 const reading=(m,clocks,from='play')=>{   // '?' opens the panel; nothing moves while it is up; Escape hands the game back
  const before=JSON.stringify(clocks());m.press('?');assert.equal(m.G.state,'pressure');m.tick(120);
  assert.equal(JSON.stringify(clocks()),before,'Every clock holds while the panel is read');m.press('Escape');assert.equal(m.G.state,from);
 };
 for(const onboarding of [true,false]){
  const m=await load({onboarding});m.META.journey.owned=true;m.META.story.gateLead=true;m.G.openingThought=false;
  m.G.waypointTutorial=false;m.warp(88,60);
  const g=m.G;m.tick(60);assert(g.time>.9,'Expedition time runs in the field');
  // the field: a beast spawned at any expedition age has its plain numbers
  const flat=where=>{for(const t of TIMES){g.time=t;assert.equal(m.enemyMinutes(),0);assert.deepEqual(spawned(m),strength(m,0),where+' at '+t+'s');}};
  flat('meadow');
  reading(m,()=>[g.time,g.reg,g.map.ritual,g.field]);
  const travel=key=>{const gate=g.map.gates.find(v=>v.to===key);m.openGate(gate);assert(m.travelGate(gate));g.waypointTutorial=false;};
  travel('woods');flat('woods');travel('meadow');
  // the King's ring: the arena's clock starts at zero although the expedition is twenty minutes old, then follows the curve
  Object.assign(m.META.story,{morrel:true,bossLead:true,rescue:true});
  g.enemies=[];g.time=1200;m.toStone();m.tick(1,1/64);   // a binary step keeps the arena's start, and so its boundaries, exact
  const A=g.arena;assert.equal(A?.kind,'ring');assert.equal(A.t0,g.time);
  for(const t of TIMES){
   g.time=A.t0+t;const mins=m.enemyMinutes();assert(Math.abs(mins*60-t)<1e-9,'Arena time counts from the sealing, not from departure');
   assert.deepEqual(spawned(m),strength(m,mins),'ring at '+t+'s');
  }
  const at=t=>{g.time=A.t0+t;return spawned(m);},plain=strength(m,0);
  assert.deepEqual(at(0),plain,'A ring sealed twenty minutes into the expedition opens at plain strength');
  assert.equal(at(300).dmg,plain.dmg);assert.equal(at(300.01).dmg,plain.dmg+1,'Hits grow past five arena minutes');
  assert(at(840).hp>plain.hp*6);assert.equal(at(1200).hp,at(840).hp,'Health stops growing at fourteen arena minutes');
  // its summoning countdown is a clock too: it runs in play and holds while reading
  g.time=A.t0;assert.equal(A.phase,'summon');const left=A.left;m.tick(30);assert(Math.abs(left-A.left-.5)<1e-9,'The summoning counts down');
  reading(m,()=>[g.time,g.reg,A.left,A.spawnT,A.sigils]);
 }
 const m=await load();m.META.hero='violet';Object.assign(m.META.story,{morrel:true,violet:true,gatewayLead:true});m.start('ward');m.G.waypointTutorial=false;
 const wizard=m.G.map.keepers.find(k=>k.role==='grandWizard');
 const begin=()=>{m.warp((wizard.x-8)/16,(wizard.y-8)/16);m.startGatewayRitual();m.warp(148,92);assert(m.gatewayActive());};
 m.G.time=600;begin();m.updateGatewayRitual(1);
 assert.equal(m.pressureSnapshot().clock,'RITUAL');   // the label the HUD prints over FILL THE RING (hud.js)
 for(const e of m.G.enemies){assert.equal(e.dmg,1);assert.equal(e.hp,m.ETYPES[e.type].hp);}
 reading(m,()=>[m.G.time,m.G.map.ritual]);
 m.stopGatewayRitual(false);
 assert.equal(m.questDialogueState({t:wizard}).status,'ACTIVE','Retry retains acceptance');
 m.G.time=900;begin();assert.equal(m.G.map.ritual.elapsed,0);
 m.updateGatewayRitual(135);assert(m.META.story.gatewayPowered);assert.equal(m.pressureSnapshot().ritual,false);
 assert.equal(m.journalEntries().find(e=>e.id==='gateway').status,'READY');
 assert.equal(m.G.arena,null);assert.deepEqual(spawned(m),strength(m,0),'Back in the field after fifteen minutes out, beasts are plain again');
 m.ward();assert.equal(m.G.time,0);assert.equal(m.pressureSnapshot().clock,'SAFE');
 console.log('PASS: fresh/legacy field strength flat at every expedition age in both regions, ring strength by arena minutes with exact boundaries, summoning countdown, paused reading in field, ring and ritual, local ritual retry and the plain field afterward.');
})().catch(e=>{console.error(e);process.exitCode=1;});
