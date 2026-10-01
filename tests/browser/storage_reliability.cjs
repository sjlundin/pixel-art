const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir,waitForGame}=require('../browser.cjs');
(async()=>{
 const browser=await launch();try{
  const out=shotDir('storage-reliability');
  for(const [label,width,height] of [['normal',1440,810],['compact',640,360]]){
   const page=await browser.newPage({viewport:{width,height}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   // Fresh test-only origin/context. Failure injection never touches a player's origin/profile.
   await page.addInitScript(()=>{
    const disk=window.localStorage,set=Storage.prototype.setItem,get=Storage.prototype.getItem,remove=Storage.prototype.removeItem;
    if(!get.call(disk,'fixture')){
     for(let n=1;n<=3;n++)set.call(disk,'meadow_file_'+n,JSON.stringify({acorns:n*100,book:{version:1},waypointTutorialSeen:true,journey:{owned:true,legacy:true,thoughtSeen:true,step:4},story:{morrel:true}}));
     set.call(disk,'fixture','yes');
    }
    window.storageFault={mode:'ok',disk:n=>get.call(disk,'meadow_file_'+n)};
    Object.defineProperty(window,'localStorage',{configurable:true,get(){if(storageFault.mode==='unavailable')throw new DOMException('Blocked','SecurityError');return disk;}});
    Storage.prototype.setItem=function(k,v){if(storageFault.mode==='writes'||storageFault.mode===k)throw new DOMException('Full','QuotaExceededError');return set.call(this,k,v);};
    Storage.prototype.removeItem=function(k){if(storageFault.mode==='delete')throw new DOMException('Blocked','SecurityError');return remove.call(this,k);};
   });
   await openGame(page,'storage-'+label,{onboarding:true,query:'dbg=1'});
   const shot=async name=>{await page.evaluate(()=>{__MS.trace.text=[];__MS.render();});await page.screenshot({path:path.join(out,label+'-'+name+'.png')});};
   await page.keyboard.press('Enter');await page.keyboard.press('Enter');
   if(await page.evaluate(()=>__MS.G.waypointTutorial))await page.keyboard.press('Enter');
   if(await page.evaluate(()=>__MS.G.state==='map'))await page.keyboard.press('Escape');
   await page.evaluate(()=>{storageFault.mode='writes';__MS.menu('shrine');});
   const before=await page.evaluate(()=>JSON.parse(storageFault.disk(1)).acorns);
   await page.keyboard.press('Enter');await page.waitForFunction(()=>!document.getElementById('save-status').hidden);
   assert.equal(await page.evaluate(()=>__MS.META.stats.might),1);
   assert.equal(await page.evaluate(()=>JSON.parse(storageFault.disk(1)).acorns),before);
   await shot('01-purchase-failed');
   assert((await page.evaluate(()=>__MS.trace.text)).some(t=>t.str==='SESSION ONLY BLESSING'));
   assert(!(await page.evaluate(()=>__MS.trace.text)).some(t=>t.str==='PERMANENT BLESSING'));
   await page.keyboard.press('Escape');
   const x=await page.evaluate(()=>__MS.G.player.x);await page.keyboard.down('d');await page.waitForTimeout(160);await page.keyboard.up('d');
   assert((await page.evaluate(()=>__MS.G.player.x))>x,'Warning must allow real movement');
   await shot('02-play-warning');
   const canvas=await page.locator('#game').boundingBox(),notice=await page.locator('#save-status').boundingBox();
   assert(canvas.y+canvas.height<=notice.y+1,'Warning reserves space without covering gameplay');
   assert(notice.y>=0&&notice.y+notice.height<=height+1);
   // Real keyboard navigation remains usable through pause, journal, title and all slots.
   await page.evaluate(()=>{__MS.META.story.gatewayReward=true;__MS.META.story.gatewayLead=true;__MS.save();});
   await page.keyboard.press('j');await page.keyboard.press('ArrowRight');await shot('03-journal-warning');await page.keyboard.press('j');
   await page.keyboard.press('p');await shot('04-pause-warning');await page.keyboard.press('t');
   await shot('05-title-warning');await page.keyboard.press('Enter');await shot('06-files-warning');
   for(let n=2;n<=3;n++){
    await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>__MS.file),n);
    await page.evaluate(n=>{__MS.META.acorns=n*111;__MS.save();},n);
    await page.keyboard.press('p');await page.keyboard.press('t');await page.keyboard.press('Enter');
   }
   const expected=await page.evaluate(()=>[1,2,3].map(n=>JSON.parse(__MS.persistence.pending.get('meadow_file_'+n).value).acorns));
   await page.locator('#save-retry').click();assert(await page.locator('#save-status').isVisible());
   await page.evaluate(()=>{storageFault.mode='ok';});await page.locator('#save-retry').click();
   await page.waitForFunction(()=>document.getElementById('save-status').hidden);await shot('07-recovered-files');
   assert.deepEqual(await page.evaluate(()=>[1,2,3].map(n=>JSON.parse(storageFault.disk(n)).acorns)),expected);
   await page.reload();await waitForGame(page);await page.keyboard.press('Enter');
   for(let n=1;n<=3;n++)assert.equal(await page.evaluate(n=>__MS.fileSummary(n).acorns,n),expected[n-1]);
   await page.keyboard.press('Enter');
   // Mid-session automatic recovery without clicking or dismissing a modal.
   await page.evaluate(()=>{storageFault.mode='writes';__MS.META.acorns+=7;__MS.save();});
   await page.waitForFunction(()=>!document.getElementById('save-status').hidden);
   await page.evaluate(()=>{storageFault.mode='ok';});
   await page.waitForFunction(()=>document.getElementById('save-status').hidden,{},{timeout:7000});
   // Result wording is truthful for actual home/death write failures.
   await page.evaluate(()=>{
    storageFault.mode='writes';const m=__MS;m.warp(88,60);m.G.player.inv=0;m.G.mods.guardCd=0;m.G.mods.revives=0;m.G.acorns=9;m.hurtPlayer(9999);
   });
   await shot('08-death-in-memory');
   await page.evaluate(()=>{__MS.trace.text=[];__MS.render();});
   assert((await page.evaluate(()=>__MS.trace.text)).some(t=>t.str==='PROGRESS IN MEMORY'));
   assert(!(await page.evaluate(()=>__MS.trace.text)).some(t=>t.str==='BANKED PROGRESS'));
   await page.keyboard.press('Enter');
   await page.evaluate(()=>{
    const m=__MS;m.warp(88,60);m.G.carriedBook=true;m.G.choiceAt=.01;m.G.spawnT=10000;m.G.player.inv=10000;m.tick(2);
   });
   await page.waitForFunction(()=>__MS.G.state==='choice');
   const box=await page.locator('#game').boundingBox();await page.mouse.click(box.x+135/480*box.width,box.y+188/270*box.height);
   assert.equal(await page.evaluate(()=>__MS.G.state),'clear');await page.waitForFunction(()=>__MS.G.clearT>1.5);await shot('09-home-in-memory');
   await page.evaluate(()=>{__MS.trace.text=[];__MS.render();});assert((await page.evaluate(()=>__MS.trace.text)).some(t=>t.str==='DISCOVERIES IN MEMORY'));
   // Deletion is never claimed when removeItem failed.
   await page.evaluate(()=>{storageFault.mode='ok';__MS.retryStorage();__MS.title();__MS.files();storageFault.mode='delete';});
   await page.keyboard.press('x');await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
   assert.match(await page.evaluate(()=>__MS.FILES.error),/DELETE FAILED/);
   await page.waitForFunction(()=>!document.getElementById('save-status').hidden);await shot('10-delete-failed');
   assert(await page.evaluate(()=>storageFault.disk(__MS.FILES.sel+1)));
   assert.deepEqual(errors,[]);await page.close();
  }
  // Getter throws at boot, then recovery reveals a real saved garden: keep it intact.
  const page=await browser.newPage({viewport:{width:640,height:360}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const disk=window.localStorage;disk.setItem('meadow_file_1',JSON.stringify({acorns:777,book:{version:1}}));
   window.storageFault={blocked:true,raw:()=>disk.getItem('meadow_file_1')};
   Object.defineProperty(window,'localStorage',{get(){if(storageFault.blocked)throw new DOMException('Blocked','SecurityError');return disk;}});
  });
  await openGame(page,'storage-unavailable',{onboarding:true,query:'dbg=1'});
  await page.waitForFunction(()=>!document.getElementById('save-status').hidden);
  await page.keyboard.press('Enter');await page.screenshot({path:path.join(out,'compact-11-unavailable-files.png')});
  await page.keyboard.press('Enter');assert.equal(await page.evaluate(()=>__MS.screen),'run');
  await page.evaluate(()=>{storageFault.blocked=false;});await page.locator('#save-retry').click();
  assert.equal(await page.evaluate(()=>JSON.parse(storageFault.raw()).acorns),777);
  await page.screenshot({path:path.join(out,'compact-12-protected-existing-save.png')});
  assert(await page.locator('#save-status').isVisible());assert.deepEqual(errors,[]);
  console.log('PASS: normal/compact warning, real purchase/movement/journal/pause/title/file selection/retry/home/delete controls, all-three-file browser reload, automatic recovery, unavailable getter and protected existing save.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
