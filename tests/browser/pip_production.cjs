// The approved pixels must reach the production framebuffer and menus intact.
const {launch,openGame,shotDir}=require('../browser.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
(async()=>{
 const browser=await launch(),out=shotDir('pip-production');
 try{
  const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await openGame(page,'pip-production');
  const result=await page.evaluate(()=>{
   const ms=__MS,s=ms.sheets[ms.HEROES.pip.sheet],ctx=ms.ctx;
   const buffer=[ms.back.width,ms.back.height],logical=[s.w,s.h],source=[s.sourceW,s.sourceH];
   const expected=document.createElement('canvas');expected.width=48;expected.height=48;
   const g=expected.getContext('2d');g.imageSmoothingEnabled=false;
   const pixels=c=>Array.from(c.getImageData(0,0,48,48).data);
   let exact=true;
   for(let f=0;f<15;f++)for(const flip of [false,true])for(const white of [false,true]){
    ctx.clearRect(0,0,480,270);s.drawFrame(f,12,12,{flip,white});
    g.clearRect(0,0,48,48);g.save();if(flip){g.translate(48,0);g.scale(-1,1)}
    g.drawImage(white?s.white:s.img,f*24,0,24,24,0,0,48,48);g.restore();   // native 24px art, upscaled 2x on the 960x540 buffer
    const wanted=pixels(g);exact &&= pixels(ctx).every((v,i)=>v===wanted[i]);
   }
   const idle=[0,649,650,1149,1150,1799,1800,1919,1920].map(t=>s.frame('idle',t));
   const walk=Array.from({length:9},(_,i)=>s.frame('walk',i*85));
   const hurt=[s.frame('hurt',99999),s.done('hurt',159),s.done('hurt',160)];
   ms.start('ward');ms.G.waypointTutorial=false;ms.render();
   const npc=ms.G.map.keepers.find(k=>k.hero==='pip').npc;
   // Record actual menu blits to catch accidental logical-size source cropping.
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,crops=[];
   proto.drawImage=function(img,...args){if(img===s.img && this!==ctx)crops.push(args.slice(0,4));return draw.call(this,img,...args)};
   try{ms.META.hero='fern';ms.menu('hall')}finally{proto.drawImage=draw}
   return {buffer,logical,source,exact,idle,walk,hurt,npc,crops,hero:ms.G.hero.sheet};
  });
  assert.deepEqual(result.buffer,[960,540]);assert.deepEqual(result.logical,[24,24]);assert.deepEqual(result.source,[24,24]);
  assert.equal(result.exact,true,'All 15 frames, facing and white flashes draw every source pixel at 2x');
  assert.deepEqual(result.idle,[0,0,1,1,2,2,3,3,0]);assert.deepEqual(result.walk,[4,5,6,7,8,9,10,11,4]);
  assert.deepEqual(result.hurt,[12,false,true]);assert.equal(result.npc,'pip_24');assert.equal(result.hero,'pip_24');
  assert(result.crops.length>0);assert(result.crops.every(([x,y,w,h])=>x%24===0&&y===0&&w===24&&h===24));
  await page.screenshot({path:path.join(out,'hero-menu.png')});
  await page.evaluate(()=>{__MS.press('Escape');__MS.G.hero=__MS.HEROES.fern;__MS.inspect(87,38);__MS.render()});
  await page.screenshot({path:path.join(out,'town.png')});
  await page.evaluate(()=>{
   const ms=__MS;ms.META.hero='pip';ms.start('ward');ms.G.waypointTutorial=false;ms.warp(88,55);
   ms.G.spawnT=999;ms.G.weapons={slash:4,fireball:3,star:3};
   for(let i=0;i<80;i++){const a=i*2.39996,r=40+(i%8)*12;ms.spawnEnemy(i%2?'slime':'shroomp',ms.G.player.x+Math.cos(a)*r,ms.G.player.y+Math.sin(a)*r)}
   ms.tick(15);ms.render();
  });
  await page.screenshot({path:path.join(out,'combat.png')});
  await page.keyboard.down('ArrowRight');const before=await page.evaluate(()=>__MS.G.player.x);
  await page.evaluate(()=>__MS.tick(12));await page.keyboard.up('ArrowRight');
  assert((await page.evaluate(()=>__MS.G.player.x))>before);
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(out,'mobile.png')});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(result,null,2));
  console.log('PASS: production Pip pixel preservation, timing, menu crops, NPC, combat, input and responsive display.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
