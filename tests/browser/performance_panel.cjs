const assert=require('node:assert/strict'),path=require('node:path');
const {launch,openGame,shotDir}=require('../browser.cjs');
(async()=>{const browser=await launch();try{
  for(const [name,width,height] of [['normal',1440,810],['compact',640,360]]){
    const context=await browser.newContext({viewport:{width,height},hasTouch:true});
    const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await openGame(page,'performance-panel-'+name);
    const state=()=>page.evaluate(()=>__MS.G.state),render=()=>page.evaluate(()=>__MS.render());
    const input=async(key)=>{await page.keyboard.press(key);await render();};
    const point=async(x,y,touch=false)=>{
      const r=await page.locator('#game').boundingBox(),px=r.x+x*r.width/960,py=r.y+y*r.height/540;
      if(touch)await page.touchscreen.tap(px,py);else await page.mouse.click(px,py);await render();
    };
    const control=async(key,touch=false)=>{
      await render();const b=await page.evaluate(key=>__MS.performanceControls.find(b=>b.key===key),key);
      assert(b,key);await point(b.x+b.w/2,b.y+b.h/2,touch);
    };
    const shot=async(label)=>{
      await render();await page.screenshot({path:path.join(shotDir('performance-panel'),`${name}-${label}.png`)});
      if(await state()==='performance'){
        const text=await page.evaluate(()=>{__MS.trace.text=[];__MS.render();const t=__MS.trace.text;__MS.trace.text=null;return t.filter(t=>t.state==='performance');});
        for(const t of text){const w=t.str.length*t.size,x=t.align==='right'?t.x-w:t.align==='center'?t.x-w/2:t.x;
          assert(x>=12&&x+w<=948&&t.y>=12&&t.y+t.size<=528,'text bounds: '+JSON.stringify(t));}
      }
    };
    await page.evaluate(()=>{__MS.start('ward');if(__MS.G.waypointTutorial)__MS.press('Enter');__MS.render();});
    await point(924,120,true);assert.equal(await state(),'pause');
    await point(736,377,true);assert.equal(await state(),'performance');await shot('01-empty-town');
    await control('last',true);await shot('02-no-last');await control('close',true);
    assert.equal(await state(),'pause');await input('Escape');
    // Labelled UI fixture: plausible mixed-build values, not ordinary-play balance evidence.
    await page.evaluate(()=>{
      const m=__MS;m.META.hero='violet';Object.assign(m.META.story,{violet:true,gatewayLead:true});m.start('ward');
      const g=m.G;g.waypointTutorial=false;g.gatewayThought=false;m.warp(88,55);g.spawnT=1e6;g.player.inv=999;
      g.weapons={fireball:6,slash:4,ice_shard:3,holy_book:2};g.cds=Object.fromEntries(Object.keys(g.weapons).map(k=>[k,1e6]));
      const r=g.combatStats,base=r.sources['weapon:fireball'];r.seconds=180;r.region='woods';r.sources={};
      r.build={hero:'violet',mastery:2,weapons:{...g.weapons},passives:{might:3,area:2,cooldown:2,amount:1},
        shrine:{might:3,armor:3,haste:2,luck:3,magnet:2,greed:2,cooldown:3,area:2,reroll:2,xp:3,revive:1,growth:2,arsenal:1,amount:1},
        preparation:['whetstone','spare_blade','star_charm','tonic','brew','salve','hourglass']};
      const add=(owner,name,rank,damage,kills,ownedSeconds,acquiredAt,extra={})=>{
        const [kind,key]=owner.split(':');r.sources[owner]={...JSON.parse(JSON.stringify(base)),owner,kind,key,name,rank,damage,kills,ownedSeconds,acquiredAt,channels:{primary:damage},...extra};
      };
      add('weapon:fireball','Fireball',6,4200,43,180,0,{channels:{primary:2500,explosion:1000,resonanceBurn:700}});
      add('weapon:slash','Star Sword',4,650,9,120,60,{interrupts:17,knockbacks:56});
      add('weapon:ice_shard','Ice Bloom',3,380,4,80,100,{enemiesSlowed:24,slowSeconds:88.4});
      add('weapon:holy_book','Unholy Book',2,960,10,60,120,{knockbacks:41});
      add('hero:violet','Violet',null,780,8,180,0,{channels:{hex:780},triggerDamage:{'weapon:fireball':780}});
      add('pickup:bomb_crate','Bomb pickup',null,400,8,0,150);
      r.damage=7370;r.kills=82;r.regions={};
      for(const [region,factor,seconds] of [['meadow',.25,120],['woods',.75,60]]){
        const sources=JSON.parse(JSON.stringify(r.sources));
        for(const row of Object.values(sources)){
          row.damage*=factor;row.kills=Math.floor(row.kills*factor);row.ownedSeconds=row.ownedSeconds?Math.min(row.ownedSeconds,seconds):0;
          for(const k in row.channels)row.channels[k]*=factor;
        }
        r.regions[region]={seconds,damage:r.damage*factor,kills:Object.values(sources).reduce((s,r)=>s+r.kills,0),sources};
      }
      m.render();
    });
    await shot('03-quiet-field');
    const before=await page.evaluate(()=>({stats:__MS.combatStats(),time:__MS.G.time,x:__MS.G.player.x}));
    await page.keyboard.down('d');await input('k');await page.keyboard.up('d');assert.equal(await state(),'performance');
    await page.evaluate(()=>__MS.tick(120));await shot('04-sources');
    assert.deepEqual(await page.evaluate(()=>({stats:__MS.combatStats(),time:__MS.G.time,x:__MS.G.player.x})),before);
    await control('source:0');await shot('05-fireball-damage');
    await input('ArrowDown');await input('u');await shot('06-sword-utility');
    await input('ArrowDown');await shot('07-ice-utility');await control('detailNext',true);await shot('08-utility-more');
    await control('sources');await control('next',true);await shot('09-pickup-page');
    await control('source:5',true);await shot('10-pickup-detail');
    await control('sources');await input('ArrowLeft');await input('r');await shot('11-woods-totals');
    const scoped=await page.evaluate(()=>__MS.performanceView());assert.equal(scoped.damage,7370*.75);
    assert.equal(scoped.rows[0].rate,4200*.75/60);
    await input('b');for(let i=0;i<4;i++){await control('section:'+i,true);await shot('12-build-'+i);}
    await input('Escape');assert.equal(await state(),'play');await page.evaluate(()=>__MS.tick(1));
    assert.equal(await page.evaluate(()=>__MS.G.player.x),before.x);
    await input('Escape');await point(736,377,true);assert.equal(await state(),'performance');
    await control('close',true);assert.equal(await state(),'pause');await shot('13-pause-entry');await input('Escape');
    // Actual held touch is cleared by opening the overlay; release cannot become movement on close.
    const cdp=await context.newCDPSession(page),r=await page.locator('#game').boundingBox();
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:r.x+r.width*.45,y:r.y+r.height*.6}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:r.x+r.width*.55,y:r.y+r.height*.6}]});
    await input('k');await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await input('Escape');await page.evaluate(()=>__MS.tick(5));assert.equal(await page.evaluate(()=>__MS.G.player.x),before.x);
    // Real tab switch while inspecting: panel stays paused and does not gain combat time.
    await input('k');await cdp.send('Emulation.setFocusEmulationEnabled',{enabled:false});
    const saved=await page.evaluate(()=>__MS.combatStats());
    const other=await context.newPage();await other.goto('about:blank');await other.bringToFront();
    await page.evaluate(()=>__MS.tick(30));assert.equal(await state(),'performance');
    await page.bringToFront();assert.deepEqual(await page.evaluate(()=>__MS.combatStats()),saved);
    await other.close();await control('close');
    await page.evaluate(()=>{__MS.G.state='choice';__MS.G.choice={sel:1};__MS.render();});
    await point(804,503,true);assert.equal(await state(),'performance');await control('close');assert.equal(await state(),'choice');
    await input('Escape');await input('h');await input('Enter');await page.evaluate(()=>{__MS.G.enemies=[];__MS.tick(181);__MS.G.clearT=2;__MS.render();});
    assert.equal(await state(),'clear');await shot('14-home-entry');await point(804,503);
    assert.equal(await page.evaluate(()=>__MS.performancePanel.tab),'last');await shot('15-last-expedition');
    await control('current',true);assert.equal(await page.evaluate(()=>__MS.performanceView().record),null);
    await control('close');assert.equal(await state(),'clear');await input('Enter');
    await input('k');assert.equal(await state(),'performance');assert.equal(await page.evaluate(()=>__MS.performancePanel.tab),'current');
    await control('last',true);assert(await page.evaluate(()=>!!__MS.performanceView().record));await control('close');
    await page.evaluate(()=>{__MS.warp(88,60);__MS.G.mods.guardCd=0;__MS.G.player.inv=0;__MS.hurtPlayer(999);__MS.render();});
    assert.equal(await state(),'over');await point(804,503,true);await shot('16-zero-time-death');
    await control('close');assert.equal(await state(),'over');
    // Real simulation totals from a controlled enemy setup, without writing the collector.
    await page.evaluate(()=>{
      const m=__MS;m.META.hero='pip';m.start('ward');if(m.G.waypointTutorial)m.press('Enter');
      m.warp(88,55);m.G.spawnT=999;m.G.player.inv=999;
      for(let i=0;i<12;i++)m.spawnEnemy('shroomp',m.G.player.x+25+i*5,m.G.player.y);
      m.tick(120);m.render();
    });
    const live=await page.evaluate(()=>__MS.combatStats().current);assert(live.damage>0);
    await input('k');assert.equal(await state(),'performance');
    assert.equal(await page.evaluate(()=>__MS.performanceView().rows[0].damage),live.sources['weapon:slash'].damage);
    await shot('17-live-combat');await control('close');
    assert.deepEqual(errors,[]);await context.close();
  }
  console.log('PASS: real keyboard/mouse/touch Performance entry and navigation, exact field/pause/choice/home/death returns, focus and held-input cleanup, immutable totals, regional rates and normal/compact screenshots. Mixed-build views are labelled fixtures.');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
