const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(__dirname,'../demo/index.html'),'utf8').replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
  await page.route('http://farm.test/**',route=>route.fulfill({contentType:'text/html',body:html}));
  await page.goto('http://farm.test/',{waitUntil:'load'});await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  fs.mkdirSync(path.join(__dirname,'../scratch/farm-story'),{recursive:true});
  await page.evaluate(()=>{__MS.start('ward');__MS.inspect(39,60);__MS.render();});
  await page.screenshot({path:path.join(__dirname,'../scratch/farm-story/morrel.png')});
  await page.evaluate(()=>{__MS.G.state='play';__MS.warp(39,60);__MS.tick(1);__MS.press('Enter');__MS.render();});
  await page.screenshot({path:path.join(__dirname,'../scratch/farm-story/errand.png')});
  await page.evaluate(()=>{__MS.press('Enter');__MS.warp(43,60);__MS.tick(1);__MS.inspect(17,64);__MS.render();});
  await page.screenshot({path:path.join(__dirname,'../scratch/farm-story/spring.png')});
  const saved=await page.evaluate(()=>{
   const ms=__MS;ms.G.state='play';ms.HUB.menu=null;
   for(const b of ms.G.map.beacons){ms.warp(b.tx,b.ty);ms.G.enemies=[];ms.tick(1);}
   ms.warp(39,60);ms.tick(1);ms.press('Enter');ms.press('Enter');
   ms.useFile(1);const recruited=ms.META.story.morrel,tonic=ms.META.boosts.tonic;
   ms.useFile(2);const other=!!ms.META.story.morrel;ms.useFile(1);ms.ward();
   return {recruited,tonic,other,restored:ms.META.story.morrel};
  });
  assert.deepEqual(saved,{recruited:true,tonic:1,other:false,restored:true});
  await page.evaluate(()=>{__MS.inspect(88,34);__MS.render();});
  await page.screenshot({path:path.join(__dirname,'../scratch/farm-story/town-square.png')});
  await page.evaluate(()=>{
   const ms=__MS;ms.G.state='play';ms.warp(91,33);ms.tick(1);ms.press('Enter');ms.press('Enter');
   ms.warp(85,69);ms.G.enemies=[];ms.tick(1);ms.press('Enter');ms.render();
  });
  await page.screenshot({path:path.join(__dirname,'../scratch/farm-story/violet-rescue.png')});
  await page.evaluate(()=>{
   const ms=__MS;ms.press('Enter');
   ms.G.player.inv=1000;ms.tick(235);
   for(const b of ms.G.enemies.filter(e=>e.boss))ms.damageEnemy(b,1e9);
   ms.ward();ms.warp(91,36);ms.tick(1);ms.press('Enter');ms.render();
  });
  await page.screenshot({path:path.join(__dirname,'../scratch/farm-story/violet-selection.png')});
  await page.evaluate(()=>{__MS.press('Enter');__MS.press('Enter');__MS.save();});
  await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  assert.deepEqual(await page.evaluate(()=>{__MS.start('ward');return {hero:__MS.G.heroKey,violet:__MS.META.story.violet,lead:__MS.META.story.bossLead};}),{hero:'violet',violet:true,lead:true});
  assert.deepEqual(errors,[]);console.log('PASS: browser renders both quests and town hero selection; recruitment and chosen hero survive reload; save files remain isolated.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
