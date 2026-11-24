// Verify the shared hero density contract through the actual renderer and game.
const {launch,openGame,shotDir}=require('../browser.cjs');
const assert=require('node:assert/strict'),path=require('node:path');
(async()=>{
 const browser=await launch(),out=shotDir('hero-density');
 try{
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await openGame(page,'hero-density');
  for(const hero of ['pip','fern','violet']){
   const result=await page.evaluate(hero=>{
    const ms=__MS,s=ms.sheets[ms.HEROES[hero].sheet],ctx=ms.ctx;
    const expected=document.createElement('canvas');expected.width=48;expected.height=48;
    const g=expected.getContext('2d');g.imageSmoothingEnabled=false;
    let exact=true;
    for(let f=0;f<s.img.width/24;f++)for(const flip of [false,true])for(const white of [false,true]){
     ctx.clearRect(0,0,480,270);s.drawFrame(f,12,12,{flip,white});
     g.clearRect(0,0,48,48);g.save();if(flip){g.translate(48,0);g.scale(-1,1)}
     g.drawImage(white?s.white:s.img,f*24,0,24,24,0,0,48,48);g.restore();   // native 24px art, upscaled 2x on the 960x540 buffer
     const wanted=g.getImageData(0,0,48,48).data;
     exact &&= ctx.getImageData(0,0,48,48).data.every((v,i)=>v===wanted[i]);
    }
    ms.META.story.fern=true;ms.META.story.violet=true;ms.META.hero=hero;
    ms.start('ward');ms.G.waypointTutorial=false;ms.render();
    const town=ms.G.map.keepers.filter(k=>k.hero).every(k=>k.npc===ms.HEROES[k.hero].sheet);
    const violet=ms.G.map.keepers.find(k=>k.role==='violetRescue').npc;
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,crops=[];
    proto.drawImage=function(img,...args){if(img===s.img&&this!==ctx)crops.push(args.slice(0,4));return draw.call(this,img,...args)};
    try{ms.HUB.menu={kind:'hall',t:ms.G.map.keepers.find(k=>k.hero===hero),sel:0,msg:null};ms.render()}finally{proto.drawImage=draw}
    return {source:[s.sourceW,s.sourceH],logical:[s.w,s.h],exact,town,violet,crops,
     sheet:ms.G.hero.sheet,idle:[0,899,900,1049,1050].map(t=>s.frame('idle',t)),
     walk:[0,110,220,330,440].map(t=>s.frame('walk',t)),hurt:[s.done('hurt',159),s.done('hurt',160)]};
   },hero);
   assert.deepEqual(result.source,[24,24]);assert.deepEqual(result.logical,[24,24]);
   assert(result.exact);assert(result.town);assert.equal(result.violet,'violet_24');
   assert(result.crops.length>0);assert(result.crops.every(([x,y,w,h])=>x%24===0&&y===0&&w===24&&h===24));
   if(hero!=='pip'){
    assert.equal(result.sheet,hero+'_24');assert.deepEqual(result.idle,[0,0,1,1,0]);
    assert.deepEqual(result.walk,[2,3,4,5,2]);assert.deepEqual(result.hurt,[false,true]);
   }
   await page.screenshot({path:path.join(out,hero+'-menu.png')});
   await page.evaluate(()=>{
    const ms=__MS;ms.press('Escape');ms.warp(88,55);ms.G.spawnT=999;
    for(let i=0;i<30;i++){const a=i*2.39996,r=50+(i%8)*12;ms.spawnEnemy(i%2?'slime':'shroomp',ms.G.player.x+Math.cos(a)*r,ms.G.player.y+Math.sin(a)*r)}
    ms.tick(15);ms.render();
   });
   await page.keyboard.down('ArrowRight');const before=await page.evaluate(()=>__MS.G.player.x);
   await page.evaluate(()=>__MS.tick(12));await page.keyboard.up('ArrowRight');
   assert((await page.evaluate(()=>__MS.G.player.x))>before);
   await page.evaluate(()=>__MS.render());
   await page.screenshot({path:path.join(out,hero+'-combat.png')});
   const pose=await page.evaluate(()=>{
    const m=__MS,s=m.sheets[m.G.hero.sheet];m.G.player.inv=0;m.G.mods.revives=0;m.G.mods.guardCd=0;m.hurtPlayer(999);
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage,crops=[];
    proto.drawImage=function(img,...args){if(img===s.img&&this!==m.ctx)crops.push(args[0]);return draw.call(this,img,...args);};
    try{m.render();}finally{proto.drawImage=draw;}
    return {state:m.G.state,crops,expected:s.frame('hurt',m.HUB.t*1000)*s.sourceW};
   });
   assert.equal(pose.state,'over');assert(pose.crops.includes(pose.expected),'Result uses named hurt pose');
   await page.screenshot({path:path.join(out,hero+'-result-hurt.png')});
  }
  const fern=await page.evaluate(()=>{return __MS.buildWorld('woods').keepers.find(k=>k.role==='rangerLodge').npc});
  assert.equal(fern,'holy_book','The lodge holds the journal, not a second playable Fern');
  assert.deepEqual(errors,[]);
  console.log('PASS: every playable hero draws native 24px art at its 24px world size; timing, menu crops, town/rescue actors, combat and keyboard movement.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
