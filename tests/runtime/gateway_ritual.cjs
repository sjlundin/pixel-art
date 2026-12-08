// The Covenant Candle (docs/features/GATEWAY_RITUAL.md, src/game/gateway_ritual.js): Violet's lead, Alder's ritual as an
// arena (src/game/field.js), the candle's rules, a failed and a completed ritual, the chest's gift, Alder's grimoire in
// town, saves, and a fall inside the ritual costing the attempt only. story_field has the kit and the field build round it.
const assert=require('node:assert/strict'),load=require('../harness.cjs');
function talk(ms,role){
  const k=ms.G.map.keepers.find(k=>k.role===role);
  ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);ms.press('Enter');
  assert.equal(ms.HUB.menu.t.role,role);return k;
}
async function ready(seed){
  const ms=await load({seed});ms.META.gatewayLegacy=false;
  Object.assign(ms.META.story,{morrel:true,violet:true,gatewayLead:true});ms.META.hero='violet';ms.ward();
  talk(ms,'grandWizard');ms.press('Enter');assert(ms.gatewayActive());return ms;
}
(async()=>{
  const ms=await load();ms.META.gatewayLegacy=false;
  assert(!ms.rollChoices(true).some(c=>c.key==='amount'),'Fresh saves must earn the Duplicator');
  Object.assign(ms.META.story,{morrel:true,violet:true});ms.ward();
  assert(!ms.G.map.gates.find(g=>g.to==='woods').open);
  const v=ms.G.map.keepers.find(k=>k.hero==='violet');ms.warp(91,36);ms.tick(1);ms.press('Enter');
  assert.equal(ms.HUB.menu.t.role,'gatewayLead');ms.press('Escape');assert(!ms.META.story.gatewayLead);
  ms.press('Enter');ms.press('Enter');assert(ms.META.story.gatewayLead);assert(!ms.META.story.woodsLead);
  assert.equal(ms.HUB.menu.kind,'hall');ms.press('Enter');assert.equal(ms.G.heroKey,'violet');
  assert.equal(ms.keeperQuestMarker(v),null);
  const wizard=talk(ms,'grandWizard');assert(!ms.footBlocked(wizard.x,wizard.y),'Wizard must stand on walkable ground');
  assert(ms.mapFindRoute(ms.G.map,{x:88*16+8,y:48*16+8},wizard).length,'Wizard must be reachable from the town road');
  ms.press('Escape');assert(!ms.META.story.gatewayAccepted);
  ms.press('Enter');ms.press('Enter');assert(ms.gatewayActive());assert.equal(ms.G.arena?.kind,'ritual','The ritual is an arena');
  assert(ms.G.map.runegate.open,'Wizard admits Violet into the ritual hollow');
  ms.G.player.inv=0;ms.hurtPlayer(1);assert.equal(ms.G.map.ritual.flame,72);
  ms.hurtPlayer(1);assert.equal(ms.G.map.ritual.flame,72,'Invulnerability must protect both carrier and candle');
  ms.warp(148,92);ms.updateGatewayRitual(3);assert.equal(ms.G.map.ritual.flame,72);
  ms.updateGatewayRitual(4);assert(ms.G.map.ritual.flame>72);
  const elapsed=ms.G.map.ritual.elapsed;ms.warp(135,92);ms.updateGatewayRitual(4);
  assert.equal(ms.G.map.ritual.elapsed,elapsed,'Outside time cannot charge the gate');
  ms.updateGatewayRitual(4);assert.equal(ms.G.map.ritual.state,'failed');assert(!ms.META.story.gatewayPowered);
  assert(!ms.G.enemies.some(e=>e.ritual));assert(!ms.G.arena,'The arena ends with the attempt');
  ms.G.enemies=[];talk(ms,'grandWizard');ms.press('Enter');assert(ms.gatewayActive());
  assert.equal(ms.G.map.ritual.elapsed,0);assert.equal(ms.G.map.ritual.flame,100);
  ms.warp(148,92);ms.tick(1);assert(!ms.G.map.props.find(p=>p.name==='vault').taken,'Chest stays sealed during ritual');
  const time=ms.G.map.ritual.elapsed;ms.press('j');ms.tick(120);assert.equal(ms.G.map.ritual.elapsed,time);ms.press('j');
  // Exercise the full shortened ritual with combat ticking, independent of combat skill.
  assert.equal(ms.GATEWAY_RITUAL.duration,135);
  ms.G.player.inv=1000;ms.G.weapons={fireball:5,holy_book:5};ms.tick(8101);
  assert(ms.META.story.gatewayPowered);assert(ms.META.story.gatewayReward);assert(ms.META.unlocks.amount);
  assert.equal(ms.G.passives.amount,1);assert(ms.META.story.woodsLead);assert(ms.G.map.gates.find(g=>g.to==='woods').open);
  assert.equal(ms.G.map.ritual.state,'complete');assert(!ms.G.arena,'The arena ends with the ritual');
  const mods=ms.G.mods.amount;ms.press('Enter');ms.tick(1);assert.equal(ms.G.mods.amount,mods,'Gift cannot be claimed twice');
  ms.save();const restored=await load({storage:ms.storage});assert(restored.META.story.gatewayReward);
  restored.G.passives={};assert.equal(restored.G.mods.amount,0,'The permanent unlock is an offer, not a free passive every run');
  let offered=false;for(let i=0;i<100;i++)offered ||= restored.rollChoices(false).some(c=>c.key==='amount');assert(offered);
  restored.journal.tab='completed';assert(restored.journalEntries().some(e=>e.id==='gateway'));
  // Existing completed saves also get the town follow-up, without replaying the ritual.
  restored.journal.tab='current';assert.equal(restored.journalEntries().find(e=>e.id==='grimoire').status,'READY');
  const entry=restored.atlasEntriesFor(restored.G.map,'quests').find(e=>e.id==='grimoire');
  assert.equal(entry.target.role,'alderTown');assert.equal(restored.keeperQuestMarker(entry.target),'?');
  assert(!restored.footBlocked(entry.target.x,entry.target.y),'Alder stands on walkable town ground');
  assert(restored.mapFindRoute(restored.G.map,restored.G.player,entry.target).length,'Alder is reachable in town');
  assert(!restored.atlasMarkers(restored.G.map).some(e=>e.x===wizard.x&&e.y===wizard.y&&e.kind==='keeper'),'Alder leaves the arch');
  talk(restored,'alderTown');restored.press('Escape');assert(!restored.META.story.alderGrimoire);
  restored.press('Enter');restored.press('Enter');assert(restored.META.story.alderGrimoire);
  assert.equal(restored.HUB.menu.kind,'codex');assert.equal(restored.menuItems(restored.HUB.menu).length,7);
  assert(restored.formulaKnown('fireball'));assert(!restored.formulaKnown('holy_book'));assert(!restored.META.story.bookHandedIn);
  restored.G.weapons={fireball:5};restored.G.passives={area:1};assert(restored.evoReady('fireball'));
  restored.press('Escape');talk(restored,'alderTown');restored.press('Enter');assert.equal(restored.META.book.formulas.length,7);
  assert(!restored.atlasEntriesFor(restored.G.map,'quests').some(e=>e.id==='grimoire'));
  assert(restored.atlasMarkers(restored.G.map).some(e=>e.id==='alderTown'),'Town point of interest remains after gift');
  const gifted=await load({storage:restored.storage});assert(gifted.codexOpen());assert(gifted.META.story.alderGrimoire);
  assert.equal(gifted.META.book.formulas.length,7);
  restored.useFile(2);assert(!restored.META.story.gatewayReward);assert(!restored.META.unlocks.amount);
  assert(!restored.codexOpen());assert(!restored.META.story.alderGrimoire);
  const retry=await ready('retry');retry.save();const reload=await load({storage:retry.storage});
  assert(reload.META.story.gatewayAccepted);assert(!reload.gatewayActive());assert(!reload.META.story.gatewayPowered);
  // A fall inside the ritual costs the attempt, never the expedition (field.js arenaDefeat): the candle is out, Alder relights it.
  const deaths=retry.META.deaths;retry.G.player.hp=1;retry.G.player.inv=0;retry.hurtPlayer(1);
  assert.equal(retry.G.state,'play','A fall in the ritual ended the expedition');assert(!retry.G.ended);assert(!retry.gatewayActive());
  assert.equal(retry.G.map.ritual.state,'failed');assert(!retry.G.arena);assert(!retry.G.enemies.some(e=>e.ritual));
  assert.equal(retry.G.arenaFalls,1);assert.equal(retry.META.deaths,deaths+1);assert.equal(retry.G.player.hp,retry.G.player.maxHp);
  assert(!retry.META.story.gatewayPowered);
  retry.G.enemies=[];talk(retry,'grandWizard');retry.press('Enter');assert(retry.gatewayActive());assert.equal(retry.G.arena?.kind,'ritual');
  assert.equal(retry.G.map.ritual.elapsed,0);assert.equal(retry.G.map.ritual.flame,100);
  const powered=await ready('powered');powered.warp(148,92);powered.stopGatewayRitual(true);powered.save();
  const pending=await load({storage:powered.storage});assert(pending.G.map.runegate.open);assert(!pending.META.story.gatewayReward);
  pending.G.passives={heart:1,might:1,area:1,cooldown:1};pending.warp(148,92);pending.tick(1);
  assert(pending.META.unlocks.amount);assert.equal(pending.G.passives.amount,1,'Full passive slots cannot lose the gift');
  const legacy=ms.parseMeta(JSON.stringify({hero:'violet',story:{morrel:true,violet:true,woodsLead:true}}));
  assert(legacy.gatewayLegacy);assert(legacy.story.woodsLead);assert(!legacy.story.gatewayReward);
  // Exact spawn budget with no kills: cap holds; all 6 phases remain finite.
  const cap=await ready('cap');cap.warp(148,92);
  cap.updateGatewayRitual(.01);
  const summoned=cap.G.enemies.find(e=>e.ritual),xp=cap.ETYPES[summoned.type].xp;
  cap.damageEnemy(summoned,1e6);assert.equal(cap.G.pickups.filter(p=>p.kind.startsWith('gem')).reduce((sum,p)=>sum+p.v,0),xp*2,'Short ritual supports build growth through actual kill drops');
  cap.G.pickups=[];
  for(let i=0;i<134;i++)cap.updateGatewayRitual(1);
  assert.equal(cap.G.enemies.filter(e=>!e.dead).length,36);assert.equal(cap.G.map.ritual.phase,5);
  assert(cap.G.enemies.every(e=>e.dmg===1));
  assert.equal(cap.G.map.ritual.state,'active');cap.updateGatewayRitual(1);assert.equal(cap.G.map.ritual.state,'complete');
  console.log('PASS: shortened ritual as an arena, candle rules, retry, a fall costing the attempt, town recruitment, reachable quest marker, permanent grimoire recipes, reload and save isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
