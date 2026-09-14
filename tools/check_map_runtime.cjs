// Run with Playwright available on NODE_PATH. Exercises the built demo in a real browser.
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
(async()=>{
  const browser=await chromium.launch({headless:true,channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    // Instrument only the test copy; the production debug API stays unchanged.
    let html=fs.readFileSync(path.join(root,'demo/index.html'),'utf8')
      .replace("const DBG = /[?&]dbg/.test(location.search);","const DBG = true;")
      .replace('tick, render: dbgRender,','get atlas(){return atlas;}, atlasTransform, atlasMarkers, openGate, tick, render: dbgRender,')
      .replace('  menuCtx.font=', '  if(G?.state==="map")(window.atlasText||(window.atlasText=[])).push({str:String(str),x,y,size,align}); menuCtx.font=');
    await page.setContent(html,{waitUntil:'load'});
    await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
    await page.evaluate(()=>{__MS.start('ward');__MS.press('m');__MS.press('r');__MS.render();});
    const initial=await page.evaluate(()=>({state:__MS.G.state,time:__MS.G.time,hp:__MS.G.player.hp,x:__MS.G.player.x,y:__MS.G.player.y,cache:[__MS.atlas.terrain.width,__MS.atlas.terrain.height]}));
    assert.equal(initial.state,'map');assert(initial.cache[0]>2000);
    const out=path.join(root,'scratch','map-review');fs.mkdirSync(out,{recursive:true});
    await page.screenshot({path:path.join(out,'overview.png')});
    await page.keyboard.press('+');await page.keyboard.press('ArrowRight');
    assert.equal(await page.evaluate(()=>__MS.atlas.zoom),2);
    await page.screenshot({path:path.join(out,'garden-zoom.png')});
    await page.keyboard.press('c');
    await page.evaluate(()=>__MS.render()); // Rebuild hit targets after recentering before the synthetic click.
    const transform=await page.evaluate(()=>{const t=__MS.atlasTransform();return {x:t.x,y:t.y,s:t.s};});
    const pos=await page.evaluate(()=>{const m=__MS.atlasMarkers().find(m=>m.label==='Spells');return {x:m.x,y:m.y,id:m.id};});
    await page.mouse.click((transform.x+pos.x*transform.s)*1.5,(transform.y+pos.y*transform.s)*1.5);
    assert.equal(await page.evaluate(()=>__MS.atlas.selected),pos.id);
    await page.screenshot({path:path.join(out,'keeper-selected.png')});
    const layoutErrors=await page.evaluate(()=>{
      const errors=[];
      for(const marker of __MS.atlasMarkers()){
        __MS.atlas.selected=marker.id;window.atlasText=[];__MS.render();
        for(const b of window.atlasText){
          const w=b.str.length*b.size,left=b.x-(b.align==='center'?w/2:b.align==='right'?w:0);
          if(left<0||left+w>960||b.y<0||b.y+b.size>540)errors.push(marker.id+': text outside screen '+b.str);
          if(b.x===708&&b.y>=260&&b.y<397&&b.y+b.size>386)errors.push(marker.id+': detail overlaps legend '+b.str);
        }
      }
      __MS.atlas.selected=null;return errors;
    });assert.deepEqual(layoutErrors,[]);
    await page.keyboard.press('l');assert.equal(await page.evaluate(()=>__MS.atlas.labels),false);
    await page.keyboard.press('l');await page.keyboard.press('0');
    await page.mouse.wheel(0,-100);await page.waitForFunction(()=>__MS.atlas.zoom===2);
    await page.keyboard.press('+');assert.equal(await page.evaluate(()=>__MS.atlas.zoom),4);
    for(let i=0;i<60;i++)await page.keyboard.press('ArrowRight');
    const bounds=await page.evaluate(()=>{const a=__MS.atlas,M=__MS.G.map,t=__MS.atlasTransform();return {right:t.x+M.pw*t.s,edge:688};});
    assert(bounds.right>=bounds.edge-1);
    const after=await page.evaluate(()=>({time:__MS.G.time,hp:__MS.G.player.hp,x:__MS.G.player.x,y:__MS.G.player.y}));
    for(const k of ['time','hp','x','y'])assert.equal(after[k],initial[k],'Map changed '+k);
    await page.keyboard.press('Escape');assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    await page.keyboard.press('m');await page.keyboard.press('r');await page.keyboard.press('0');
    await page.evaluate(()=>{const M=__MS.G.map,R=__MS.G.reg[__MS.G.regionKey];M.beacons.forEach(b=>b.lit=true);R.beacons=M.beacons.length;__MS.openGate(M.runegate);M.props.filter(p=>p.name==='chest'||p.name==='vault').forEach(p=>p.taken=true);__MS.G.begun=true;R.state='cleared';__MS.render();});
    const states=await page.evaluate(()=>__MS.atlasMarkers().filter(m=>['beacon','chest','stone'].includes(m.kind)).map(m=>m.detail));
    assert(states.some(s=>s.startsWith('Cleared.')));assert(states.some(s=>s.startsWith('Already collected')));assert(states.filter(s=>s.startsWith('Lit.')).length===3);
    await page.screenshot({path:path.join(out,'cleared.png')});
    await page.setViewportSize({width:960,height:540});await page.screenshot({path:path.join(out,'compact.png')});
    await page.mouse.click(868,40);assert.equal(await page.evaluate(()=>__MS.G.state),'play');
    // New runs rebuild the artwork cache and reset navigation.
    await page.evaluate(()=>{__MS.start('ward');__MS.press('m');__MS.press('r');__MS.render();});
    assert.equal(await page.evaluate(()=>__MS.atlas.zoom),1);
    assert.equal(await page.evaluate(()=>__MS.atlas.selected),null);
    assert.deepEqual(errors,[]);
    console.log('PASS: detailed cache, keyboard/mouse zoom, pan bounds, keeper selection, labels, close controls, paused run, live objective states, new-run reset.');
    console.log('Screenshots: '+out);
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
