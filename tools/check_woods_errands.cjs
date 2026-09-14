const assert=require('node:assert/strict'),load=require('./weapon_harness.cjs');
function talk(ms,id,node=-1){
 const k=ms.G.map.keepers.find(k=>k.errand===id&&k.node===node);assert(k);
 ms.G.pickups=[];ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);
 assert.equal(ms.HUB.near,k);ms.press('Enter');ms.press('Enter');
 if(ms.HUB.menu)ms.press('Escape');
}
async function setup(){const ms=await load();ms.META.camps.lanternrest=1;ms.start('lanternrest');ms.G.player.inv=1000;ms.G.spawnT=1000;ms.G.weapons={};return ms;}
async function finish(ms,id){talk(ms,id);for(let i=0;i<3;i++)talk(ms,id,i);talk(ms,id);}
(async()=>{
 const ms=await setup(),g=ms.G;
 await finish(ms,'tools');assert.equal(g.acorns,12);talk(ms,'tools');assert.equal(g.acorns,12);
 assert(!ms.META.story.woods_tools);assert(!g.map.props.some(p=>p.name.startsWith('ww_lost_tools')));
 g.player.hp=1;await finish(ms,'lanterns');assert.equal(g.acorns,20);assert.equal(g.player.hp,g.player.maxHp);
 g.player.hp=1;talk(ms,'lanterns');assert.equal(g.player.hp,1,'Repeated blessing');
 assert(g.map.props.filter(p=>p.name==='ww_spring_lantern').every(p=>p.d.a==='lit'));
 assert(!g.cleared.includes('woods'));
 const camp=g.map.keepers.find(k=>k.role==='lanternrest');ms.warp((camp.x-8)/16,(camp.y-8)/16);ms.tick(1);ms.press('Enter');ms.press('Enter');ms.choose('home');
 assert(ms.META.story.woods_tools&&ms.META.story.woods_lanterns);
 ms.ward();ms.start('lanternrest');assert(g!==ms.G);assert(ms.G.map.errands.tools.done);
 const amount=ms.G.acorns;talk(ms,'tools');assert.equal(ms.G.acorns,amount,'Banked errand rewarded twice');
 ms.G.player.hp=1;talk(ms,'lanterns');assert.equal(ms.G.player.hp,ms.G.player.maxHp);
 const loss=await setup();await finish(loss,'tools');loss.G.player.inv=0;loss.G.mods.guardCd=0;loss.G.mods.revives=0;loss.hurtPlayer(9999);
 assert(!loss.META.story.woods_tools);loss.ward();loss.start('lanternrest');assert(!loss.G.map.errands.tools.done);
 console.log('PASS: both optional errands, single rewards, per-run heal, visual states, safe banking, failure/retry and no regional clear.');
})().catch(e=>{console.error(e);process.exitCode=1;});
