const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{const browser=await launch();try{
 for(const [name,width,height] of [['fresh',1440,810],['established',640,360]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await openGame(page,'pressure-'+name,{onboarding:name==='fresh',query:'dbg=1&headless=1&classic=1'});   // the classic blend's clocks
  const click=async(x,y)=>{const b=await page.locator('#game').boundingBox();await page.mouse.click(b.x+x*b.width/480,b.y+y*b.height/270);};
  const shot=async label=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(shotDir('pressure-clocks'),name+'-'+label+'.png')});};
  await page.evaluate(()=>{const m=__MS;m.start('ward');m.G.openingThought=false;m.G.waypointTutorial=false;m.META.journey.owned=true;m.META.story.gateLead=true;m.warp(88,60);m.G.spawnT=10000;});
  await shot('waiting-hud');await click(448,59);await page.evaluate(()=>__MS.render());await click(350,164);assert.equal(await page.evaluate(()=>__MS.G.state),'pressure');await shot('waiting-detail');
  const t=await page.evaluate(()=>__MS.G.time);await page.keyboard.down('d');await page.evaluate(()=>__MS.tick(90));await page.keyboard.up('d');assert.equal(await page.evaluate(()=>__MS.G.time),t);
  await click(415,22);assert.equal(await page.evaluate(()=>__MS.G.state),'pause');await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=__MS;Object.assign(m.META.story,{morrel:true,bossLead:true,rescue:true,violet:true,gatewayLead:true,gatewayReward:true});m.G.time=301;m.tick(1);});
  await shot('five-minute-hud');await page.keyboard.press('?');await shot('five-minute-detail');await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=__MS,g=m.G.map.gates.find(g=>g.to==='woods');m.openGate(g);m.travelGate(g);m.G.waypointTutorial=false;m.G.map.campState='restored';m.G.spawnT=10000;m.tick(1);});
  await page.keyboard.press('?');await shot('woods-detail');await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=__MS;m.META.hero='violet';m.META.story.gatewayReward=false;m.start('ward');m.G.waypointTutorial=false;m.G.time=600;const k=m.G.map.keepers.find(k=>k.role==='grandWizard');m.warp((k.x-8)/16,(k.y-8)/16);m.startGatewayRitual();m.warp(148,92);m.updateGatewayRitual(100);});
  await page.keyboard.press('?');await shot('ritual-detail');const rt=await page.evaluate(()=>__MS.G.map.ritual.elapsed);await page.evaluate(()=>__MS.tick(60));assert.equal(await page.evaluate(()=>__MS.G.map.ritual.elapsed),rt);await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=__MS;m.stopGatewayRitual(false);const k=m.G.map.keepers.find(k=>k.role==='grandWizard');m.warp((k.x-8)/16,(k.y-8)/16);m.startGatewayRitual();m.warp(148,92);m.updateGatewayRitual(135);});
  await page.keyboard.press('?');await shot('after-ritual');assert(!(await page.evaluate(()=>__MS.pressureSnapshot().ritual)));
  await page.keyboard.press('Escape');await page.keyboard.press('p');await page.keyboard.press('?');await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>__MS.G.state),'pause');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: pointer/keyboard clocks entry and return, fresh/established views, paused timers, transition, retry and post-ritual explanation.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
