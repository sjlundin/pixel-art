// The story chain from Tam's gate to the Woods (docs/features/FARM_STORY.md): Morrel, the King's ring and Violet, the
// Covenant Candle and Alder's chest, the Fallen Oak trail burnt open with the Ember Lantern, the western gate on foot,
// Lanternrest's defence (an arena), the Hollow Oak waiting on the camp, home-only completion and the locked departures.
const assert=require('node:assert/strict'),load=require('../harness.cjs');
const talk=(ms,role,confirm=true)=>{
 const k=ms.G.map.keepers.find(k=>k.role===role);
 assert(k,role);ms.G.pickups=[];ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);
 assert.equal(ms.HUB.near?.role,role);ms.press('Enter');if(confirm)ms.press('Enter');
};
function clearCamp(ms){
 talk(ms,'lanternrest');assert.equal(ms.G.map.campState,'fighting');
 // the defence is an arena from the clean kit, so the hero is disarmed again: only the blows below may land
 ms.tick(1);assert.equal(ms.G.arena?.kind,'camp','The camp defence is an arena');ms.G.weapons={};ms.G.projectiles=[];
 const guards=ms.G.enemies.filter(e=>e.campGuard);assert.equal(guards.length,6);
 const other=ms.spawnEnemy('slime',ms.G.player.x+20,ms.G.player.y);ms.damageEnemy(other,1e6);
 assert.equal(ms.G.map.campKills,0,'Unrelated kills must not complete camp');
 for(const e of guards)ms.damageEnemy(e,1e6);
 ms.damageEnemy(guards[0],1e6);assert.equal(ms.G.map.campKills,6,'Duplicate kill credited');
 assert.equal(ms.G.map.campState,'cleared');assert(!ms.META.camps.lanternrest);
 talk(ms,'lanternrest');assert.equal(ms.G.arena,null,'The arena ends with the defence');
 assert.equal(ms.G.state,'choice');assert(ms.G.choice.atCamp);
 assert.equal(ms.G.reg.woods.state,'sleep');assert(!ms.G.cleared.includes('woods'));
}
(async()=>{
 const ms=await load();
 for(const legacy of [false,true]){
  const locked=await load({onboarding:!legacy}),menu={kind:'setout',t:{}};
  const trail=locked.menuItems(menu).find(i=>i.key==='woodsTrail');assert(trail&&!trail.open);
  assert.match(locked.menuItemState(menu,trail).reason,legacy?/Rescue Violet/:/Covenant Candle.*chest/);
 }
 assert.match(ms.worldObjective(),/TAM/);talk(ms,'gateLead');assert(ms.META.story.gateLead);assert.equal(ms.HUB.menu,null);
 assert.match(ms.worldObjective(),/FIND MORREL/);talk(ms,'morrel');assert.equal(ms.HUB.menu,null);
 for(const b of ms.G.map.beacons){ms.warp(b.tx,b.ty);ms.tick(1);}
 talk(ms,'morrel');assert.equal(ms.G.state,'choice');ms.press('Enter');assert.equal(ms.G.state,'clear');assert(ms.META.story.morrel);
 ms.ward();talk(ms,'morrelTown');assert.equal(ms.HUB.menu,null);talk(ms,'violetRescue');
 // Her request seals the King's ring: skip the 40 s summoning, wait out his entrance, fell him, and take the
 // post-boss choice home so the clear is banked (the crypt's seal breaks with it).
 assert.equal(ms.G.arena?.kind,'ring');ms.G.player.inv=1000;ms.G.arena.left=0;ms.tick(1);
 for(let i=0;i<600&&ms.G.bossIntro;i++)ms.tick(1);
 const kings=ms.G.enemies.filter(e=>e.boss);assert.equal(kings.length,1);for(const b of kings)ms.damageEnemy(b,1e6);
 assert(ms.META.story.violet);
 ms.tick(120);assert.equal(ms.G.arena,null);assert.equal(ms.G.state,'choice');ms.press('Enter');assert.equal(ms.G.state,'clear');
 assert.equal(ms.META.regions.meadow.clears,1);ms.ward();assert(ms.kingFallen());
 const v=ms.G.map.keepers.find(k=>k.hero==='violet');ms.warp((v.x-8)/16,(v.y-8)/16);ms.tick(1);ms.press('Enter');
 assert.equal(ms.HUB.menu.t.role,'gatewayLead');ms.press('Enter');assert(ms.META.story.gatewayLead);
 assert(!ms.META.story.woodsLead,'The summoning comes before Violet grants the Woods lead');
 assert.equal(ms.HUB.menu.kind,'hall');ms.press('Enter');assert.equal(ms.G.heroKey,'violet');
 talk(ms,'grandWizard');ms.warp(148,92);ms.G.player.inv=1000;ms.tick(8102);
 assert(ms.META.story.gatewayReward);ms.press('Enter');
 assert(ms.spawnPoints().find(p=>p.key==='woodsTrail').open);
 // Follow the on-foot quest route from town, without repeating Kingshill or risking the run.
 ms.ward();talk(ms,'alderTown');assert(ms.META.story.alderGrimoire);ms.press('Escape');
 const west=ms.G.map.gates.find(g=>g.to==='woods');assert(west.open,'Route must persist on the next outing');
 // Thorns wall the trail to that gate until the Ember Lantern burns them. The lantern is the crypt's armory prize
 // (field_slice.cjs opens that chest); here it is handed over and the wall is burnt for good.
 const wall=ms.G.map.brambles.filter(b=>b.pocket==='trail'),solid=b=>ms.G.map.solid[b.ty*ms.G.map.tw+b.tx];
 assert(wall.length&&wall.every(b=>solid(b)===1)&&!ms.trailOpen(),'Thorns must wall the trail before the lantern');
 ms.warp(wall[3].tx+2,wall[3].ty);ms.tick(1);assert.match(ms.worldObjective(),/SUNKEN CRYPT/);
 ms.giveLantern();ms.tick(70);ms.press('Enter');assert.match(ms.worldObjective(),/BURN THE THORNS/);
 ms.G.player.inv=1000;ms.G.player.face={x:-1,y:0};assert(ms.throwEmber());ms.tick(240);
 assert(wall.every(b=>b.ash&&solid(b)===0),'The fire must clear the whole wall');assert(ms.META.story.ember_trail&&ms.trailOpen());
 ms.warp(west.tx,west.ty);ms.tick(1);
 assert.match(ms.worldObjective(),/WESTERN GATE/);
 assert.equal(ms.G.reg.meadow.state,'sleep');assert.equal(ms.G.risk,false);
 assert.equal(ms.G.nearGate,west);ms.press('Enter');
 assert.equal(ms.G.regionKey,'woods');assert.equal(ms.G.level,1);assert.equal(ms.G.risk,false);
 ms.G.player.inv=1000;ms.G.weapons={};
 ms.toStone();ms.tick(1);assert.equal(ms.G.reg.woods.state,'sleep','Boss must wait for camp');assert(!ms.G.arena);
 clearCamp(ms);ms.render();ms.press('ArrowRight');ms.press('Enter');assert.equal(ms.G.state,'play');assert.equal(ms.G.risk,false);assert(ms.G.map.gates.filter(g=>g.to!=='meadow').every(g=>!g.open),'Camp opened unfinished regions');
 ms.press('h');ms.press('Enter');ms.tick(181);assert(ms.META.camps.lanternrest);assert(!ms.META.regions.woods);
 ms.ward();ms.start('lanternrest');assert.equal(ms.G.regionKey,'woods');assert.equal(ms.G.map.campState,'restored');
 assert.equal(ms.G.risk,false);ms.G.player.inv=1000;ms.toStone();ms.tick(1);assert.equal(ms.G.reg.woods.state,'awake');assert.equal(ms.G.arena?.kind,'ring','The Hollow Oak wakes in its ring');
 const locked=await load();locked.start('lanternrest');assert.equal(locked.G.regionKey,'meadow');
 const lockedWest=locked.G.map.gates.find(g=>g.to==='woods');
 assert(lockedWest.open);assert.equal(locked.travelGate(lockedWest),true);
 const direct=await load();Object.assign(direct.META.story,{morrel:true,violet:true,woodsLead:true});
 direct.start('woodsTrail');assert.equal(direct.G.regionKey,'woods');assert.equal(direct.G.risk,false);
 const veteran=await load();veteran.META.story.violet=true;veteran.META.hero='violet';veteran.META.regions.woods={clears:1};veteran.ward();
 assert(veteran.META.story.woodsLead);assert(veteran.META.camps.lanternrest);veteran.start('lanternrest');assert.equal(veteran.G.regionKey,'woods');
 console.log('PASS: full gate-to-Violet chain, woodland lead and hero selection, the thorn wall burnt open, fresh trail run, camp encounter as an arena, boss gating, home-only completion, safe unlock and locked departures.');
})().catch(e=>{console.error(e);process.exitCode=1;});
