const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await openGame(page,'quest-journal');
    const dir=shotDir('quest-journal'),render=()=>page.evaluate(()=>__MS.render());
    const shot=async name=>{await render();await page.screenshot({path:path.join(dir,name+'.png')});};
    const click=async(x,y)=>{const r=await page.locator('#game').boundingBox();await page.mouse.click(r.x+x*r.width/960,r.y+y*r.height/540);};
    await page.evaluate(()=>{__MS.start('ward');if(__MS.G.waypointTutorial)__MS.press('Enter');});
    await page.keyboard.press('j');assert.equal(await page.evaluate(()=>__MS.G.state),'journal');
    await shot('01-first-journal');
    await page.keyboard.press('ArrowRight');await shot('02-empty-completed');
    await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    await page.evaluate(()=>{
      Object.assign(__MS.META.story,{gateLead:true,errand:true,morrel:true,bossLead:true,rescue:true,woodsLead:true,bookLead:true,woods_tools_accepted:true,woods_lanterns_accepted:true});
      __MS.META.regions.meadow={clears:1};__MS.META.camps.lanternrest=1;__MS.META.waypoints.woods=true;
      __MS.start('lanternrest');if(__MS.G.waypointTutorial)__MS.press('Enter');__MS.G.player.inv=1000;
    });
    await page.keyboard.press('j');await page.keyboard.press('ArrowLeft');await shot('03-active-quests');
    await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await shot('04-toolkit-objective');
    const before=await page.evaluate(()=>({t:__MS.G.time,x:__MS.G.player.x}));
    await page.keyboard.down('w');await page.evaluate(()=>__MS.tick(60));await page.keyboard.up('w');
    assert.deepEqual(await page.evaluate(()=>({t:__MS.G.time,x:__MS.G.player.x})),before);
    const questCount=await page.evaluate(()=>__MS.journalEntries().length);
    for(let i=0;i<questCount&&await page.evaluate(()=>__MS.journalEntries()[__MS.journal.sel]?.id!=='errand:tools');i++)await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(()=>__MS.journalEntries()[__MS.journal.sel]?.id),'errand:tools');
    await render();await click(568,432);assert.equal(await page.evaluate(()=>__MS.G.state),'map');
    assert.equal(await page.evaluate(()=>__MS.atlasSelected().id),'errand:tools');await shot('05-quest-map');
    await page.keyboard.press('j');await render();await click(260,97);await shot('06-completed-quests');
    await click(848,42);assert.equal(await page.evaluate(()=>__MS.G.state),'map');
    await page.keyboard.press('Escape');await page.keyboard.press('p');await page.keyboard.press('j');await page.keyboard.press('j');
    assert.equal(await page.evaluate(()=>__MS.G.state),'pause');
    await page.setViewportSize({width:960,height:540});await page.keyboard.press('j');await shot('07-native-size');
    assert.deepEqual(errors,[]);console.log('PASS: real J/tabs/arrows/clicks, paused simulation, quest map focus, completed history, native size and return state.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
