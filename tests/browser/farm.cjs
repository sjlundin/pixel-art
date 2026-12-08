const path=require('node:path'),assert=require('node:assert/strict');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async()=>{
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await openGame(page, 'farm');
  const out=shotDir('farm-story');
  await page.evaluate(()=>{__MS.start('ward');__MS.inspect(39,60);__MS.render();});
  await page.screenshot({path:path.join(out,'morrel.png')});
  await page.evaluate(()=>{__MS.G.state='play';__MS.warp(39,60);__MS.tick(1);__MS.press('Enter');__MS.render();});
  await page.screenshot({path:path.join(out,'errand.png')});
  await page.evaluate(()=>{__MS.press('Enter');__MS.warp(43,60);__MS.tick(1);__MS.inspect(17,64);__MS.render();});
  await page.screenshot({path:path.join(out,'spring.png')});
  const saved=await page.evaluate(()=>{
   const ms=__MS;ms.G.state='play';ms.HUB.menu=null;
   for(const b of ms.G.map.beacons){ms.warp(b.tx,b.ty);ms.tick(1);}
   ms.warp(39,60);ms.tick(1);ms.press('Enter');ms.press('Enter');
   ms.useFile(1);const recruited=ms.META.story.morrel,tonic=ms.META.boosts.tonic;
   ms.useFile(2);const other=!!ms.META.story.morrel;ms.useFile(1);ms.ward();
   return {recruited,tonic,other,restored:ms.META.story.morrel};
  });
  assert.deepEqual(saved,{recruited:true,tonic:1,other:false,restored:true});
  await page.evaluate(()=>{__MS.inspect(88,34);__MS.render();});
  await page.screenshot({path:path.join(out,'town-square.png')});
  await page.evaluate(()=>{const ms=__MS,k=ms.G.map.keepers.find(k=>k.shop==='apothecary');ms.G.state='play';ms.warp((k.x-8)/16+1,(k.y-8)/16);ms.tick(1);ms.render();});
  await page.screenshot({path:path.join(out,'shop-closed.png')});
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>__MS.HUB.menu.kind),'note');
  await page.evaluate(()=>__MS.render());
  await page.screenshot({path:path.join(out,'shop-note.png')});
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
   const ms=__MS;ms.G.state='play';ms.warp(91,33);ms.tick(1);ms.press('Enter');ms.press('Enter');
   ms.warp(85,69);ms.tick(1);ms.press('Enter');ms.render();
  });
  await page.screenshot({path:path.join(out,'violet-rescue.png')});
  await page.evaluate(()=>{
   // accepting seals the King's ring (an arena): skip the summoning, let his entrance play out, then fell him
   const ms=__MS;ms.press('Enter');
   ms.G.player.inv=1000;ms.G.arena.left=0;ms.tick(1);
   for(let i=0;i<600&&ms.G.bossIntro;i++)ms.tick(1);
   for(const b of ms.G.enemies.filter(e=>e.boss))ms.damageEnemy(b,1e9);
   ms.ward();ms.warp(91,36);ms.tick(1);ms.press('Enter');ms.render();
  });
  await page.screenshot({path:path.join(out,'violet-selection.png')});
  await page.evaluate(()=>{__MS.press('Enter');__MS.press('Enter');__MS.save();});
  await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  assert.deepEqual(await page.evaluate(()=>{__MS.start('ward');return {hero:__MS.G.heroKey,violet:__MS.META.story.violet,lead:__MS.META.story.bossLead};}),{hero:'violet',violet:true,lead:true});
  const returned=await page.evaluate(()=>{const ms=__MS,f=ms.G.map.keepers.find(k=>k.role==='morrelTown');ms.warp((f.x-8)/16,(f.y-8)/16);ms.tick(1);ms.render();return ms.HUB.near===f;});
  assert.equal(returned,false);
  await page.screenshot({path:path.join(out,'fountain-after-rescue.png')});
  await page.evaluate(()=>{const ms=__MS,k=ms.G.map.keepers.find(k=>k.shop==='apothecary');ms.warp((k.x-8)/16+1,(k.y-8)/16);ms.tick(1);ms.render();});
  await page.screenshot({path:path.join(out,'shop-open.png')});
  await page.keyboard.press('Enter');
  assert.equal(await page.evaluate(()=>__MS.HUB.menu.kind),'shop');
  await page.evaluate(()=>__MS.render());
  await page.screenshot({path:path.join(out,'shop-potions.png')});
  assert.deepEqual(errors,[]);console.log('PASS: browser renders both quests and town hero selection; recruitment and chosen hero survive reload; save files remain isolated.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
