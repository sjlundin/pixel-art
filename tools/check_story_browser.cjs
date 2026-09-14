const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(__dirname,'../demo/index.html'),'utf8').replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
  await page.route('http://story.test/**',route=>route.fulfill({contentType:'text/html',body:html}));
  await page.goto('http://story.test/');await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  const dir=path.join(__dirname,'../scratch/story-progression');fs.mkdirSync(dir,{recursive:true});
  const shot=async name=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(dir,name+'.png')});};
  await page.evaluate(()=>{__MS.start('ward');__MS.warp(85,40);__MS.tick(1);__MS.press('Enter');});await shot('01-gate-quest');
  await page.evaluate(()=>{__MS.press('Escape');Object.assign(__MS.META.story,{morrel:true,violet:true});__MS.ward();__MS.warp(91,36);__MS.tick(1);__MS.press('Enter');});await shot('02-violet-lead');
  await page.evaluate(()=>{__MS.press('Enter');__MS.press('Escape');__MS.menu('setout');});await shot('03-departure');
  await page.evaluate(()=>{__MS.press('Escape');__MS.start('woodsTrail');__MS.G.player.inv=1000;__MS.G.spawnT=1000;__MS.G.weapons={};__MS.warp(149,55);__MS.tick(1);});await shot('04-overgrown-camp');
  await page.evaluate(()=>{__MS.press('Enter');});await shot('05-camp-quest');
  await page.evaluate(()=>{__MS.press('Enter');__MS.tick(70);});await shot('06-camp-fight');
  await page.evaluate(()=>{for(const e of __MS.G.enemies.filter(e=>e.campGuard))__MS.damageEnemy(e,1e6);__MS.G.pickups=[];__MS.warp(149,54);__MS.tick(1);__MS.press('Enter');});await shot('07-restore-camp');
  await page.evaluate(()=>__MS.press('Enter'));await shot('08-camp-reward');
  await page.evaluate(()=>{__MS.choose('home');__MS.save();});
  await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  assert.deepEqual(await page.evaluate(()=>{__MS.start('lanternrest');return {camp:__MS.META.camps.lanternrest,region:__MS.G.regionKey,woodsClear:!!__MS.META.regions.woods};}),{camp:1,region:'woods',woodsClear:false});
  await shot('09-restored-camp');await page.evaluate(()=>__MS.press('m'));await shot('10-woodland-map');
  assert.deepEqual(await page.evaluate(()=>{__MS.useFile(2);const absent=!__MS.META.camps.lanternrest;__MS.useFile(1);return {absent,restored:__MS.META.camps.lanternrest};}),{absent:true,restored:1});
  assert.deepEqual(errors,[]);console.log('PASS: story screens, safe camp unlock across browser reload, isolated save files, no browser errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
