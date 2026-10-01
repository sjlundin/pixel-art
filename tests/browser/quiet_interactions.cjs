const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{
 const browser=await launch();
 try{
  for(const [name,width,height] of [['normal',1440,810],['compact',640,360]]){
   const context=await browser.newContext({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await openGame(page,'quiet-'+name);
   const shot=async label=>{await page.evaluate(()=>__MS.render());await page.screenshot({path:path.join(shotDir('quiet-interactions'),name+'-'+label+'.png')});};
   const setup=async quest=>page.evaluate(quest=>{
    const m=__MS;m.start('ward');if(m.G.waypointTutorial)m.press('Enter');m.META.story.morrel=true;m.META.story.violet=true;
    m.G.spawnT=1000;m.G.questShow=0;m.G.banner=null;
    const k=m.G.map.keepers.find(k=>quest?k.role==='morrelTown':k.shop==='smithy');
    if(quest)m.META.story.violet=false;
    m.warp((k.x-8)/16,(k.y-8)/16+1);m.tick(1);m.G.questShow=0;m.G.banner=null;m.render();
   },quest);
   await setup(false);await shot('service');
   const cue=await page.evaluate(()=>{
    const m=__MS,labels=[],draw=m.ctx.fillText;
    m.ctx.fillText=function(s,...args){labels.push(String(s));return draw.call(this,s,...args);};
    try{m.render();}finally{m.ctx.fillText=draw;}
    if(labels.some(s=>/ENTER:|Talk \[E\]|TALK TO/.test(s)))throw Error('Repeated talk text: '+labels.join('|'));
    return m.fieldControls().filter(b=>b.bubble);
   });
   assert.equal(cue.length,1);assert.equal(cue[0].marker,null);
   const r=await page.locator('#game').boundingBox();
   await page.touchscreen.tap(r.x+(cue[0].x+12)*r.width/480,r.y+(cue[0].y+12)*r.height/270);
   assert(await page.evaluate(()=>!!__MS.HUB.menu));await page.keyboard.press('Escape');
   await page.keyboard.press('e');assert(await page.evaluate(()=>!!__MS.HUB.menu));await page.keyboard.press('Escape');
   await page.keyboard.down('s');await page.evaluate(()=>__MS.tick(60));await page.keyboard.up('s');
   assert(!await page.evaluate(()=>__MS.fieldControls().some(b=>b.bubble)),'Walking away removes range cue');
   await setup(true);await shot('quest');
   assert.equal(await page.evaluate(()=>__MS.fieldControls().find(b=>b.bubble)?.marker),'!');
   const b=await page.evaluate(()=>__MS.fieldControls().find(b=>b.bubble));
   await page.mouse.click(r.x+(b.x+12)*r.width/480,r.y+(b.y+12)*r.height/270);
   assert.equal(await page.evaluate(()=>__MS.HUB.menu?.t.role),'morrelTown');
   await shot('dialogue');assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS: one local cue, no repeated talk instructions, real touch/mouse/E and walking out of range at normal/compact sizes with reduced motion.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
