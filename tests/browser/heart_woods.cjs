const path=require('node:path'),assert=require('node:assert/strict');
const {launch, openGame, shotDir} = require('../browser.cjs');
(async()=>{
 const browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await openGame(page, 'heart_woods');
  const dir=shotDir('heart-woods');
  const shot=async name=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(dir,name+'.png')});};
  await page.evaluate(()=>{__MS.start('ward');__MS.META.camps.lanternrest=1;__MS.start('lanternrest');if(__MS.G.waypointTutorial)__MS.press('Enter');/* first-waypoint tutorial */__MS.G.player.inv=1000;__MS.G.spawnT=1000;__MS.G.weapons={};__MS.warp(112,47);__MS.tick(1);});
  await shot('01-lodge');
  await page.keyboard.press('e');await shot('02-journal-offer');
  await page.setViewportSize({width:640,height:360});await shot('02b-compact-offer');
  await page.setViewportSize({width:1440,height:810});
  await page.keyboard.press('Enter');await page.evaluate(()=>__MS.tick(90));await shot('03-captain');
  await page.evaluate(()=>{for(const e of __MS.G.enemies.filter(e=>e.lodgeGuard))__MS.damageEnemy(e,1e6);__MS.G.pickups=[];__MS.warp(112,47);__MS.tick(1);__MS.press('Enter');});await shot('04-journal');
  await page.setViewportSize({width:640,height:360});await shot('04b-compact-collection');
  await page.setViewportSize({width:1440,height:810});await page.keyboard.press('Enter');
  await page.evaluate(()=>{__MS.tick(1);__MS.G.questShow=0;__MS.G.banner=null;});await shot('04c-collected');
  assert.notEqual(await page.evaluate(()=>__MS.HUB.near?.role),'rangerLodge');
  await page.keyboard.press('m');await shot('05-map');
  await page.evaluate(()=>{__MS.press('m');__MS.warp(149,54);__MS.tick(1);__MS.press('Enter');__MS.press('Enter');});await shot('06-return');
  await page.evaluate(()=>{__MS.choose('home');__MS.save();});
  await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  assert.deepEqual(await page.evaluate(()=>{__MS.start('ward');return {fern:__MS.META.story.fern,open:__MS.HEROES.fern.unlock.test(),woods:!!__MS.META.regions.woods};}),{fern:true,open:true,woods:false});
  await page.evaluate(()=>{__MS.warp(91,39);__MS.tick(1);__MS.press('Enter');});await shot('07-recruited');
  await page.evaluate(()=>__MS.press('Enter'));assert.equal(await page.evaluate(()=>__MS.G.heroKey),'fern');
  assert.deepEqual(await page.evaluate(()=>{__MS.useFile(2);const absent=!__MS.META.story.fern;__MS.useFile(1);return {absent,fern:__MS.META.story.fern};}),{absent:true,fern:true});
  assert.deepEqual(errors,[]);
  console.log('PASS: real Chrome lodge/encounter/dialogue/map/home/hero renders, saved recruitment after reload, hero selection, isolated saves and no browser errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
