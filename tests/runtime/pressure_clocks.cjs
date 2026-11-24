const assert=require('node:assert/strict'),load = (o = {}) => require('../harness.cjs')({ ...o, classic: true });   // the classic blend (?classic=1); field_slice and story_field cover the default
(async()=>{
 for(const onboarding of [true,false]){
  const m=await load({onboarding});m.META.journey.owned=true;m.META.story.gateLead=true;m.G.openingThought=false;
  m.G.waypointTutorial=false;m.warp(88,60);m.G.spawnT=10000;
  const g=m.G,initial=g.reg.meadow.T;m.tick(60);assert.equal(g.reg.meadow.T,initial);assert(g.time>.9);
  assert.equal(m.pressureSnapshot().clock,'QUEST WAITING');
  for(const t of [0,42,108,168,240,300,300.01,840,1200]){
   g.time=t;const s=m.pressureSnapshot(),e=m.spawnEnemy('slime',g.player.x+80,g.player.y);
   assert.equal(e.hp,Math.ceil(m.ETYPES.slime.hp*s.hp));assert.equal(e.dmg,m.ETYPES.slime.dmg+s.extraDamage);
   assert.equal(e.speed,m.ETYPES.slime.speed*s.speed);assert.deepEqual([...s.pool],[...new Set(m.REGION_DEFS.meadow.pool(t/60))]);
   g.enemies=[];
  }
  const snapshot=JSON.stringify([g.time,g.reg,g.map.ritual]);m.press('?');m.tick(120);assert.equal(JSON.stringify([g.time,g.reg,g.map.ritual]),snapshot);m.press('Escape');
  Object.assign(m.META.story,{morrel:true,bossLead:true,rescue:true,gatewayReward:true});
  m.tick(1);assert(g.reg.meadow.T<initial);assert.equal(m.pressureSnapshot().clock,'QUEST RUNNING');
  const travel=key=>{const gate=g.map.gates.find(v=>v.to===key);m.openGate(gate);assert(m.travelGate(gate));g.waypointTutorial=false;g.spawnT=10000;};
  const elapsed=m.pressureSnapshot().regional;travel('woods');assert.equal(m.pressureSnapshot().regional,0);assert.equal(m.pressureSnapshot().clock,'QUEST WAITING');
  m.tick(60);travel('meadow');assert(Math.abs(m.pressureSnapshot().regional-elapsed)<1e-6,'Time away excluded from regional pool');
 }
 const m=await load();m.META.hero='violet';Object.assign(m.META.story,{morrel:true,violet:true,gatewayLead:true});m.start('ward');m.G.waypointTutorial=false;
 const wizard=m.G.map.keepers.find(k=>k.role==='grandWizard');
 const begin=()=>{m.warp((wizard.x-8)/16,(wizard.y-8)/16);m.startGatewayRitual();m.warp(148,92);assert(m.gatewayActive());};
 m.G.time=600;begin();m.updateGatewayRitual(1);
 assert.equal(m.pressureSnapshot().clock,'RITUAL');
 for(const e of m.G.enemies){assert.equal(e.dmg,1);assert.equal(e.hp,m.ETYPES[e.type].hp);}
 const before=m.G.map.ritual.elapsed;m.press('?');m.tick(60);assert.equal(m.G.map.ritual.elapsed,before);m.press('Escape');
 m.stopGatewayRitual(false);
 assert.equal(m.questDialogueState({t:wizard}).status,'ACTIVE','Retry retains acceptance');
 m.G.time=900;begin();assert.equal(m.G.map.ritual.elapsed,0);
 m.updateGatewayRitual(135);assert(m.META.story.gatewayPowered);assert.equal(m.pressureSnapshot().ritual,false);
 assert.equal(m.journalEntries().find(e=>e.id==='gateway').status,'READY');
 const s=m.pressureSnapshot(),e=m.spawnEnemy('slime',m.G.player.x,m.G.player.y);assert.equal(e.hp,Math.ceil(m.ETYPES.slime.hp*s.hp));assert.equal(e.dmg,m.ETYPES.slime.dmg+1);
 m.ward();assert.equal(m.pressureSnapshot().global,0);assert.equal(m.pressureSnapshot().clock,'SAFE');
 console.log('PASS: fresh/legacy waiting clock, real stat and pool boundaries, paused reading, regional returns, local ritual retry and ordinary pressure afterward.');
})().catch(e=>{console.error(e);process.exitCode=1;});
