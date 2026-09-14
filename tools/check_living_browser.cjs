const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try {
  const page=await browser.newPage({viewport:{width:1440,height:810}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const root=path.resolve(__dirname,'..');
  const html=fs.readFileSync(path.join(root,'demo/index.html'),'utf8').replace('const DBG = /[?&]dbg/.test(location.search);','const DBG = true;').replaceAll('requestAnimationFrame(loop)','0');
  await page.route('http://landscape.test/**',r=>r.fulfill({contentType:'text/html',body:html}));
  await page.goto('http://landscape.test/');
  await page.waitForFunction(()=>window.__MS&&document.getElementById('loading').hidden);
  const result=await page.evaluate(()=>{
   __MS.start('ward');
   const m=__MS.G.map,art=__ASSETS.manifest;
   for(const [x,y,s,a] of __REGIONS.meadow.landscape){
    if(!"G,'os".includes(m.get(x,y)))throw Error('Landscape covers route or solid terrain');
    if(!art.find(v=>v.name===s)?.anims.some(v=>v.name===a))throw Error('Missing landscape tag');
   }
   const props=m.props.filter(p=>p.name.startsWith('life_'));
   if(props.some(p=>p.d.solid))throw Error('Decorative landscape blocks movement');
   const plants=art.find(v=>v.name==='life_plants');
   if(!plants.anims.some(a=>a.to>a.from&&a.dur===600&&a.loop))throw Error('Missing sway animation');
   return {tiles:m.landscape.size,plants:props.filter(p=>p.d.s==='life_plants').length,trees:props.filter(p=>p.d.s==='life_trees').length};
  });
  assert(result.tiles>100&&result.plants>20&&result.trees>0);
  const dir=path.join(root,'scratch/living-landscape');fs.mkdirSync(dir,{recursive:true});
  for(const [name,x,y] of [['gate-green',88,51],['orchard',126,56],['pond',31,79]]){
   await page.evaluate(([x,y])=>{__MS.inspect(x,y);__MS.tick(.6);__MS.render();},[x,y]);
   await page.screenshot({path:path.join(dir,'game-'+name+'.png')});
  }
  assert.deepEqual(errors,[]);console.log('PASS: browser landscape placement, tags, animation metadata, collision and three screenshots.',result);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
