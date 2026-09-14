const path=require('node:path'),assert=require('node:assert/strict');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[],out=shotDir('map-onboarding');
    page.on('pageerror',e=>errors.push(e.message));
    await openGame(page,'map-onboarding',{onboarding:true});
    const render=()=>page.evaluate(()=>__MS.render());
    const press=async key=>{await page.keyboard.press(key);await render();};
    const shot=async name=>{await render();await page.screenshot({path:path.join(out,name+'.png')});};
    const click=async(x,y)=>{const r=await page.locator('#game').boundingBox();await page.mouse.click(r.x+x*r.width/960,r.y+y*r.height/540);await render();};
    const button=async label=>{const b=await page.evaluate(label=>{const b=__MS.atlas.buttons.find(b=>b.label===label);return b&&{x:b.x+b.w/2,y:b.y+b.h/2};},label);assert(b,label);await click(b.x,b.y);};
    await press('Enter');await press('Enter');assert(await page.evaluate(()=>__MS.G.openingThought));
    await shot('01-opening-thought');await click(480,365);
    await press('m');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    await page.evaluate(()=>{__MS.G.player.x=88*16+8;__MS.G.player.y=__MS.G.map.ward.y1-1;});
    await page.keyboard.down('s');await page.evaluate(()=>__MS.tick(90));await page.keyboard.up('s');
    assert(await page.evaluate(()=>!__MS.G.begun&&__MS.G.player.y<__MS.G.map.ward.y1));await shot('02-fetch-map-reminder');
    await page.evaluate(()=>{__MS.warp(93,41);__MS.tick(1);});await press('Enter');await shot('03-tam-offer');
    await click(700,374);assert(!await page.evaluate(()=>__MS.META.journey.owned||__MS.META.story.gateLead));
    await press('Enter');await click(260,374);
    assert(await page.evaluate(()=>__MS.META.journey.owned&&__MS.META.story.gateLead&&__MS.G.state==='map'));
    await page.waitForFunction(()=>__MS.atlasArtReady);await shot('04-guide-quests');
    await press('q');assert.equal(await page.evaluate(()=>__MS.META.journey.step),1);await shot('05-guide-waypoints');
    await button('Waypoints [E]');assert.equal(await page.evaluate(()=>__MS.META.journey.step),2);await shot('06-guide-local');
    await press('Escape');await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
    await page.evaluate(()=>__MS.start('ward'));await press('m');assert.equal(await page.evaluate(()=>__MS.META.journey.step),2);
    await button('Local [R]');assert.equal(await page.evaluate(()=>__MS.META.journey.step),3);await shot('07-guide-farm');
    await page.setViewportSize({width:960,height:540});await shot('08-compact-guide');
    await press('q');assert.equal(await page.evaluate(()=>__MS.META.journey.step),4);
    await button('Set destination [Enter]');assert.equal(await page.evaluate(()=>__MS.G.navigation.id),'morrel');await shot('09-farm-destination');
    await press('Tab');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    await page.evaluate(()=>{__MS.G.player.x=88*16+8;__MS.G.player.y=__MS.G.map.ward.y1-1;__MS.G.player.inv=1000;});
    await page.keyboard.down('s');await page.evaluate(()=>__MS.tick(45));await page.keyboard.up('s');
    assert(await page.evaluate(()=>__MS.G.begun&&__MS.G.player.y>__MS.G.map.ward.y1));await shot('10-ready-to-adventure');
    assert.deepEqual(errors,[]);console.log('PASS: fresh-file opening, pointer dialogue, departure gate, keyboard/pointer guide, reload resume, compact map, destination and departure. '+out);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
