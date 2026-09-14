// Real engine, preview-only sprite adapter, exact-frame comparison and save isolation.
const {launch,serveRepo,root,shotDir}=require('../browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {execFileSync}=require('node:child_process');

(async()=>{
 const buildArgs=['tools/build_pip_refinement.py','--preview-only'];
 if(process.argv.includes('--use-built-game'))buildArgs.push('--use-built-game');
 execFileSync('python',buildArgs,{cwd:root});
 const out=shotDir('pip-refinement'),browser=await launch();
 try{
  const page=await browser.newPage({viewport:{width:1100,height:1400}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await serveRepo(page,'pip-review.test');
  await page.goto('http://pip-review.test/demo/pip-review.html');
  await page.waitForSelector('body[data-ready="true"]',{timeout:30000});
  await page.locator('#art-pause').click();
  const setup=await page.evaluate(()=>{
   const c=__PIP_REVIEW.combat,ms=c.ms;
   return {buffer:[ms.back.width,ms.back.height],scale:ms.ctx.getTransform().a,
    logical:[ms.sheets.garden_pip.w,ms.sheets.garden_pip.h],private:c.frame.contentWindow.__PIP_MEMORY_ONLY};
  });
  assert.deepEqual(setup,{buffer:[960,540],scale:2,logical:[24,24],private:true});
  const state=()=>page.evaluate(()=>{
   const G=__PIP_REVIEW.combat.ms.G;
   return {p:{x:G.player.x,y:G.player.y,hp:G.player.hp},enemies:G.enemies.map(e=>[e.x,e.y,e.hp]),time:G.time};
  });
  const pixels=()=>page.evaluate(()=>__PIP_REVIEW.combat.ms.back.toDataURL());
  const firstState=await state(),images=[];
  for(const key of ['original','first','refined']){
   await page.locator(`[data-art="${key}"]`).click();images.push(await pixels());
   assert.deepEqual(await state(),firstState,'Changing artwork does not alter simulation');
  }
  assert.notEqual(images[0],images[1]);assert.notEqual(images[1],images[2]);
  await page.evaluate(()=>{const c=__PIP_REVIEW.combat;c.ms.G.shake=.1;c.render()});
  const shakeFrame=await pixels();
  await page.locator('[data-art="first"]').click();await page.locator('[data-art="refined"]').click();
  assert.equal(await pixels(),shakeFrame,'Paused camera shake also freezes for comparison');
  await page.evaluate(()=>{__PIP_REVIEW.combat.ms.G.shake=0;__PIP_REVIEW.combat.render()});
  const poses=[];
  for(let n=0;n<8;n++){
   await page.locator('#frame').evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input'))},n);
   poses.push(await page.locator('.card:last-child canvas').first().evaluate(c=>c.toDataURL()));
  }
  assert.equal(new Set(poses).size,8);
  for(const p of ['hurt','talk','idle'])await page.locator('#pose').selectOption(p);
  const facing=await page.locator('.card:last-child canvas').first().evaluate(c=>c.toDataURL());
  await page.locator('#flip').click();
  assert.notEqual(facing,await page.locator('.card:last-child canvas').first().evaluate(c=>c.toDataURL()));
  await page.locator('#silhouette').click();
  await page.screenshot({path:path.join(out,'silhouettes.png'),fullPage:true});
  await page.locator('#flip').click();await page.locator('#silhouette').click();
  await page.screenshot({path:path.join(out,'review-desktop.png'),fullPage:true});
  const reports=[];
  for(const count of [30,80,150]){
   await page.locator('#crowd').selectOption(String(count));
   assert.equal(await page.evaluate(()=>__PIP_REVIEW.combat.spawned),count);
   const report=await page.evaluate(()=>{
    const c=__PIP_REVIEW.combat,ms=c.ms,first={x:ms.G.player.x,y:ms.G.player.y};
    for(let i=0;i<15;i++)ms.tick(1,1/60);
    c.render();
    return {spawned:c.spawned,remaining:ms.G.enemies.length,time:ms.G.time,
     moved:Math.hypot(ms.G.player.x-first.x,ms.G.player.y-first.y),shots:ms.G.projectiles.length};
   });
   assert(report.moved>0 && report.time>0 && report.shots>0);reports.push(report);
   for(const key of ['original','first','refined']){
    await page.locator(`[data-art="${key}"]`).click();
    fs.writeFileSync(path.join(out,`combat-${count}-${key}.png`),Buffer.from((await pixels()).split(',')[1],'base64'));
   }
   await page.evaluate(()=>{const c=__PIP_REVIEW.combat;for(let i=0;i<165;i++)c.ms.tick(1,1/60);c.render()});
   assert(await page.evaluate(()=>__PIP_REVIEW.combat.ms.G.time)>2,'Sustained real combat advances');
  }
  fs.writeFileSync(path.join(out,'combat-summary.json'),JSON.stringify(reports,null,2));
  await page.locator('#crowd').selectOption('80');await page.locator('#auto').uncheck();
  const frame=page.frames().find(f=>f.url().includes('/scratch/pip-refinement/game.html'));
  const before=await state();await frame.locator('#game').focus();await page.keyboard.down('ArrowRight');
  await page.evaluate(()=>{const c=__PIP_REVIEW.combat;for(let i=0;i<12;i++)c.ms.tick(1,1/60);c.render()});
  await page.keyboard.up('ArrowRight');assert((await state()).p.x>before.p.x);
  await page.locator('#auto').check();await page.locator('#reset').click();
  await page.setViewportSize({width:390,height:844});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.join(out,'review-mobile.png'),fullPage:true});
  assert.deepEqual(errors,[]);assert.equal(await page.locator('#error').textContent(),'');
  assert.deepEqual(await page.evaluate(()=>Object.keys(localStorage)),[]);
  console.log('PASS: real 30/80/150 enemy combat, frozen-frame artwork/camera comparisons, foot-size contract, 8 walk poses, facing, input, memory-only saves and mobile layout.');
  console.log(JSON.stringify(reports));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
