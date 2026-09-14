const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const html=fs.readFileSync(path.join(__dirname,'../demo/index.html'),'utf8').replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
  await page.route('http://book-quest.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('http://book-quest.test/');
  await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  const dir=path.join(__dirname,'../scratch/book-quest');fs.mkdirSync(dir,{recursive:true});
  const shot=async name=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(dir,name+'.png')});};
  await page.evaluate(()=>{__MS.start('ward');__MS.press('c');});
  assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
  await page.evaluate(()=>{__MS.META.regions.woods={clears:1,best:90};__MS.menu('unlocks');});await shot('01-elwin-lead');
  await page.evaluate(()=>{__MS.press('Enter');__MS.press('Escape');__MS.META.camps.lanternrest=1;__MS.start('lanternrest');__MS.G.player.inv=1000;__MS.G.spawnT=1000;__MS.G.weapons={};for(const b of __MS.G.map.beacons){__MS.warp(b.tx,b.ty);__MS.tick(1);}const v=__MS.G.map.props.find(p=>p.name==='vault');__MS.warp(v.tx,v.ty+3);__MS.tick(1);});await shot('02-archive');
  await page.evaluate(()=>{const v=__MS.G.map.props.find(p=>p.name==='vault');__MS.warp(v.tx,v.ty);__MS.tick(1);__MS.press('1');__MS.G.pickups=[];});
  assert(await page.evaluate(()=>__MS.G.carriedBook));await shot('03-recovered');
  await page.evaluate(()=>{const c=__MS.G.map.camp;__MS.warp(c.tx,c.ty+1);__MS.tick(1);__MS.press('Enter');__MS.press('Enter');});await shot('04-return');
  await page.evaluate(()=>{__MS.choose('home');__MS.ward();__MS.menu('unlocks');});await shot('05-hand-in');
  await page.evaluate(()=>{__MS.press('Enter');__MS.press('c');});await shot('06-codex');
  assert.equal(await page.evaluate(()=>__MS.menuItems(__MS.HUB.menu).length),8);
  await page.evaluate(()=>__MS.press('ArrowRight'));await shot('07-codex-page-two');
  // Select the Unholy Book formula through the actual canvas row hit target.
  const rect=await page.locator('#game').boundingBox();
  await page.mouse.click(rect.x+200/960*rect.width,rect.y+230/540*rect.height);
  assert.equal(await page.evaluate(()=>__MS.menuItems(__MS.HUB.menu)[__MS.HUB.menu.sel].key),'holy_book');
  // Confirmation must keep this read-only menu open.
  await page.evaluate(()=>__MS.press('Enter'));await shot('08-book-formula');
  assert.equal(await page.evaluate(()=>__MS.HUB.menu.kind),'codex');
  await page.evaluate(()=>__MS.save());await page.reload();await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  assert.deepEqual(await page.evaluate(()=>{__MS.start('ward');__MS.press('c');return {open:__MS.HUB.menu.kind,weapon:__MS.META.unlocks.holy_book,count:__MS.META.book.formulas.length};}),{open:'codex',weapon:true,count:8});
  await page.evaluate(()=>{__MS.press('Escape');__MS.useFile(2);__MS.ward();__MS.press('c');});
  assert.equal(await page.evaluate(()=>__MS.HUB.menu),null);
  await page.evaluate(()=>{__MS.useFile(1);__MS.ward();__MS.menu('unlocks');});assert.equal(await page.evaluate(()=>__MS.menuItems(__MS.HUB.menu).filter(i=>i.action==='book').length),0);
  assert.deepEqual(errors,[]);console.log('PASS: Chrome quest/archive/recovery/return/Codex rendering, pagination, read-only confirmation, real saved reload, duplicate reward prevention, slot isolation and no browser errors.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
