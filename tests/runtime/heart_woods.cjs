const assert=require('node:assert/strict');
const load = (o = {}) => require('../harness.cjs')({ ...o, classic: true });   // the classic blend (?classic=1); field_slice and story_field cover the default
function talk(ms,role,confirm=true){
 const k=ms.G.map.keepers.find(k=>k.role===role);assert(k);
 ms.G.pickups=[];ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);
 assert.equal(ms.HUB.near?.role,role);ms.press('Enter');if(confirm)ms.press('Enter');
}
async function setup(){
 const ms=await load();ms.META.camps.lanternrest=1;ms.start('lanternrest');
 ms.G.player.inv=1000;ms.G.spawnT=1000;ms.G.weapons={};return ms;
}
function rescue(ms){
 const lodge=ms.G.map.keepers.find(k=>k.role==='rangerLodge');
 assert.equal(lodge.who,'RANGER JOURNAL');assert.equal(lodge.npc,'holy_book');
 talk(ms,'rangerLodge',false);assert.equal(ms.G.map.lodgeState,'idle','Examining the journal must not start combat');
 ms.press('Escape');assert(!ms.META.story.lodgeAccepted);
 talk(ms,'rangerLodge');assert.equal(ms.G.map.lodgeState,'fighting');
 const guards=ms.G.enemies.filter(e=>e.lodgeGuard);assert.equal(guards.length,5);
 assert.equal(guards.filter(e=>e.lodgeCaptain).length,1);
 assert(guards.every(e=>!e.boss&&ms.compAt(e.x,e.y)===ms.compAt(ms.G.player.x,ms.G.player.y)));
 const clock=ms.G.reg.woods.T;ms.G.spawnT=0;ms.tick(60);
 assert.equal(ms.G.reg.woods.T,clock,'Regional night must wait during the encounter');
 assert.equal(ms.G.enemies.filter(e=>!e.dead).length,5,'Ambient waves intruded');
 talk(ms,'rangerLodge');assert.equal(ms.HUB.menu,null);assert.equal(ms.G.enemies.filter(e=>e.lodgeGuard).length,5,'Encounter duplicated');
 const stray=ms.spawnEnemy('slime',1800,800);ms.damageEnemy(stray,1e6);assert.equal(ms.G.map.lodgeKills,0);
 for(const e of guards)ms.damageEnemy(e,1e6);
 ms.damageEnemy(guards[0],1e6);assert.equal(ms.G.map.lodgeKills,5);
 assert.equal(ms.G.map.lodgeState,'cleared');assert(!ms.META.story.fern);
 talk(ms,'rangerLodge');assert.equal(ms.G.map.lodgeState,'rescued');
 ms.tick(1);assert.notEqual(ms.HUB.near?.role,'rangerLodge','Collected journal leaves no ghost interaction');
 assert(!ms.META.story.fern);assert(!ms.G.cleared.includes('woods'));assert.equal(ms.G.reg.woods.state,'sleep');
}
(async()=>{
 const ms=await setup();rescue(ms);talk(ms,'lanternrest');ms.choose('home');
 assert(ms.META.story.fern);assert(ms.HEROES.fern.unlock.test());assert(!ms.META.regions.woods);
 ms.ward();assert(ms.G.map.keepers.some(k=>k.hero==='fern'));
 ms.start('lanternrest');assert.equal(ms.G.map.lodgeState,'secured');
 const loss=await setup();rescue(loss);loss.G.player.inv=0;loss.G.mods.guardCd=0;loss.G.mods.revives=0;loss.hurtPlayer(9999);
 assert.equal(loss.G.state,'over');assert(!loss.META.story.fern,'Death banked rescue');
 loss.ward();loss.start('lanternrest');assert.equal(loss.G.map.lodgeState,'idle');
 const veteran=await load();veteran.META.regions.hollow={clears:1};assert(veteran.HEROES.fern.unlock.test());
 console.log('PASS: lodge encounter, no duplicate/unrelated kill credit, clock pause, home-only recruitment, failure/retry, no regional clear, veteran access.');
})().catch(e=>{console.error(e);process.exitCode=1;});
