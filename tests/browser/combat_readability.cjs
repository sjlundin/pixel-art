const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{const browser=await launch();try{
 const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await openGame(page,'combat-readability');const dir=shotDir('combat-readability'),metrics=[];
 for(const hero of ['pip','fern','violet'])for(const count of [0,30,80,150]){
  for(const mode of count===150?['day','night','reduced']:['day']){
   await page.emulateMedia({reducedMotion:mode==='reduced'?'reduce':'no-preference'});
   const data=await page.evaluate(({hero,count,mode})=>{
    const m=__MS;m.useFile(1);Object.assign(m.META.story,{violet:true,fern:true,gatewayLead:true});m.META.hero=hero;m.start('ward');
    m.G.waypointTutorial=false;m.warp(88,55);const g=m.G,p=g.player;g.banner=null;g.questShow=0;g.objectiveShown=m.worldObjective();
    if(count){
     g.spawnT=999;g.weapons=hero==='pip'?{slash:5,fireball:3,star:3}:hero==='fern'?{boomerang:5,holy_book:3,whip:3}:{fireball:5,ice_shard:5,lightning:3};g.cds={};
     const spots=[];for(let y=-104;y<=104;y+=12)for(let x=-200;x<=200;x+=12){if(Math.hypot(x,y)<24||m.footBlocked(p.x+x,p.y+y)||m.compAt(p.x+x,p.y+y+3)!==m.compAt(p.x,p.y+3))continue;spots.push({x,y,rank:((x+220)*73+(y+120)*131)%997});}
     spots.sort((a,b)=>a.rank-b.rank);
     for(let i=0;i<count;i++){const q=spots[i],e=m.spawnEnemy(['shroomp','slime','bat','spiny','spiny'][i%5],p.x+q.x,p.y+q.y);e.at=i*137;}
     if(mode==='night')g.reg.meadow.night=true;
     m.tick(18);
    }else{
     // Ordinary production spawns and starter build, no health or damage overrides.
     for(let i=0;i<600&&['play','levelup'].includes(g.state);i++)m.tick(1);
    }
    if(g.state==='levelup')m.press('1');g.banner=null;g.questShow=0;g.shake=0;m.render();
    return {hero,initial:count,mode,enemies:g.enemies.length,hp:p.hp,state:g.state,time:g.time,build:g.weapons,
      foes:g.enemies.map(e=>({type:e.type,x:e.x,y:e.y,hp:e.hp,dmg:e.dmg})),player:{x:p.x,y:p.y}};
   },{hero,count,mode});metrics.push(data);
   assert.equal(data.state,'play');if(count)assert(data.enemies>0);
   await page.screenshot({path:path.join(dir,`${hero}-${count?'stress-'+count:'ordinary-spawns'}-${mode}.png`)});
   await page.keyboard.down('ArrowDown');await page.evaluate(()=>__MS.tick(8));await page.keyboard.up('ArrowDown');
   if(await page.evaluate(()=>__MS.G.state==='levelup'))await page.keyboard.press('1');
   assert.equal(await page.evaluate(()=>__MS.G.state),'play');
  }
 }
 // Separately labelled scenery fixtures reproduce the ordinary ritual canopy occlusion.
 for(const compact of [false,true])for(const hero of ['pip','fern','violet'])for(const mode of ['day','night']){
  await page.setViewportSize(compact?{width:640,height:360}:{width:1440,height:810});
  await page.emulateMedia({reducedMotion:mode==='night'?'reduce':'no-preference'});
  await page.evaluate(({hero,mode})=>{
   const m=__MS;m.META.hero=hero;m.start('ward');m.G.waypointTutorial=false;
   m.warp(145.4168,96.8439);m.G.state='review';m.G.enemies=[];m.G.banner=null;m.G.questShow=0;
   m.G.reg.meadow.night=mode==='night';m.render();
  },{hero,mode});
  await page.screenshot({path:path.join(dir,`scenery-${hero}-${compact?'compact':'normal'}-${mode}.png`)});
 }
 fs.writeFileSync(path.join(dir,'scenarios.json'),JSON.stringify(metrics,null,2));assert.deepEqual(errors,[]);
 console.log('PASS: all heroes, ordinary production spawns and labelled 30/80/150 initial-enemy stress fixtures; three builds, night/reduced motion, real held movement.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
