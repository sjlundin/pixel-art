const path=require('node:path'),assert=require('node:assert/strict');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async()=>{
  const browser=await launch();
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const out=shotDir('world-travel');
    const clickButton=async label=>{
      await page.evaluate(()=>__MS.render());
      const p=await page.evaluate(label=>{const b=__MS.atlas.buttons.find(b=>b.label===label);return b?{x:b.x+b.w/2,y:b.y+b.h/2}:null;},label);
      assert(p,'Missing map action: '+label);
      const canvas=await page.locator('#game').boundingBox();
      await page.mouse.click(canvas.x+p.x/960*canvas.width,canvas.y+p.y/540*canvas.height);
    };
    await openGame(page, 'world_travel', {query: 'dbg=1'});   // real held keys walk the hero, so the game loop must run
    await page.evaluate(()=>{__MS.start('ward');__MS.render();});
    assert(await page.evaluate(()=>__MS.G.waypointTutorial));
    await page.screenshot({path:path.join(out,'01-tutorial.png')});
    await page.keyboard.press('m');assert.equal(await page.evaluate(()=>__MS.worldAtlas.mode),'local');
    await page.keyboard.press('r');assert.equal(await page.evaluate(()=>__MS.worldAtlas.mode),'world');
    await page.screenshot({path:path.join(out,'02-world-first-visit.png')});
    await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'meadow');assert.equal(await page.evaluate(()=>__MS.G.state),'map');
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{const g=__MS.G.map.gates.find(g=>g.to==='woods');__MS.warp(g.tx+3,g.ty);__MS.G.spawnT=1000;__MS.G.weapons={};__MS.G.player.inv=1000;});
    await page.keyboard.down('a');await page.waitForFunction(()=>__MS.G.regionKey==='woods');await page.keyboard.up('a');
    assert(await page.evaluate(()=>__MS.META.waypoints.woods));assert(!(await page.evaluate(()=>__MS.G.waypointTutorial)));
    await page.keyboard.press('m');await page.screenshot({path:path.join(out,'03-world-in-field.png')});
    assert(!(await page.evaluate(()=>__MS.canFastTravel('meadow'))));
    await page.keyboard.press('r');await page.screenshot({path:path.join(out,'04-local-atlas.png')});
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{const g=__MS.G.map.gates.find(g=>g.to==='meadow');__MS.warp(g.tx-3,g.ty);__MS.G.gateCooldown=0;__MS.G.spawnT=1000;});
    await page.keyboard.down('d');await page.waitForFunction(()=>__MS.G.regionKey==='meadow');await page.keyboard.up('d');
    await page.evaluate(()=>{__MS.warp(88,44);__MS.G.enemies=[];__MS.G.spawnT=1000;});
    await page.keyboard.down('w');await page.waitForFunction(()=>__MS.G.state==='clear');await page.keyboard.up('w');
    await page.waitForFunction(()=>__MS.G.clearT>1);await page.keyboard.press('Enter');
    await page.keyboard.press('m');await page.keyboard.press('r');   // the map always opens local; fast travel lives in the world view
    // Select Woods with the real pointer, then use the visible fast-travel button.
    await page.evaluate(()=>__MS.render());
    await clickButton('Whispering Woods');await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(out,'05-town-fast-travel.png')});
    assert.equal(await page.evaluate(()=>__MS.worldAtlas.selected),'woods');
    await clickButton('Fast travel [Enter]');
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'woods');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
    await page.evaluate(()=>__MS.start('ward'));
    assert(await page.evaluate(()=>__MS.META.waypoints.woods));assert(!(await page.evaluate(()=>__MS.G.waypointTutorial)));
    await page.keyboard.press('m');await page.keyboard.press('r');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');   // a fresh page opens local again
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'woods');
    await page.keyboard.press('m');await page.setViewportSize({width:960,height:540});await page.screenshot({path:path.join(out,'06-compact.png')});
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{__MS.travelGate(__MS.G.map.gates.find(g=>g.to==='meadow'));__MS.warp(88,40);__MS.G.acorns=12;__MS.press('m');__MS.press('r');__MS.render();});
    const bank=await page.evaluate(()=>__MS.META.acorns);
    await clickButton('Bank & rest');assert.equal(await page.evaluate(()=>__MS.G.state),'clear');
    assert((await page.evaluate(()=>__MS.META.acorns))>=bank+12);
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome: tutorial, locked destination, automatic walking both ways, walking back into town, world/local map, mouse and keyboard fast travel, saved reload, no page errors.');
    console.log(out);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
