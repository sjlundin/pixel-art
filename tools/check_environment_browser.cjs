const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const root=path.resolve(__dirname,'..'),dir=path.join(root,'scratch/environment');fs.mkdirSync(dir,{recursive:true});
  const html=fs.readFileSync(path.join(root,'demo/index.html'),'utf8').replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
  await page.route('http://environment.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('http://environment.test/');await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  const scenes=[['garden-pond','meadow',82,32],['farmyard','meadow',29,73],['flower-margin','meadow',124,57],['lanternrest','woods',149,56],['hollow-oak','woods',77,40],['mirror-spring','woods',115,22],['spore-garden','woods',34,73]];
  for(const [name,key,x,y] of scenes){
   await page.evaluate(([key,x,y])=>{
    __MS.start('ward');__MS.G.map=__MS.buildWorld(key);__MS.G.regionKey=key;
    if(!__MS.G.reg[key])__MS.G.reg[key]={state:'sleep',T:480,night:false,beacons:0};
    __MS.inspect(x,y);
    for(let i=0;i<180;i++){__MS.updateEnvironment(1/60);__MS.HUB.t+=1/60;}
    __MS.render();
   },[key,x,y]);
   const before=await page.locator('#game').screenshot();
   await page.evaluate(()=>{for(let i=0;i<120;i++)__MS.updateEnvironment(1/60);__MS.render();});
   const after=await page.locator('#game').screenshot();
   assert(!before.equals(after),name+' has no visible ambient motion');
   await page.screenshot({path:path.join(dir,name+'.png')});
   if(name==='mirror-spring'){
    await page.evaluate(()=>{for(const p of __MS.G.map.props)if(p.d.s==='ww_spring_lantern')p.d={...p.d,a:'lit'};__MS.render();});
    await page.screenshot({path:path.join(dir,'mirror-spring-restored.png')});
   }
  }
  await page.emulateMedia({reducedMotion:'reduce'});
  const reduced=await page.evaluate(()=>{
   const env=__MS.G.map.environment,before=JSON.stringify(env);__MS.render();
   const image=document.getElementById('game').toDataURL();
   for(let i=0;i<180;i++)__MS.updateEnvironment(1/60);__MS.render();
   return {state:before===JSON.stringify(env),image:image===document.getElementById('game').toDataURL()};
  });
  assert(reduced.state&&reduced.image,'Reduced motion should hold new effects still');
  await page.emulateMedia({reducedMotion:'no-preference'});
  const timing=await page.evaluate(()=>{
   const t=performance.now();for(let i=0;i<120;i++){__MS.updateEnvironment(1/60);__MS.render();}
   return ((performance.now()-t)/120).toFixed(2);
  });
  assert.deepEqual(errors,[]);
  console.log(`PASS Chrome: seven visibly animated scenes, restored spring, reduced-motion state/pixels, zero page errors. Review render average: ${timing}ms.`);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
