const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{const browser=await launch();try{
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));await openGame(page,'ui-hierarchy');
 const click=async(x,y)=>{const b=await page.locator('#game').boundingBox();await page.mouse.click(b.x+x/960*b.width,b.y+y/540*b.height);};
 const shot=async name=>{await page.evaluate(()=>{__MS.trace.text=[];__MS.render();});await page.screenshot({path:path.join(shotDir('ui-hierarchy'),name+'.png')});};
 for(const [label,width,height] of [['normal',1440,810],['compact',640,360]]){
  await page.setViewportSize({width,height});
  await page.evaluate(()=>{const m=__MS;m.useFile(1);m.META.story.morrel=true;m.META.story.violet=true;m.META.story.gatewayLead=true;m.META.hero='violet';m.start('ward');if(m.G.waypointTutorial)m.press('Enter');const k=m.G.map.keepers.find(k=>k.role==='grandWizard');m.warp((k.x-8)/16,(k.y-8)/16);m.G.spawnT=1000;m.tick(1);});
  await page.keyboard.press('e');await shot(label+'-ritual-longest-offer');
  const q=await page.evaluate(()=>__MS.trace.text);assert(q.filter(t=>t.x===80&&t.y>=180).every(t=>t.y+t.size<340));
  await page.keyboard.press('Escape');await page.keyboard.press('j');
  await shot(label+'-journal');await page.keyboard.press('j');await page.keyboard.press('m');
  await page.evaluate(()=>{__MS.atlasSwitchTab('quests');__MS.render();});
  await click(820,418);await shot(label+'-map-full-detail');assert(await page.evaluate(()=>__MS.atlas.reading));
  await click(480,414);assert(!(await page.evaluate(()=>__MS.atlas.reading)));await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=__MS;m.menu('levelup');m.G.choices=[{type:'weapon',key:'slash',lv:4},{type:'evo',key:'fireball',lv:5},{type:'passive',key:'amount',lv:0}];});
  await shot(label+'-long-upgrades');
  const rows=await page.evaluate(()=>__MS.trace.text.filter(t=>t.x===168&&[144,260,376].some(y=>t.y>=y&&t.y<y+40)));
  assert(rows.length&&rows.every(t=>t.size===14),'Descriptions have a fixed readable scale');
  await page.keyboard.press('1');await page.keyboard.press('p');await shot(label+'-pause');await page.keyboard.press('p');
 }
 assert.deepEqual(errors,[]);console.log('PASS: longest ritual copy, fixed-size upgrade descriptions, journal and full map details with real input at both sizes.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
