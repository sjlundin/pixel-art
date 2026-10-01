const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{const browser=await launch();try{
  const dir=shotDir('combat-stats'),samples=[];
  for(const compact of [false,true]) {
    const page=await browser.newPage({viewport:compact?{width:640,height:360}:{width:1440,height:810}}),errors=[];
    page.on('pageerror',e=>errors.push(e.message));await openGame(page,'combat-stats-'+compact);
    // Labelled combat fixture: ordinary input controls pause and return; no balance claim.
    await page.evaluate(()=>{
      const m=__MS;m.start('ward');m.G.waypointTutorial=false;m.warp(88,55);
      m.G.spawnT=999;m.G.player.inv=999;
      for(let i=0;i<12;i++)m.spawnEnemy('shroomp',m.G.player.x+25+i*5,m.G.player.y);
      m.tick(120);m.G.banner=null;m.render();
    });
    await page.screenshot({path:path.join(dir,`${compact?'compact':'normal'}-field.png`)});
    const before=await page.evaluate(()=>__MS.combatStats());
    assert(before.current.damage>0);assert(before.current.sources['weapon:slash'].damage>0);
    await page.keyboard.press('Escape');
    await page.evaluate(()=>__MS.tick(60));
    assert.deepEqual(await page.evaluate(()=>__MS.combatStats()),before,'pause changes no counters');
    await page.keyboard.press('Escape');await page.keyboard.press('m');
    await page.evaluate(()=>__MS.tick(60));
    assert.deepEqual(await page.evaluate(()=>__MS.combatStats()),before,'map changes no counters');
    await page.keyboard.press('Escape');await page.keyboard.press('h');await page.keyboard.press('Enter');
    await page.evaluate(()=>{__MS.G.enemies=[];__MS.tick(181);__MS.G.clearT=2;__MS.render();});
    const ended=await page.evaluate(()=>__MS.combatStats());assert.equal(ended.current,null);
    assert.equal(ended.last.outcome,'home');assert.equal(ended.last.damage,before.current.damage);
    await page.screenshot({path:path.join(dir,`${compact?'compact':'normal'}-return.png`)});
    await page.evaluate(()=>{__MS.G.clearT=2;});await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(()=>__MS.combatStats().current),null);
    assert.deepEqual(await page.evaluate(()=>__MS.combatStats().last),ended.last);
    samples.push({compact,result:ended.last});assert.deepEqual(errors,[]);await page.close();
  }
  fs.writeFileSync(path.join(dir,'performance.json'),JSON.stringify(samples,null,2));
  console.log('PASS: live collector, actual Escape/map/recall input, paused snapshots, immediate home reset and last result at two viewports. Labelled combat fixtures.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
