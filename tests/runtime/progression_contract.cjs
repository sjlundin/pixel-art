const assert=require('node:assert/strict'),load = (o = {}) => require('../harness.cjs')({ ...o, classic: true });   // the classic blend (?classic=1); field_slice and story_field cover the default
const saved=ms=>JSON.parse(ms.storage.get('meadow_file_1'));
function confirm(ms,role,extra=()=>true){
 const k=ms.G.map.keepers.find(k=>k.role===role&&extra(k));assert(k,role);
 ms.HUB.near=k;ms.press('Enter');assert(ms.HUB.menu,role);ms.press('Enter');
 if(ms.HUB.menu)ms.press('Escape');
}
function quiet(ms){ms.G.spawnT=10000;ms.G.player.inv=10000;ms.G.enemies=[];ms.G.pickups=[];ms.G.weapons={};ms.G.choiceAt=0;}
function outcome(ms,mode){
 if(mode==='home'){ms.press('h');ms.press('Enter');ms.tick(181);assert.equal(ms.G.state,'clear');}
 if(mode==='death'){ms.G.player.inv=0;ms.G.mods.guardCd=0;ms.G.mods.revives=0;ms.hurtPlayer(9999);assert.equal(ms.G.state,'over');}
 if(mode==='title'){ms.press('p');ms.press('t');assert.equal(ms.screen,'title');}
}
(async()=>{
 // Each outcome starts from both a new-format file and a versionless legacy garden.
 for(const legacy of [false,true])for(const mode of ['home','death','title','reload']){
  const ms=await load({onboarding:!legacy});
  if(ms.G.openingThought)ms.press('Enter');
  confirm(ms,'gateLead');
  if(ms.G.state==='map'){for(const key of ['q','e','r','q'])ms.press(key);ms.press('Escape');}
  assert(saved(ms).journey.owned);assert(saved(ms).story.gateLead);
  if(!legacy)assert.equal(saved(ms).journey.step,4);
  // Real beacon, camp and rescue paths save their milestones before any expedition ending.
  ms.warp(88,60);quiet(ms);confirm(ms,'morrel');
  for(const b of ms.G.map.beacons){ms.warp(b.tx,b.ty+1);ms.tick(1);}
  assert(saved(ms).story.beacons);assert(!saved(ms).regions.meadow);
  const beaconRetry=await load({storage:new Map(ms.storage)});
  assert(beaconRetry.G.map.beacons.every(b=>!b.lit));
  const beaconEntry=beaconRetry.journalEntries().find(e=>e.id==='beacons');
  assert(JSON.stringify(beaconEntry).includes('Beacon milestone complete. Return to Morrel'));
  confirm(ms,'morrel');assert(saved(ms).story.morrel);assert.equal(saved(ms).boosts.tonic,1);
  ms.press('Escape');const camp=ms.G.map.camp;ms.warp(camp.tx,camp.ty);ms.tick(1);assert(saved(ms).camps.ford);
  confirm(ms,'morrelTown');confirm(ms,'violetRescue');
  const king=ms.G.enemies.find(e=>e.boss);assert(king);ms.tick(240);ms.damageEnemy(king,1e9);
  assert(saved(ms).story.violet);assert(!saved(ms).regions.meadow,'Immediate rescue must not bank the active clear');
  ms.G.bossIntro=null;quiet(ms);
  const amount=ms.runStake().total;outcome(ms,mode);
  const again=await load({storage:ms.storage});
  for(const key of ['gateLead','errand','beacons','morrel','bossLead','rescue','violet'])assert(again.META.story[key],`${legacy}/${mode}: ${key}`);
  assert(again.META.camps.ford);assert(again.META.waypoints.meadow);
  assert.equal(again.META.acorns,mode==='reload'?0:amount);
  assert.equal(again.META.regions.meadow?.clears||0,mode==='reload'?0:1);
  assert.equal(!!again.META.heroClears.pip?.meadow,mode!=='reload');
  assert.equal(again.G.begun,false);assert.equal(again.G.level,1);
  assert(again.G.map.beacons.every(b=>!b.lit),'Beacon quest credit persists; physical flames reset');
 }
 for(const legacy of [false,true])for(const woodsClear of [false,true])for(const mode of ['home','death','title','reload']){
  // Pre-existing permanent purchases/mastery must survive, including legacy unlock routes.
  const meta={acorns:91,earned:120,hero:'violet',stats:{might:1},unlocks:{axe:true},boosts:{tonic:2},
   regions:{meadow:{clears:2,best:100}},heroClears:{pip:{meadow:true}},
   story:{morrel:true,violet:true,gatewayLead:true},book:{version:1},
   journey:{owned:true,legacy:false,thoughtSeen:true,step:4},waypointTutorialSeen:true};
  if(!legacy)meta.gatewayVersion=1;
  const ms=await load({storage:new Map([['meadow_file_1',JSON.stringify(meta)]])});
  // Start/complete the real ritual and claim its chest. Timing/combat is covered separately.
  const wizard=ms.G.map.keepers.find(k=>k.role==='grandWizard');
  ms.warp((wizard.x-8)/16,(wizard.y-8)/16);quiet(ms);confirm(ms,'grandWizard');assert(ms.gatewayActive());
  ms.warp(148,92);ms.stopGatewayRitual(true);assert(saved(ms).story.gatewayPowered);
  ms.tick(1);assert(saved(ms).story.gatewayReward);assert(saved(ms).unlocks.amount);assert.equal(ms.G.passives.amount,1);
  quiet(ms);ms.travelGate(ms.G.map.gates.find(g=>g.to==='woods'));assert(saved(ms).waypoints.woods);
  quiet(ms);
  confirm(ms,'lanternrest');assert(saved(ms).story.campAccepted);
  for(const e of ms.G.enemies.filter(e=>e.campGuard))ms.damageEnemy(e,1e9);
  confirm(ms,'lanternrest');assert.equal(ms.G.map.campState,'restored');ms.press('Escape');
  confirm(ms,'rangerLodge');assert(saved(ms).story.lodgeAccepted);
  for(const e of ms.G.enemies.filter(e=>e.lodgeGuard))ms.damageEnemy(e,1e9);
  confirm(ms,'rangerLodge');assert.equal(ms.G.map.lodgeState,'rescued');
  for(const id of ['tools','lanterns']){
   confirm(ms,'woodsSide',k=>k.errand===id&&k.node===-1);
   for(let node=0;node<3;node++)confirm(ms,'woodsSide',k=>k.errand===id&&k.node===node);
   confirm(ms,'woodsSide',k=>k.errand===id&&k.node===-1);
   assert(ms.G.map.errands[id].done);assert(saved(ms).story['woods_'+id+'_accepted']);assert(!saved(ms).story['woods_'+id]);
  }
  quiet(ms);for(const b of ms.G.map.beacons){ms.warp(b.tx,b.ty+1);ms.tick(1);}
  const vault=ms.G.map.props.find(p=>p.name==='vault');ms.warp((vault.x-8)/16,(vault.y-8)/16);ms.tick(1);
  assert(ms.G.carriedBook);assert(!saved(ms).story.bookRecovered);assert(!ms.META.story.bookLead,'Exploration-first discovery');
  ms.press('Enter');ms.press('j');assert(ms.journalEntries().some(e=>e.id==='book'&&e.lifetime.startsWith('CARRY HOME')));ms.press('j');
  if(woodsClear){quiet(ms);ms.toStone();ms.tick(1);const boss=ms.G.enemies.find(e=>e.type==='ww_hollow_oak_boss');assert(boss);ms.tick(240);ms.damageEnemy(boss,1e9);ms.G.bossIntro=null;}
  quiet(ms);ms.G.level=7;ms.G.weapons={fireball:5};ms.G.acorns+=37;ms.G.pickups.push({kind:'clock',x:0,y:0,t:0});
  const amount=ms.runStake().total,old=ms.G;assert.equal(ms.META.acorns,91);assert(!saved(ms).regions.woods);
  outcome(ms,mode);
  if(mode==='home'||mode==='death'){
   assert.equal(old.outcomeDiscoveries.length,5);const paid=ms.META.acorns;ms.choose('home');assert.equal(ms.META.acorns,paid);
  }
  // No explicit save here: verify the production outcome writes, or the last immediate milestone.
  const again=await load({storage:ms.storage}),m=again.META;
  assert(m.waypoints.woods);
  assert.equal(m.acorns,91+(mode==='reload'?0:amount));assert.equal(m.regions.meadow.clears,2);assert(m.heroClears.pip.meadow);
  assert.equal(m.regions.woods?.clears||0,woodsClear&&mode!=='reload'?1:0);
  assert.equal(!!m.heroClears.violet?.woods,woodsClear&&mode!=='reload');
  for(const key of ['gatewayAccepted','gatewayPowered','gatewayReward','woodsLead','campAccepted','lodgeAccepted','woods_tools_accepted','woods_lanterns_accepted'])assert(m.story[key],`${legacy}/${woodsClear}/${mode}: ${key}`);
  for(const key of ['bookRecovered','fern','woods_tools','woods_lanterns'])assert.equal(!!m.story[key],mode==='home',key);
  assert.equal(!!m.camps.lanternrest,mode==='home'||woodsClear&&mode!=='reload','Preserve Woods-clear compatibility route');
  assert(!m.story.bookHandedIn);assert(m.unlocks.axe&&m.unlocks.amount);assert.equal(m.stats.might,1);assert.equal(m.boosts.tonic,1);
  assert.equal(again.G.level,1);assert.equal(Object.keys(again.G.passives).length,0);assert.equal(again.G.mods.amount,0);
  assert.equal(again.G.weapons.fireball,1);assert.equal(again.G.pickups.length,0);assert.equal(again.G.player.maxHp,again.HEROES.violet.hp);
  again.start('woodsTrail');assert.equal(again.G.map.ritual?.state,undefined);
  assert(again.G.map.beacons.every(b=>!b.lit));assert.equal(again.G.reg.woods.beacons,0);
  assert.equal(again.G.map.lodgeState,mode==='home'?'secured':'idle');
  for(const id of ['tools','lanterns']){assert(again.G.map.errands[id].started);assert.equal(again.G.map.errands[id].found.length,mode==='home'?3:0);}
  if(mode==='home'){
   again.ward();again.menu('unlocks');const items=again.menuItems(again.HUB.menu);again.HUB.menu.sel=items.findIndex(i=>i.action==='book');again.press('Enter');
   assert(saved(again).story.bookHandedIn);assert(saved(again).unlocks.holy_book);assert(saved(again).book.formulas.length>0);
  }
 }
 // Very old "stages" saves retain cleared-region hero eligibility and historical losses.
 const oldRaw=JSON.stringify({acorns:44,lost:13,stages:{meadow:{clears:1,best:80},hollow:{clears:1,best:90},woods:{clears:1,best:120}},heroClears:{fern:{hollow:true}}});
 const migrated=await load({storage:new Map([['meadow_meta_v2',oldRaw]])});
 assert.equal(migrated.META.acorns,44);assert.equal(migrated.META.lost,13);assert(migrated.META.camps.lanternrest);
 assert(migrated.HEROES.violet.unlock.test());assert(migrated.HEROES.fern.unlock.test());assert(migrated.META.heroClears.fern.hollow);
 assert(!migrated.G.risk,'A historical loss counter must not re-enable the retired risk mode');
 console.log('PASS: 24 current/legacy outcome cases; actual milestones, camp/lodge/errands/book, bank amounts, clears/mastery, reload, temporary power and Woods-clear compatibility.');
})().catch(e=>{console.error(e);process.exitCode=1;});
