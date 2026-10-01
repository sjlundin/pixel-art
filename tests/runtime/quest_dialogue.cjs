const assert=require('node:assert/strict'),load=require('../harness.cjs');
function keeper(ms,role){return ms.G.map.keepers.find(k=>k.role===role);}
function open(ms,k){
  ms.G.pickups=[];ms.G.enemies=[];ms.warp((k.x-8)/16,(k.y-8)/16);ms.tick(1);
  assert.equal(ms.HUB.near,k);ms.press('Enter');assert(ms.HUB.menu);ms.render();
  return ms.menuItemState(ms.HUB.menu,ms.menuItems(ms.HUB.menu)[0]);
}
(async()=>{
  const ms=await load();
  let tam=keeper(ms,'gateLead');assert.equal(ms.keeperQuestMarker(tam),'!');
  assert.match(open(ms,tam).action,/ACCEPT LEAD/);assert(!ms.META.story.gateLead);
  ms.press('Escape');assert(!ms.META.story.gateLead);assert.equal(ms.keeperQuestMarker(tam),'!');
  open(ms,tam);ms.press('Enter');assert(ms.META.story.gateLead);assert.equal(ms.HUB.menu,null);
  assert.match(ms.G.banner.msg,/ACCEPTED/);assert.equal(ms.keeperQuestMarker(tam),null);
  assert.equal(open(ms,tam).status,'ACTIVE');ms.press('Enter');assert.equal(ms.HUB.menu,null);

  let morrel=keeper(ms,'morrel');assert.equal(ms.keeperQuestMarker(morrel),'!');
  assert.match(open(ms,morrel).action,/ACCEPT QUEST/);assert(!ms.META.story.errand);
  ms.press('q');assert(!ms.META.story.errand);
  open(ms,morrel);ms.press('Enter');assert(ms.META.story.errand);assert.equal(ms.HUB.menu,null);
  assert.equal(ms.keeperQuestMarker(morrel),null);
  assert.equal(ms.keeperQuestMarker(tam),null,'An obsolete lead must not show a new marker');
  assert.equal(open(ms,morrel).action,'ENTER: CLOSE');
  const story=JSON.stringify(ms.META.story);ms.press('Enter');assert.equal(ms.HUB.menu,null);
  assert.equal(JSON.stringify(ms.META.story),story,'Closing a reminder must not advance a quest');
  Object.assign(ms.META,ms.parseMeta(JSON.stringify(ms.META)));ms.ward();morrel=keeper(ms,'morrel');
  assert.equal(open(ms,morrel).status,'ACTIVE','Loaded accepted quests must not need reacceptance');ms.press('Enter');
  for(const b of ms.G.map.beacons){ms.warp(b.tx,b.ty);ms.G.enemies=[];ms.tick(1);}
  assert.equal(ms.keeperQuestMarker(morrel),'?');assert.match(ms.keeperInteractionPrompt(morrel),/READY TO FINISH/);
  assert.match(open(ms,morrel).action,/BRING MORREL HOME/);ms.press('Enter');
  assert(ms.META.story.morrel);assert.equal(ms.HUB.menu,null);assert.equal(ms.G.state,'choice');ms.press('Escape');assert.equal(ms.G.state,'play');
  assert.equal(ms.keeperQuestMarker(morrel),null,'Hidden keepers must not leave markers');

  ms.ward();const town=keeper(ms,'morrelTown');assert.equal(ms.keeperQuestMarker(town),'!');
  assert.equal(open(ms,town).status,'NEW');ms.press('Enter');assert(ms.META.story.bossLead);
  assert.equal(ms.HUB.menu,null);assert.equal(open(ms,town).status,'ACTIVE');ms.press('Enter');
  const violet=keeper(ms,'violetRescue');assert.equal(ms.keeperQuestMarker(violet),'!');
  open(ms,violet);ms.press('Enter');assert(ms.META.story.rescue);assert.equal(ms.HUB.menu,null);
  assert.equal(ms.keeperQuestMarker(violet),null);

  // Exploration-first progress can be turned in without first accepting an offer.
  const explorer=await load();explorer.META.story.beacons=true;
  assert.equal(open(explorer,keeper(explorer,'morrel')).status,'READY');explorer.press('Enter');
  assert(explorer.META.story.morrel);assert(!explorer.META.story.errand);

  const woods=await load();woods.META.camps.lanternrest=1;woods.start('lanternrest');
  woods.G.player.inv=1000;woods.G.spawnT=1000;woods.G.weapons={};
  const rowan=woods.G.map.keepers.find(k=>k.errand==='tools'&&k.node===-1);
  assert.equal(woods.keeperQuestMarker(rowan),'!');open(woods,rowan);woods.press('Escape');
  assert(!woods.G.map.errands.tools.started);open(woods,rowan);woods.press('Enter');
  assert(woods.G.map.errands.tools.started);assert.equal(woods.HUB.menu,null);
  assert.equal(open(woods,rowan).status,'ACTIVE');woods.press('Enter');
  for(const k of woods.G.map.keepers.filter(k=>k.errand==='tools'&&k.node>=0)){open(woods,k);woods.press('Enter');}
  assert.equal(woods.keeperQuestMarker(rowan),'?');open(woods,rowan);woods.press('Enter');
  assert.equal(woods.G.acorns,12);assert.equal(woods.HUB.menu,null);
  assert.equal(open(woods,rowan).status,'DONE');woods.press('Enter');assert.equal(woods.G.acorns,12);

  const book=await load();book.META.regions.woods={clears:1};
  const elwin=book.G.map.keepers.find(k=>k.menu==='unlocks');assert.equal(book.keeperQuestMarker(elwin),'!');
  book.menu('unlocks');book.press('Escape');assert(!book.META.story.bookLead);
  book.menu('unlocks');book.press('Enter');assert(book.META.story.bookLead);assert.equal(book.HUB.menu,null);
  assert.equal(book.keeperQuestMarker(elwin),null);book.menu('unlocks');
  assert.equal(book.menuItemState(book.HUB.menu,book.menuItems(book.HUB.menu)[0]).action,'ENTER: CLOSE');book.press('Enter');
  book.META.story.bookRecovered=true;assert.equal(book.keeperQuestMarker(elwin),'?');
  book.menu('unlocks');book.press('Enter');assert(book.META.story.bookHandedIn);assert.equal(book.HUB.menu,null);
  assert.equal(book.keeperQuestMarker(elwin),null);
  console.log('PASS: offers do not auto-accept, decline/reopen, accept-and-close, active reminders, saved state, exploration-first turn-in, important markers, optional rewards and book hand-in.');
})().catch(e=>{console.error(e);process.exitCode=1;});
