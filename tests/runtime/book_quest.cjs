const assert=require('node:assert/strict'),load=require('../harness.cjs');
function library(ms){ms.menu('unlocks');return ms.menuItems(ms.HUB.menu);}
function quest(ms){const items=library(ms);ms.HUB.menu.sel=items.findIndex(i=>i.action==='book');assert(ms.HUB.menu.sel>=0);ms.press('Enter');}
function prepareWoods(ms){ms.META.camps.lanternrest=1;ms.start('lanternrest');if(ms.G.waypointTutorial)ms.press('Enter');ms.G.player.inv=1000;ms.G.spawnT=1000;ms.G.weapons={};}
function retrieve(ms){
  const g=ms.G,v=g.map.props.find(p=>p.name==='vault');
  // The book cannot be collected through the sealed archive, even with a stale position.
  ms.warp(v.tx,v.ty);ms.tick(1);assert(!g.carriedBook);assert(!v.taken);
  for(const b of g.map.beacons){ms.warp(b.tx,b.ty);ms.tick(1);}
  assert(g.map.runegate.open);ms.warp(v.tx,v.ty);ms.tick(1);
  assert(g.carriedBook);assert(v.taken);assert(!ms.META.story.bookRecovered);
  if(g.state==='levelup')ms.press('1');g.pickups=[];
}
function home(ms){const c=ms.G.map.camp;ms.warp(c.tx,c.ty+1);ms.tick(1);ms.press('Enter');ms.press('Enter');assert.equal(ms.G.state,'choice');ms.choose('home');}
(async()=>{
  const ms=await load();
  assert(!ms.codexOpen());ms.press('c');assert.equal(ms.HUB.menu,null);
  assert(!library(ms).some(i=>i.key==='holy_book'||i.action));ms.press('Escape');
  ms.G.weapons={slash:5};ms.G.passives={might:1};assert(!ms.evoReady('slash'));
  assert(!ms.rollChoices(false).some(c=>c.type==='evo'));
  ms.META.regions.woods={clears:1,best:90};quest(ms);assert(ms.META.story.bookLead);ms.press('Escape');
  prepareWoods(ms);retrieve(ms);
  const carried=ms.G;ms.G.player.inv=0;ms.G.mods.guardCd=0;ms.G.mods.revives=0;ms.hurtPlayer(9999);
  assert.equal(carried.state,'over');assert(!ms.META.story.bookRecovered);assert(!ms.codexOpen());
  ms.ward();prepareWoods(ms);retrieve(ms);ms.press('p');ms.press('q');
  assert(!ms.META.story.bookRecovered);assert(!ms.G.carriedBook,'Abandoning loses the carried book');
  ms.ward();prepareWoods(ms);retrieve(ms);home(ms);
  assert(ms.META.story.bookRecovered);assert(!ms.META.story.bookHandedIn);assert(!ms.codexOpen());
  ms.ward();const acorns=ms.META.acorns;quest(ms);
  assert.equal(ms.META.acorns,acorns);assert(ms.META.unlocks.holy_book);assert(ms.codexOpen());assert.equal(ms.META.book.formulas.length,8);
  assert(!library(ms).some(i=>i.action==='book'||i.key==='holy_book'));ms.press('Escape');
  ms.press('c');assert.equal(ms.HUB.menu.kind,'codex');assert.equal(ms.menuItems(ms.HUB.menu).length,8);
  const time=ms.G.time;ms.tick(120);assert.equal(ms.G.time,time);ms.render();ms.press('ArrowRight');ms.render();ms.press('Escape');
  ms.G.weapons={slash:5,star:5};ms.G.passives={might:1,cooldown:1};assert(ms.evoReady('slash'));assert(!ms.evoReady('star'));
  assert(ms.rollChoices(false).some(c=>c.type==='evo'&&c.key==='slash'));
  const restored=ms.parseMeta(JSON.stringify(ms.META));assert(restored.story.bookHandedIn);assert.equal(restored.book.formulas.length,8);
  prepareWoods(ms);const v=ms.G.map.props.find(p=>p.name==='vault');ms.openGate(ms.G.map.runegate);ms.warp(v.tx,v.ty);ms.tick(1);assert(!ms.G.carriedBook);
  const old=ms.parseMeta(JSON.stringify({unlocks:{holy_book:true},runs:5}));
  assert(old.book.legacy);assert(old.unlocks.holy_book);assert(!old.story.bookHandedIn);
  Object.assign(ms.META,old);assert(ms.codexOpen());assert(Object.keys(ms.EVOS).every(ms.formulaKnown));
  assert(!ms.parseMeta(null).book.legacy);assert(!ms.parseMeta('broken').book.legacy);
  const weird=ms.parseMeta(JSON.stringify({book:{version:1,formulas:['slash','slash','bogus'],pages:null}}));assert.equal(weird.book.formulas.length,1);assert.equal(weird.book.pages.length,0);
  // Exploration can find the book without an Elwin lead or a guardian clear.
  Object.assign(ms.META,ms.parseMeta(null));ms.META.journey.owned=true;ms.META.story.gateLead=true;
  prepareWoods(ms);retrieve(ms);home(ms);ms.ward();quest(ms);assert(ms.codexOpen());assert(!ms.META.regions.woods);
  ms.useFile(2);assert(!ms.codexOpen());assert(!ms.META.story.bookRecovered);
  console.log('PASS: fresh secrecy, sealed archive, beacon retrieval, death/retry, safe return and hand-in, free single reward, Codex paging/pause, learned-only evolutions, reload parsing, legacy access, exploration-first and slot isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
