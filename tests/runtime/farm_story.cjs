// The meadow quests and town companions (docs/features/FARM_STORY.md): Morrel's note and beacons, the safe return and
// tonic, the town lead, the King gated behind Violet's request, her rescue in the King's ring (an arena: the
// summoning skipped, the boss intro waited out), hero selection in the square, the apothecary and the optional spring.
const assert=require('node:assert/strict'),load=require('../harness.cjs');
(async()=>{
 const ms=await load(),g=()=>ms.G;
 const talk=role=>{const k=g().map.keepers.find(k=>k.role===role);ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);assert.equal(ms.HUB.near.role,role);ms.press('Enter');ms.press('Enter');};
 ms.menu('shop','apothecary');assert.equal(ms.HUB.menu.kind,'note');ms.press('Escape');
 ms.toStone();ms.tick(1);assert.equal(g().reg.meadow.state,'sleep');
 talk('morrel');assert.ok(!ms.META.story.morrel);assert.equal(ms.HUB.menu,null);
 for(const b of g().map.beacons){ms.warp(b.tx,b.ty);ms.tick(1);}
 assert.equal(g().reg.meadow.beacons,3);assert.ok(g().map.runegate.open);assert.ok(ms.META.story.beacons);assert.ok(!ms.META.story.water);
 talk('morrel');assert.ok(ms.META.story.morrel);assert.equal(ms.META.boosts.tonic,1);assert.equal(g().state,'choice');ms.press('Escape');assert.equal(g().state,'play');assert.equal(ms.META.deaths,0);
 ms.ward();talk('morrelTown');assert.ok(ms.META.story.bossLead);assert.equal(ms.HUB.menu,null);
 assert.equal(ms.META.boosts.tonic,1);
 ms.menu('shop','apothecary');assert.equal(ms.HUB.menu.kind,'note');assert.match(ms.HUB.menu.t.line,/Closed until Violet is safe/);ms.press('Escape');
 ms.toStone();ms.tick(1);assert.equal(g().reg.meadow.state,'sleep');
 talk('violetRescue');assert.ok(ms.META.story.rescue);assert.equal(g().reg.meadow.state,'awake');
 // her request seals the King's ring: skip the 40 s summoning, then let his entrance play out before he can be hurt
 assert.equal(g().arena?.kind,'ring');g().player.inv=1000;g().arena.left=0;ms.tick(1);
 for(let i=0;i<600&&g().bossIntro;i++)ms.tick(1);
 const bosses=g().enemies.filter(e=>e.boss);assert.equal(bosses.length,1);
 for(const e of bosses)ms.damageEnemy(e,1e9);
 assert.ok(ms.META.story.violet);assert.ok(ms.HEROES.violet.unlock.test());
 assert.equal(ms.keeperQuestMarker(g().map.keepers.find(k=>k.role==='morrelTown')),null);
 const fountain=g().map.keepers.find(k=>k.role==='morrelTown');ms.warp((fountain.x-8)/16,(fountain.y-8)/16);ms.tick(1);assert.notEqual(ms.HUB.near,fountain);
 ms.ward();
 const violet=g().map.keepers.find(k=>k.hero==='violet');ms.warp((violet.x-8)/16,(violet.y-8)/16);ms.tick(1);assert.equal(ms.HUB.near.hero,'violet');ms.press('Enter');ms.render();ms.press('Enter');ms.press('Enter');assert.equal(ms.META.hero,'violet');assert.equal(g().heroKey,'violet');
 const pip=g().map.keepers.find(k=>k.hero==='pip');ms.warp((pip.x-8)/16,(pip.y-8)/16);ms.tick(1);ms.press('Enter');ms.press('Enter');assert.equal(g().heroKey,'pip');
 const shop=g().map.keepers.find(k=>k.shop==='apothecary');assert.equal(shop.npc,'garden_morrel');
 ms.warp((shop.x-8)/16,(shop.y-8)/16);ms.tick(1);assert.equal(ms.HUB.near,shop);ms.press('Enter');assert.equal(ms.HUB.menu.kind,'shop');ms.press('Escape');
 const legacy=await load();legacy.META.story.morrel=true;legacy.META.regions.meadow={clears:1};legacy.menu('shop','apothecary');assert.equal(legacy.HUB.menu.kind,'shop');
 // The spring is an optional heal and never a quest requirement.
 ms.warp(43,60);ms.tick(1);g().player.hp=1;talk('spring');assert.equal(g().player.hp,g().player.maxHp);assert.equal(ms.HUB.menu,null);
 g().player.hp=1;talk('spring');assert.equal(g().player.hp,1);
 console.log('PASS: beacon quest without water, safe return, town lead, boss gating, Violet recruitment, direct hero switching, shop access and optional single-use spring.');
})().catch(e=>{console.error(e);process.exitCode=1;});
