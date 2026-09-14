const path=require('node:path'),assert=require('node:assert/strict');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{
  const browser=await launch();
  try {
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    const out=shotDir('map-atlas');await openGame(page,'map-atlas');
    await page.evaluate(()=>{__MS.start('ward');__MS.press('m');__MS.press('r');__MS.render();});   // the map opens local; this suite starts from the world view
    await page.waitForFunction(()=>__MS.atlasArtReady);
    const press=async key=>{await page.keyboard.press(key);await page.evaluate(()=>__MS.render());};
    const button=async label=>{
      await page.evaluate(()=>__MS.render());
      const b=await page.evaluate(label=>{const b=__MS.atlas.buttons.find(b=>b.label===label);return b&&{x:b.x+b.w/2,y:b.y+b.h/2};},label);
      assert(b,'Missing button: '+label);await page.mouse.click(b.x*1.5,b.y*1.5);await page.evaluate(()=>__MS.render());
    };
    await page.screenshot({path:path.join(out,'01-world.png')});
    await press('ArrowRight');await press('Enter');
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'meadow','Undiscovered waypoint cannot teleport');
    await press('ArrowLeft');await button('Open local map [R]');
    assert.equal(await page.evaluate(()=>__MS.worldAtlas.mode),'local');
    const before=await page.evaluate(()=>({time:__MS.G.time,hp:__MS.G.player.hp,x:__MS.G.player.x,y:__MS.G.player.y}));
    await button('Quests [Q]');
    assert.equal(await page.evaluate(()=>__MS.worldAtlas.tab),'quests');
    assert.equal(await page.evaluate(()=>__MS.atlas.hits.length),1,'Only the focused quest marker is visible');
    await page.screenshot({path:path.join(out,'02-local-quest.png')});
    await button('Set destination [Enter]');assert(await page.evaluate(()=>__MS.G.navigation));
    await press('+');
    const x=await page.evaluate(()=>__MS.atlas.x);
    await page.mouse.move(480,320);await page.mouse.down();await page.mouse.move(560,350,{steps:8});await page.mouse.up();await page.evaluate(()=>__MS.render());
    assert.notEqual(await page.evaluate(()=>__MS.atlas.x),x,'Dragging pans the atlas');
    await button('Waypoints [E]');await button('Maple Garden');
    assert.equal(await page.evaluate(()=>__MS.atlasSelected().id),'town');
    await page.screenshot({path:path.join(out,'03-local-waypoints.png')});
    const after=await page.evaluate(()=>({time:__MS.G.time,hp:__MS.G.player.hp,x:__MS.G.player.x,y:__MS.G.player.y}));
    assert.deepEqual(after,before,'Map actions do not move the player or advance combat');
    await press('Escape');
    await page.evaluate(()=>{const g=__MS.G.map.gates.find(g=>g.to==='woods');__MS.travelGate(g);__MS.META.camps.lanternrest=1;__MS.G.map.campState='restored';__MS.G.map.lodgeState='idle';__MS.press('m');__MS.press('r');__MS.render();});   // reopens on the remembered local scale; switch to world first
    await button('Open local map [R]');await button('Quests [Q]');
    await button('The Heart of the Woods');
    const route=await page.evaluate(()=>{
      const M=__MS.G.map,target=__MS.atlasSelected().target,p=__MS.mapFindRoute(M,__MS.G.player,target);
      return {n:p.length,clear:p.slice(1).every((q,i)=>__MS.mapWalkSegment(M,p[i],q)),last:p[p.length-1],target:{x:target.x,y:target.y}};
    });assert(route.n>1,'Lodge is reachable');assert(route.clear,'Every route segment respects hero collision');
    assert(Math.hypot(route.last.x-route.target.x,route.last.y-route.target.y)<=32);
    await button('Set destination [Enter]');await page.screenshot({path:path.join(out,'04-woods-quest.png')});
    await button('Waypoints [E]');await button('Lanternrest');await page.screenshot({path:path.join(out,'05-woods-waypoints.png')});
    await press('r');
    await page.evaluate(()=>{__MS.worldAtlas.selected='meadow';__MS.render();});
    await button('Open local map [R]');
    assert.equal(await page.evaluate(()=>__MS.atlasMap().key),'meadow');
    assert.equal(await page.evaluate(()=>__MS.G.regionKey),'woods','Inspecting another region never enters it');
    await press('c');assert.equal(await page.evaluate(()=>__MS.atlasMap().key),'woods');
    const layout=await page.evaluate(()=>{
      const errors=[];for(const mode of ['world','local'])for(const tab of ['quests','waypoints']){
        __MS.atlasSwitchMode(mode);__MS.atlasSwitchTab(tab);
        for(const e of __MS.atlasEntries()){
          __MS.atlasSelect(e);__MS.trace.text=[];__MS.render();
          for(const b of __MS.trace.text){const w=b.str.length*b.size,left=b.x-(b.align==='center'?w/2:b.align==='right'?w:0);if(left<0||left+w>960||b.y<0||b.y+b.size>540)errors.push(b.str);}
        }
      }return errors;
    });assert.deepEqual(layout,[]);
    await page.setViewportSize({width:960,height:540});await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(out,'06-compact.png')});
    await press('Escape');await page.evaluate(()=>{__MS.start('ward');__MS.press('m');__MS.render();});
    assert.equal(await page.evaluate(()=>!!__MS.G.navigation),false,'New expedition clears tracking');
    assert.deepEqual(errors,[]);console.log('PASS: map layers, live quests, focus, tracking, collision routes, drag, remote atlas, pause, layout, reset. '+out);
  } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
