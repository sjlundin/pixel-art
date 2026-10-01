const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{
 const browser=await launch();try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await openGame(page,'progression-contract');
  const out=shotDir('progression-contract');
  const shot=async name=>{await page.evaluate(()=>{__MS.trace.text=[];__MS.render();});await page.screenshot({path:path.join(out,name+'.png')});};
  const setup=async()=>page.evaluate(()=>{
   const m=__MS;m.useFile(1);m.META.acorns=100;m.META.regions={};m.META.heroClears={};m.META.camps={};
   Object.assign(m.META.story,{morrel:true,violet:true,gatewayReward:true,woodsLead:true,bookRecovered:false,bookHandedIn:false,fern:false,woods_tools:false,woods_lanterns:false});
   m.META.unlocks.amount=true;m.save();m.start('ward');if(m.G.waypointTutorial)m.press('Enter');m.warp(88,60);
   const g=m.G;g.spawnT=10000;g.player.inv=10000;g.weapons={slash:5};g.passives={amount:1};g.mods.amount=1;g.level=12;g.acorns=73;
   g.maps.woods=m.buildWorld('woods');g.maps.woods.campState='restored';g.maps.woods.lodgeState='rescued';
   for(const e of Object.values(g.maps.woods.errands)){e.started=true;e.done=true;e.found=[0,1,2];}
   g.carriedBook=true;g.cleared=['meadow'];for(const k of g.cleared){g.reg[k].state='cleared';g.reg[k].clearT=100;}
   g.choiceAt=.01;m.tick(2);
  });
  await shot('01-title');
  await page.keyboard.press('Enter');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.screen),'run');
  for(const [label,w,h] of [['normal',1440,810],['compact',640,360]]){
   await page.setViewportSize({width:w,height:h});await setup();await shot(label+'-02-all-rewards');
   const trace=await page.evaluate(()=>__MS.trace.text);
   for(const s of ['CARRY HOME TO SECURE','Lost book (then give it to Elwin)','Ranger Journal (unlocks Fern at home)','Restored Lanternrest camp',"Rowan's restored toolkit",'Mirror Spring lanterns'])assert(trace.map(t=>t.str).join(' ').includes(s),s);
   const footer=trace.find(t=>t.str==='ARROWS / ENTER: CHOOSE   ESC: CONTINUE');assert(footer);
   assert(trace.filter(t=>(t.x===40||t.x===500)&&t!==footer).every(t=>t.y<326),'Reward columns must finish above buttons');
   assert(footer.x+footer.str.length*footer.size<=680&&footer.y+footer.size<=522,'Choice footer must clear Performance');
   await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
   await page.keyboard.press('p');await shot(label+'-03-pause-contract');await page.keyboard.press('p');
   await page.keyboard.press('j');
   if(await page.evaluate(()=>__MS.journal.tab==='completed'))await page.keyboard.press('ArrowLeft');
   const index=await page.evaluate(()=>__MS.journalEntries().findIndex(e=>e.id==='book'));
   for(let i=0;i<index;i++)await page.keyboard.press('ArrowDown');await shot(label+'-04-carried-book-journal');
   assert((await page.evaluate(()=>__MS.journalEntries()[__MS.journal.sel].lifetime)).startsWith('CARRY HOME'));
   await page.keyboard.press('ArrowRight');
   const completed=await page.evaluate(()=>__MS.journalEntries().findIndex(e=>e.id==='gateway'));
   for(let i=0;i<completed;i++)await page.keyboard.press('ArrowDown');await shot(label+'-05-permanent-gateway-journal');
   await page.keyboard.press('j');
   await page.evaluate(()=>{const g=__MS.G;g.player.inv=0;g.mods.guardCd=0;g.mods.revives=0;__MS.hurtPlayer(9999);});
   await shot(label+'-06-death-result');
   const deathBank=await page.evaluate(()=>__MS.META.acorns);assert(deathBank>100);
   assert.equal(await page.evaluate(()=>__MS.META.story.bookRecovered),false);
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.G.level),1);
   assert.equal(await page.evaluate(()=>!!__MS.META.camps.lanternrest),false);
   await setup();const box=await page.locator('#game').boundingBox();
   await page.mouse.click(box.x+135/480*box.width,box.y+188/270*box.height);
   assert.equal(await page.evaluate(()=>__MS.G.state),'clear');await page.evaluate(()=>__MS.G.clearT=2);await shot(label+'-07-home-result');
   assert(await page.evaluate(()=>__MS.META.story.bookRecovered&&__MS.META.story.fern&&__MS.META.story.woods_tools&&__MS.META.story.woods_lanterns));
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.G.level),1);
   await page.evaluate(()=>__MS.menu('records'));
   for(let i=0;i<8;i++)await page.keyboard.press('ArrowDown');await shot(label+'-08-records');await page.keyboard.press('Escape');
   await page.evaluate(()=>{const k=__MS.G.map.keepers.find(k=>k.hero==='violet');__MS.HUB.near=k;});
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.HUB.menu?.kind),'hall');
   await shot(label+'-09-mastery');await page.keyboard.press('Escape');
   await page.evaluate(()=>__MS.menu('levelup'));await shot(label+'-10-temporary-upgrades');
   await setup();await page.keyboard.press('Escape');
   await page.evaluate(()=>{const m=__MS;m.travelGate(m.G.map.gates.find(g=>g.to==='woods'));m.HUB.near=m.G.map.keepers.find(k=>k.errand==='tools'&&k.node===-1);});
   await page.keyboard.press('Enter');await shot(label+'-11-toolkit-discovery');await page.keyboard.press('Escape');
   await page.evaluate(()=>{__MS.HUB.near=__MS.G.map.keepers.find(k=>k.role==='lanternrest');});
   await page.keyboard.press('Enter');await shot(label+'-12-restored-camp');await page.keyboard.press('Escape');
  }
  await setup();await page.evaluate(()=>{__MS.G.cleared.push('woods');__MS.G.reg.woods.state='cleared';});
  await shot('compact-11-woods-clear-route');
  assert(!(await page.evaluate(()=>__MS.trace.text)).some(t=>t.str==='Restored Lanternrest camp'));
  await setup();await page.keyboard.press('Escape');await page.keyboard.press('p');await page.keyboard.press('t');
  assert.equal(await page.evaluate(()=>__MS.screen),'title');const bank=await page.evaluate(()=>__MS.META.acorns);
  await page.keyboard.press('Enter');await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.META.acorns),bank);
  assert.equal(await page.evaluate(()=>__MS.G.carriedBook),false);
  await setup();await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  await page.keyboard.press('Enter');await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>__MS.META.acorns),100);assert.equal(await page.evaluate(()=>__MS.G.level),1);
  assert.equal(await page.evaluate(()=>!!__MS.META.regions.woods),false);assert(await page.evaluate(()=>__MS.META.unlocks.amount));
  for(const compact of [false,true]){
   await page.setViewportSize(compact?{width:640,height:360}:{width:1440,height:810});
   await page.evaluate(()=>{const m=__MS;Object.assign(m.META.story,{errand:true,beacons:true,morrel:false});m.save();m.ward();});
   await page.keyboard.press('j');
   if(await page.evaluate(()=>__MS.journal.tab==='completed'))await page.keyboard.press('ArrowLeft');
   const index=await page.evaluate(()=>__MS.journalEntries().findIndex(e=>e.id==='beacons'));
   for(let i=0;i<index;i++)await page.keyboard.press('ArrowDown');
   await shot(`${compact?'compact':'normal'}-beacon-retry-milestone`);
   assert(await page.evaluate(()=>__MS.G.map.beacons.every(b=>!b.lit)));
   assert((await page.evaluate(()=>__MS.trace.text.map(t=>t.str).join(' '))).includes('Beacon milestone complete.'));
   await page.keyboard.press('j');
  }
  assert.deepEqual(errors,[]);console.log('PASS: normal/compact lifetime screens, all five discoveries, keyboard continue/abandon/restart, pointer home, death banking and browser reload.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
