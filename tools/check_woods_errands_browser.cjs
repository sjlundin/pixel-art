const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(__dirname,'../demo/index.html'),'utf8').replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
  await page.route('http://woods-errands.test/**',r=>r.fulfill({contentType:'text/html',body:html}));await page.goto('http://woods-errands.test/');
  await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  const dir=path.join(__dirname,'../scratch/woods-errands');fs.mkdirSync(dir,{recursive:true});
  const shot=async name=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(dir,name+'.png')});};
  await page.evaluate(()=>{__MS.start('ward');__MS.META.camps.lanternrest=1;__MS.start('lanternrest');__MS.G.player.inv=1000;__MS.G.spawnT=1000;__MS.G.weapons={};});
  const talk=async(id,node=-1,confirm=true)=>page.evaluate(([id,node,confirm])=>{
   const k=__MS.G.map.keepers.find(k=>k.errand===id&&k.node===node);__MS.G.pickups=[];__MS.warp((k.x-8)/16,(k.y-8)/16+1);__MS.tick(1);if(__MS.HUB.near!==k)throw Error('Wrong keeper');__MS.press('Enter');if(confirm)__MS.press('Enter');
  },[id,node,confirm]);
  await talk('tools',-1,false);await shot('01-rowan');await page.evaluate(()=>__MS.press('Enter'));
  await talk('lanterns',-1,false);await shot('02-spring-errand');await page.evaluate(()=>__MS.press('Enter'));
  for(let i=0;i<3;i++)await talk('lanterns',i);
  await talk('lanterns');assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
  await page.evaluate(()=>{__MS.warp(114,21);__MS.tick(1);});await shot('03-mirror-spring');
  await page.evaluate(()=>{__MS.warp(34,74);__MS.tick(1);});await shot('04-spore-garden');
  for(let i=0;i<3;i++)await talk('tools',i);
  await talk('tools');assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
  await page.evaluate(()=>{__MS.warp(149,54);__MS.tick(1);__MS.press('Enter');__MS.press('Enter');__MS.choose('home');__MS.save();});
  await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  assert.deepEqual(await page.evaluate(()=>{__MS.start('lanternrest');return {tools:__MS.META.story.woods_tools,lanterns:__MS.META.story.woods_lanterns,lit:__MS.G.map.props.filter(p=>p.name==='ww_spring_lantern'&&p.d.a==='lit').length};}),{tools:true,lanterns:true,lit:3});
  assert.deepEqual(errors,[]);console.log('PASS: Chrome errand menus, restored spring/garden renders, banking and persistent light after reload.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
