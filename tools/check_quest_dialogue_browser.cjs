const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>{
      window.drawn=[];
      const fill=CanvasRenderingContext2D.prototype.fillText;
      CanvasRenderingContext2D.prototype.fillText=function(str,x,y,...args){
        window.drawn.push({str:String(str),x,y,width:this.canvas.width,font:this.font});
        return fill.call(this,str,x,y,...args);
      };
    });
    const html=fs.readFileSync(path.join(__dirname,'../demo/index.html'),'utf8')
      .replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
    await page.route('http://quest-dialogue.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
    await page.goto('http://quest-dialogue.test/');
    await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
    await page.evaluate(()=>document.fonts.ready);
    const dir=path.join(__dirname,'../scratch/quest-dialogue');fs.mkdirSync(dir,{recursive:true});
    const render=()=>page.evaluate(()=>{drawn=[];__MS.render();});
    const shot=async name=>{await render();await page.screenshot({path:path.join(dir,name+'.png')});};
    const click=async(x,y)=>{const r=await page.locator('#game').boundingBox();await page.mouse.click(r.x+x*r.width/960,r.y+y*r.height/540);};
    await page.evaluate(()=>{
      __MS.start('ward');__MS.G.player.inv=1000;__MS.G.spawnT=1000;
      const k=__MS.G.map.keepers.find(k=>k.role==='morrel');__MS.warp((k.x-8)/16,(k.y-8)/16);__MS.tick(1);
    });
    await shot('01-new-quest-marker');
    await page.keyboard.press('Enter');await shot('02-quest-offer');
    assert(await page.evaluate(()=>drawn.some(t=>t.str==='ENTER: ACCEPT QUEST')));
    assert(!await page.evaluate(()=>drawn.some(t=>t.width===480&&/^ENTER:/.test(t.str))),'World interaction prompt leaked into dialogue');
    assert(!await page.evaluate(()=>__MS.META.story.errand));
    // Clicking Later must leave the offer available, just like Escape.
    await click(700,374);assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
    assert(!await page.evaluate(()=>__MS.META.story.errand));
    await page.keyboard.press('Enter');await render();await click(260,374);
    assert(await page.evaluate(()=>__MS.META.story.errand));assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
    await shot('03-accepted');
    await page.keyboard.press('Enter');await shot('04-active-quest');
    assert(await page.evaluate(()=>drawn.some(t=>t.str==='QUEST ACTIVE')&&drawn.some(t=>t.str==='ENTER: CLOSE')));
    await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
    await page.evaluate(()=>{for(const b of __MS.G.map.beacons){__MS.warp(b.tx,b.ty);__MS.G.enemies=[];__MS.tick(1);}const k=__MS.G.map.keepers.find(k=>k.role==='morrel');__MS.warp((k.x-8)/16,(k.y-8)/16);__MS.tick(1);});
    await shot('05-ready-marker');await page.keyboard.press('Enter');await shot('06-turn-in');
    assert(await page.evaluate(()=>drawn.some(t=>t.str==='ENTER: BRING MORREL HOME')));
    await page.keyboard.press('Escape');assert(!await page.evaluate(()=>__MS.META.story.morrel));
    await page.keyboard.press('Enter');await render();await click(260,374);
    assert(await page.evaluate(()=>__MS.META.story.morrel&&__MS.G.state==='clear'&&!__MS.HUB.menu));
    await page.evaluate(()=>{__MS.META.camps.lanternrest=1;__MS.start('lanternrest');__MS.G.player.inv=1000;__MS.G.spawnT=1000;const k=__MS.G.map.keepers.find(k=>k.errand==='tools'&&k.node===-1);__MS.warp((k.x-8)/16,(k.y-8)/16);__MS.tick(1);__MS.press('Enter');});
    await page.setViewportSize({width:960,height:540});await shot('07-optional-quest');
    assert(await page.evaluate(()=>drawn.some(t=>t.str==='OPTIONAL')));
    // Even the long optional objective must fit above the action buttons.
    assert(await page.evaluate(()=>drawn.filter(t=>t.width===960&&t.x===80&&t.y>=180).every(t=>t.y+parseInt(t.font)<340)));
    await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
    await page.evaluate(()=>{__MS.ward();__MS.META.regions.woods={clears:1};__MS.menu('unlocks');});
    await shot('08-book-offer');assert(await page.evaluate(()=>drawn.some(t=>t.str==='ENTER: ACCEPT QUEST')));
    await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
    await page.evaluate(()=>__MS.menu('unlocks'));await shot('09-book-active');
    assert(await page.evaluate(()=>drawn.some(t=>t.str==='ENTER: CLOSE')));
    assert.deepEqual(errors,[]);
    console.log('PASS: real keyboard and mouse accept/later/close/turn-in, no stale world prompt, quest layouts at two sizes, optional objective fit and no browser errors.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
