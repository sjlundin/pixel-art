// The '?' panel in real Chrome: entered by pointer (pause button, then Clocks) and by keyboard, from the field, the
// Woods, the King's ring and the Covenant Candle, at two sizes. While it is open nothing moves - not expedition time
// under a held key, not the ring's summoning countdown, not the candle's rune ring - and it hands back the state it
// was opened from. What the panel SAYS is not asserted here: its text was written for the blended game's clocks.
const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{const browser=await launch();try{
 for(const [name,width,height] of [['fresh',1440,810],['established',640,360]]){
  const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await openGame(page,'pressure-'+name,{onboarding:name==='fresh'});
  const click=async(x,y)=>{const b=await page.locator('#game').boundingBox();await page.mouse.click(b.x+x*b.width/480,b.y+y*b.height/270);};
  const shot=async label=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(shotDir('pressure-clocks'),name+'-'+label+'.png')});};
  const state=()=>page.evaluate(()=>__MS.G.state);
  await page.evaluate(()=>{const m=__MS;m.start('ward');m.G.openingThought=false;m.G.waypointTutorial=false;m.META.journey.owned=true;m.META.story.gateLead=true;m.warp(88,60);m.tick(30);});
  // the field, by pointer: the pause button where the game draws it, then the pause menu's Clocks
  await shot('field-hud');const pause=await page.evaluate(()=>{const b=__MS.fieldControls().find(b=>b.icon==='pause');return [b.x+b.w/2,b.y+b.h/2];});
  await click(...pause);assert.equal(await state(),'pause');await page.evaluate(()=>__MS.render());await click(350,164);assert.equal(await state(),'pressure');await shot('field-detail');
  const t=await page.evaluate(()=>__MS.G.time);assert(t>0);await page.keyboard.down('d');await page.evaluate(()=>__MS.tick(90));await page.keyboard.up('d');assert.equal(await page.evaluate(()=>__MS.G.time),t);
  await click(415,22);assert.equal(await state(),'pause');await page.keyboard.press('Escape');assert.equal(await state(),'play');
  // the Woods, by keyboard
  await page.evaluate(()=>{const m=__MS,g=m.G.map.gates.find(g=>g.to==='woods');m.openGate(g);m.travelGate(g);m.G.waypointTutorial=false;m.tick(1);});
  assert.equal(await page.evaluate(()=>__MS.G.regionKey),'woods');await page.keyboard.press('?');assert.equal(await state(),'pressure');await shot('woods-detail');await page.keyboard.press('Escape');assert.equal(await state(),'play');
  // the King's ring: an arena with a clock of its own, which reading holds as well
  await page.evaluate(()=>{const m=__MS;Object.assign(m.META.story,{morrel:true,bossLead:true,rescue:true});m.start('ward');m.G.waypointTutorial=false;m.toStone();m.tick(30);});
  const ring=()=>page.evaluate(()=>{const a=__MS.G.arena;return a&&[a.kind,a.phase,a.left,__MS.G.time];});
  const sealed=await ring();assert.deepEqual(sealed.slice(0,2),['ring','summon']);assert(sealed[2]<await page.evaluate(()=>__MS.FIELD.summon),'The summoning counts down in play');
  await shot('ring-hud');await page.keyboard.press('?');assert.equal(await state(),'pressure');await shot('ring-detail');
  await page.evaluate(()=>__MS.tick(60));assert.deepEqual(await ring(),sealed);await page.keyboard.press('Escape');assert.equal(await state(),'play');
  // the Covenant Candle: reading holds the rune ring; a retry and the finished ritual still open the panel
  await page.evaluate(()=>{const m=__MS;m.META.hero='violet';Object.assign(m.META.story,{violet:true,gatewayLead:true});m.start('ward');m.G.waypointTutorial=false;m.G.time=600;const k=m.G.map.keepers.find(k=>k.role==='grandWizard');m.warp((k.x-8)/16,(k.y-8)/16);m.startGatewayRitual();m.warp(148,92);m.updateGatewayRitual(100);});
  assert(await page.evaluate(()=>__MS.gatewayActive()));
  await page.keyboard.press('?');await shot('ritual-detail');const rt=await page.evaluate(()=>__MS.G.map.ritual.elapsed);await page.evaluate(()=>__MS.tick(60));assert.equal(await page.evaluate(()=>__MS.G.map.ritual.elapsed),rt);await page.keyboard.press('Escape');
  await page.evaluate(()=>{const m=__MS;m.stopGatewayRitual(false);const k=m.G.map.keepers.find(k=>k.role==='grandWizard');m.warp((k.x-8)/16,(k.y-8)/16);m.startGatewayRitual();m.warp(148,92);m.updateGatewayRitual(135);});
  await page.keyboard.press('?');await shot('after-ritual');assert(!(await page.evaluate(()=>__MS.pressureSnapshot().ritual)));
  await page.keyboard.press('Escape');await page.keyboard.press('p');await page.keyboard.press('?');await page.keyboard.press('Escape');assert.equal(await state(),'pause');
  assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS: pointer/keyboard panel entry and return, fresh/established views, field, Woods, ring and ritual timers held while reading, retry and the panel after the ritual.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
