// Heart of the Woods, chapter one (docs/features/HEART_OF_THE_WOODS.md): the Ranger Lodge defence as an arena
// (src/game/field.js: it starts from the kit, no pack stands up while it runs, a fall costs only the attempt), the
// journal carried home to unlock Fern, and a death in the field on the way home losing it.
const assert=require('node:assert/strict'),load=require('../harness.cjs');
const fall=ms=>{ms.G.player.inv=0;ms.G.player.roll=null;ms.G.mods.guardCd=0;ms.G.mods.revives=0;ms.hurtPlayer(9999);};
function talk(ms,role,confirm=true){
 const k=ms.G.map.keepers.find(k=>k.role===role);assert(k);
 ms.G.pickups=[];ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);
 assert.equal(ms.HUB.near?.role,role);ms.press('Enter');if(confirm)ms.press('Enter');
}
async function setup(){
 const ms=await load();ms.META.camps.lanternrest=1;ms.start('lanternrest');
 ms.G.player.inv=1000;ms.G.weapons={};return ms;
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
 // Existing enemies remain (the field packs already standing near the lodge); nothing new arrives while the arena runs.
 const packs=ms.G.enemies.filter(e=>e.pack).length;assert(packs>0);assert.equal(ms.G.enemies.length,5+packs);
 ms.tick(1);assert.equal(ms.G.arena?.kind,'lodge','The lodge defence is an arena');
 assert.equal(JSON.stringify(ms.G.weapons),JSON.stringify(ms.G.kit.weapons),'The arena starts from the kit');
 ms.G.weapons={}; // Disarm again, so nothing but this test kills a guard.
 ms.tick(59);
 const far=ms.FIELD_PACKS.woods.find(d=>d.id==='west_glade');assert.equal(ms.G.field.packs['woods:west_glade'].state,'home');
 ms.warp(far.x,far.y);ms.tick(2); // Even standing at a sleeping pack's home.
 assert.equal(ms.G.field.packs['woods:west_glade'].state,'home','A pack stood up during the encounter');
 assert.equal(ms.G.enemies.filter(e=>!e.dead&&e.pack).length,packs,'A pack stood up during the encounter');
 assert.equal(ms.G.enemies.filter(e=>!e.dead&&!e.pack).length,5,'Something joined the encounter');
 talk(ms,'rangerLodge');assert.equal(ms.HUB.menu,null);assert.equal(ms.G.enemies.filter(e=>e.lodgeGuard).length,5,'Encounter duplicated');
 const stray=ms.spawnEnemy('slime',1800,800);ms.damageEnemy(stray,1e6);assert.equal(ms.G.map.lodgeKills,0);
 for(const e of guards)ms.damageEnemy(e,1e6);
 ms.damageEnemy(guards[0],1e6);assert.equal(ms.G.map.lodgeKills,5);
 assert.equal(ms.G.map.lodgeState,'cleared');assert(!ms.META.story.fern);
 talk(ms,'rangerLodge');assert.equal(ms.G.map.lodgeState,'rescued');assert(!ms.G.arena,'The arena ends once the clearing is safe');
 ms.tick(1);assert.notEqual(ms.HUB.near?.role,'rangerLodge','Collected journal leaves no ghost interaction');
 assert(!ms.META.story.fern);assert(!ms.G.cleared.includes('woods'));assert.equal(ms.G.reg.woods.state,'sleep');
}
(async()=>{
 const ms=await setup();rescue(ms);talk(ms,'lanternrest');ms.choose('home');
 assert(ms.META.story.fern);assert(ms.HEROES.fern.unlock.test());assert(!ms.META.regions.woods);
 ms.ward();assert(ms.G.map.keepers.some(k=>k.hero==='fern'));
 ms.start('lanternrest');assert.equal(ms.G.map.lodgeState,'secured');
 // A death in the field with the journal in the pack ends the expedition and loses it.
 const loss=await setup();rescue(loss);fall(loss);
 assert.equal(loss.G.state,'over');assert(!loss.META.story.fern,'Death banked rescue');
 loss.ward();loss.start('lanternrest');assert.equal(loss.G.map.lodgeState,'idle');
 // A fall during the defence costs only that attempt: the lodge is idle again, its guards gone, and the journal offers a fresh fight.
 const beaten=await setup();talk(beaten,'rangerLodge');beaten.tick(1);assert.equal(beaten.G.arena?.kind,'lodge');
 const deaths=beaten.META.deaths;fall(beaten);
 assert.equal(beaten.G.state,'play','A fall in the lodge arena ended the expedition');assert(!beaten.G.ended);assert(!beaten.G.arena);
 assert.equal(beaten.G.arenaFalls,1);assert.equal(beaten.META.deaths,deaths+1);assert.equal(beaten.G.player.hp,beaten.G.player.maxHp);
 assert.equal(beaten.G.map.lodgeState,'idle');assert(!beaten.G.enemies.some(e=>e.lodgeGuard),'Guards outlived the attempt');
 beaten.G.player.inv=1000;talk(beaten,'rangerLodge');assert.equal(beaten.G.map.lodgeState,'fighting');
 assert.equal(beaten.G.enemies.filter(e=>e.lodgeGuard).length,5,'Retry did not start fresh');assert.equal(beaten.G.map.lodgeKills,0);
 const veteran=await load();veteran.META.regions.hollow={clears:1};assert(veteran.HEROES.fern.unlock.test());
 console.log('PASS: lodge encounter as an arena, no duplicate/unrelated kill credit, no intruders, home-only recruitment, field death, arena fall/retry, no regional clear, veteran access.');
})().catch(e=>{console.error(e);process.exitCode=1;});
