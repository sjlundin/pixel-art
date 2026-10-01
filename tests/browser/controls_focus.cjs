const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{
 const browser=await launch();try{
  for(const [name,width,height] of [['normal',1440,810],['compact',640,360]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await openGame(page,'controls-'+name);
   const cdp=await context.newCDPSession(page);
   await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
   await page.bringToFront();
   const render=()=>page.evaluate(()=>__MS.render());
   const tap=async(x,y)=>{await render();const r=await page.locator('#game').boundingBox();await page.touchscreen.tap(r.x+x*r.width/480,r.y+y*r.height/270);await render();};
   const state=()=>page.evaluate(()=>__MS.G.state);
   await page.evaluate(()=>{__MS.start('ward');if(__MS.G.waypointTutorial)__MS.press('Enter');});
   await tap(462,60);await tap(120,101);assert.equal(await state(),'journal');await tap(428,21);assert.equal(await state(),'pause');await page.keyboard.press('Escape');
   await tap(25,50);assert.equal(await state(),'map');await tap(434,16);assert.equal(await state(),'play');
   await tap(462,60);await tap(350,71);assert.equal(await state(),'map');await tap(434,16);
   await page.keyboard.press('Escape');assert.equal(await state(),'pause');await render();
   await page.screenshot({path:path.join(shotDir('controls-focus'),name+'-pause.png')});
   // Navigate the new pages with real keys; timers and held movement stay paused.
   const time=await page.evaluate(()=>__MS.G.time);
   for(let i=0;i<5;i++)await page.keyboard.press('Tab');
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.G.pausePage),'settings');
   await page.keyboard.press('Enter');await render();
   assert.equal(await page.evaluate(()=>localStorage.getItem('meadow-manual-sword-aim')),'true');
   await page.screenshot({path:path.join(shotDir('controls-focus'),name+'-settings.png')});
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>localStorage.getItem('meadow-manual-sword-aim')),'false');
   await tap(350,71);assert(await page.evaluate(()=>!!document.fullscreenElement));
   await tap(350,71);assert(!(await page.evaluate(()=>!!document.fullscreenElement)));
   await page.keyboard.press('Escape');assert.equal(await state(),'pause');
   await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');
   await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.G.pausePage),'controls');
   await page.keyboard.down('d');await page.evaluate(()=>__MS.tick(90));await page.keyboard.up('d');
   assert.equal(await page.evaluate(()=>__MS.G.time),time);await render();
   await page.screenshot({path:path.join(shotDir('controls-focus'),name+'-controls.png')});
   await tap(410,44);assert.equal(await page.evaluate(()=>__MS.G.pausePage),'main');
   await tap(350,71);assert.equal(await state(),'map');await tap(434,16);
   await tap(462,60);await tap(120,101);assert.equal(await state(),'journal');await tap(428,21);assert.equal(await state(),'pause');
   await tap(120,71);assert.equal(await state(),'play');
   await page.evaluate(()=>{const k=__MS.G.map.keepers.find(k=>k.who==='TAM');__MS.G.player.x=k.x;__MS.G.player.y=k.y+10;__MS.tick(1);});
   const cue=await page.evaluate(()=>__MS.fieldControls().find(b=>b.bubble));assert(cue);
   await tap(cue.x+12,cue.y+12);assert(await page.evaluate(()=>!!__MS.HUB.menu));await tap(447,25);assert(!(await page.evaluate(()=>!!__MS.HUB.menu)));
   await page.evaluate(()=>{__MS.warp(88,60);__MS.G.spawnT=1000;__MS.G.weapons={};});
   const elsewhere=await context.newPage();await elsewhere.goto('about:blank');
   const otherCdp=await context.newCDPSession(elsewhere);await otherCdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
   await page.bringToFront();await page.waitForFunction(()=>document.hasFocus(),null,{polling:50});
   if(await state()==='pause')await tap(120,71);
   await page.keyboard.down('d');await page.evaluate(()=>__MS.tick(5));await elsewhere.bringToFront();
   await page.waitForFunction(()=>__MS.G.state==='pause',null,{polling:50});
   await elsewhere.keyboard.up('d');await page.bringToFront();
   assert.equal(await state(),'pause','real tab switch pauses');
   const x=await page.evaluate(()=>__MS.G.player.x);await tap(120,71);await page.evaluate(()=>__MS.tick(5));assert.equal(await page.evaluate(()=>__MS.G.player.x),x);
   // Real touch drag, then browser focus loss without receiving the release on the canvas.
   const r=await page.locator('#game').boundingBox();
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*.45,y:r.y+r.height*.6}]});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x+r.width*.55,y:r.y+r.height*.6}]});
   await elsewhere.bringToFront();await page.waitForFunction(()=>__MS.G.state==='pause',null,{polling:50});
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.bringToFront();
   assert.equal(await state(),'pause');await tap(120,71);const tx=await page.evaluate(()=>__MS.G.player.x);await page.evaluate(()=>__MS.tick(5));assert.equal(await page.evaluate(()=>__MS.G.player.x),tx);
   await page.screenshot({path:path.join(shotDir('controls-focus'),name+'-field.png')});
   const labels=await page.evaluate(()=>{
    const labels=[],proto=CanvasRenderingContext2D.prototype,draw=proto.fillText;
    proto.fillText=function(str,...args){labels.push(String(str));return draw.call(this,str,...args);};
    try{__MS.render();}finally{proto.fillText=draw;}
    return labels;
   });
   for(const label of ['Menu','Performance [K]','Map [M]','Journal [J]','Pause [P]','Clocks [?]','C: CODEX'])assert(!labels.includes(label));
   await tap(462,60);await tap(350,101);assert.equal(await state(),'recallAsk');await tap(167,164);assert(await page.evaluate(()=>!!__MS.G.recall));await page.evaluate(()=>__MS.tick(185));assert.equal(await state(),'clear');
   await page.evaluate(()=>{__MS.G.clearT=1.1;});await tap(240,250);assert.equal(await state(),'play');
   await tap(462,60);await tap(120,132);assert.equal(await page.evaluate(()=>__MS.screen),'title');
   assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS: Escape settings/controls, keyboard selection, saved aim toggle, fullscreen, uncluttered HUD, touch journeys and real tab-switch cleanup at both sizes.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
