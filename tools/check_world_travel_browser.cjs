const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const root=path.resolve(__dirname,'..'),out=path.join(root,'scratch/world-travel');fs.mkdirSync(out,{recursive:true});
    const html=fs.readFileSync(path.join(root,'demo/index.html'),'utf8').replace('tick, render: dbgRender,','get atlas(){return atlas;}, tick, render: dbgRender,');
    // Serve from an origin so real save/reload behavior is covered.
    await page.route('http://world.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
    await page.goto('http://world.test/?dbg=1');await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
    await page.evaluate(()=>{__MS.start('ward');__MS.render();});
    assert(await page.evaluate(()=>__MS.G.waypointTutorial));
    await page.screenshot({path:path.join(out,'01-tutorial.png')});
    await page.keyboard.press('m');assert.equal(await page.evaluate(()=>__MS.worldAtlas.mode),'world');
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
    await page.keyboard.down('w');await page.waitForFunction(()=>__MS.G.player.y<42*16);await page.keyboard.up('w');
    await page.keyboard.press('m');
    // Select Woods with the real pointer, then use the visible fast-travel button.
    await page.evaluate(()=>__MS.render());
    await page.mouse.click(200*1.5,340*1.5);await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(out,'05-town-fast-travel.png')});
    assert.equal(await page.evaluate(()=>__MS.worldAtlas.selected),'woods');
    await page.mouse.click(820*1.5,413*1.5);
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'woods');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
    await page.evaluate(()=>__MS.start('ward'));
    assert(await page.evaluate(()=>__MS.META.waypoints.woods));assert(!(await page.evaluate(()=>__MS.G.waypointTutorial)));
    await page.keyboard.press('m');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'woods');
    await page.keyboard.press('m');await page.setViewportSize({width:960,height:540});await page.screenshot({path:path.join(out,'06-compact.png')});
    await page.keyboard.press('Escape');
    await page.evaluate(()=>{__MS.travelGate(__MS.G.map.gates.find(g=>g.to==='meadow'));__MS.warp(88,40);__MS.G.acorns=12;__MS.press('m');__MS.render();});
    const bank=await page.evaluate(()=>__MS.META.acorns);
    await page.mouse.click(820,458);assert.equal(await page.evaluate(()=>__MS.G.state),'clear');
    assert((await page.evaluate(()=>__MS.META.acorns))>=bank+12);
    assert.deepEqual(errors,[]);
    console.log('PASS Chrome: tutorial, locked destination, automatic walking both ways, walking back into town, world/local map, mouse and keyboard fast travel, saved reload, no page errors.');
    console.log(out);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
