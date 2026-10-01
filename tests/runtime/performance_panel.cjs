const assert=require('node:assert/strict'),load=require('../harness.cjs');
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} != ${b}`);
const snap=m=>JSON.stringify(m.combatStats());
const hit=(m,key)=>{
  m.render();const b=m.performanceControls.find(b=>b.key===key);assert(b,key);
  m.els.game.listeners.pointerdown({clientX:b.x+b.w/2,clientY:b.y+b.h/2,pointerType:'mouse'});
};
const traces=m=>{m.trace.text=[];m.render();const text=m.trace.text;m.trace.text=null;return text;};
function bounds(m){
  for(const t of traces(m).filter(t=>t.state==='performance')){
    // Press Start 2P is monospace at one em per glyph; width does not rely on the fake canvas.
    const width=t.str.length*t.size,x=t.align==='right'?t.x-width:t.align==='center'?t.x-width/2:t.x;
    assert(x>=12&&x+width<=948,`horizontal overflow: ${JSON.stringify(t)}`);
    assert(t.y>=12&&t.y+t.size<=528,`vertical overflow: ${JSON.stringify(t)}`);
  }
}
(async()=>{
  const m=await load();const g=m.G;
  m.press('K');assert.equal(g.state,'performance');assert.equal(m.performanceView().record,null);
  bounds(m);hit(m,'last');assert.equal(m.performanceView().record,null);
  m.press('Escape');assert.equal(g.state,'play');
  // Each modal preserves its own routing and rewards; K cannot bypass it.
  for(const state of ['levelup','map','journal','review','pressure']){
    g.state=state;m.press('k');assert.equal(g.state,state);
  }
  g.state='play';g.bossIntro={};m.press('k');assert.equal(g.state,'play');g.bossIntro=null;
  g.openingThought=true;m.press('k');assert.equal(g.state,'play');g.openingThought=false;
  g.waypointTutorial=true;m.press('k');assert.equal(g.state,'play');g.waypointTutorial=false;
  m.menu('shrine');m.press('k');assert(m.HUB.menu);assert.equal(g.state,'play');m.HUB.menu=null;
  m.warp(88,60);g.spawnT=1e6;g.cds={slash:1e6};m.tick(60);
  // Legitimate reward selection records acquisition time and slot ordering.
  g.state='levelup';g.choices=[{type:'weapon',key:'fireball'}];g.sel=0;m.press('1');
  g.cds.fireball=1e6;m.tick(60);
  const e=m.spawnEnemy('shroomp',g.player.x+80,g.player.y);e.hp=100;
  m.damageEnemy(e,12,0,0,'steel',false,{owner:'weapon:fireball',channel:'primary'});
  const before=snap(m),time=g.time,x=g.player.x;
  m.events.keydown({key:'d',preventDefault(){}});m.press('k');
  assert.equal(g.state,'performance');m.tick(180);assert.equal(g.time,time);assert.equal(g.player.x,x);
  assert.equal(snap(m),before);
  let v=m.performanceView();assert.deepEqual(Array.from(v.rows,r=>r.owner),['weapon:slash','weapon:fireball','hero:pip']);
  near(v.rows[0].ownedSeconds,2);near(v.rows[1].ownedSeconds,1);near(v.rows[1].rate,12);
  assert.equal(v.rows[1].share,100);assert.equal(v.rows[0].damage,0);
  m.press('ArrowDown');m.press('Enter');bounds(m);
  assert.equal(m.performancePanel.view,'detail');assert.equal(m.performanceView().selected.key,'fireball');
  m.press('u');bounds(m);assert(traces(m).some(t=>t.str==='Slow enemy-seconds'));
  m.press('n');bounds(m);hit(m,'sources');assert.equal(m.performancePanel.view,'sources');
  m.press('b');for(let i=0;i<4;i++){bounds(m);m.press('ArrowRight');}
  m.press('b');assert.equal(snap(m),before);m.press('k');assert.equal(g.state,'play');
  // Return does not inherit the held D key or fire while the overlay is active.
  m.tick(1);assert.equal(g.player.x,x);
  m.press('Escape');g.pauseSel=5;g.focusPaused=true;m.press('k');m.press('Escape');
  assert.equal(g.state,'pause');assert.equal(g.pauseSel,5);assert.equal(g.focusPaused,true);
  m.press('Escape');
  // Real region transition, independent regional rates, retaining every source's zero rows.
  assert(m.travelGate({open:true,to:'woods'}));g.waypointTutorial=false;g.spawnT=1e6;g.enemies=[];
  m.tick(120);const woods=m.spawnEnemy('shroomp',g.player.x+80,g.player.y);woods.hp=100;
  m.damageEnemy(woods,6,0,0,'steel',false,{owner:'weapon:slash',channel:'primary'});
  m.press('k');m.press('r');v=m.performanceView();assert.equal(m.performancePanel.scope,'woods');
  near(v.rows[0].rate,3);assert.equal(v.rows[0].share,100);assert.equal(v.rows[1].damage,0);
  bounds(m);m.press('r');assert.equal(m.performancePanel.scope,'meadow');
  near(m.performanceView().rows[1].rate,12/(1+1/60));m.press('Escape');
  // Keep Exploring choice and finished results return to their exact state, never auto-resume.
  g.state='choice';g.choice={sel:1};m.press('k');m.press('k');assert.equal(g.state,'choice');assert.equal(g.choice.sel,1);
  m.press('Enter');assert.equal(g.state,'play');m.press('h');m.press('Enter');g.enemies=[];g.weapons={};m.tick(181);
  assert.equal(g.state,'clear');const last=snap(m);m.press('k');assert.equal(m.performancePanel.tab,'last');
  bounds(m);m.press('1');assert.equal(m.performanceView().record,null);m.press('2');assert(m.performanceView().record);
  m.press('k');assert.equal(g.state,'clear');assert.equal(snap(m),last);
  g.clearT=2;m.press('Enter');m.press('k');assert.equal(m.performancePanel.tab,'current');assert.equal(m.performanceView().record,null);
  hit(m,'last');assert(m.performanceView().record);hit(m,'close');
  m.warp(88,60);m.G.mods.guardCd=0;m.G.player.inv=0;m.hurtPlayer(999);assert.equal(m.G.state,'over');
  m.press('k');m.press('k');assert.equal(m.G.state,'over');
  m.useFile(2);m.ward();if(m.G.openingThought)m.press('Enter');m.press('k');
  assert.equal(m.G.state,'performance');m.press('2');assert.equal(m.performanceView().record,null);
  // Zero denominators, large values, all legitimate shrine ranks and every possible source page.
  m.press('Escape');m.useFile(1);m.ward();m.warp(88,60);
  const r=m.G.combatStats;r.build.weapons=Object.fromEntries(Object.keys(m.WEAPONS).map(k=>[k,6]));
  r.build.shrine={might:5,armor:5,haste:5,luck:5,magnet:5,greed:5,cooldown:5,area:5,reroll:3,xp:5,revive:1,growth:2,arsenal:1,amount:1};
  r.build.passives={heart:3,magnet:3,coin:3,might:3,amount:2};
  r.build.preparation=['whetstone','spare_blade','star_charm','tonic','brew','salve','hourglass'];
  const base=r.sources['weapon:slash'];
  for(const key of Object.keys(m.WEAPONS))r.sources['weapon:'+key]={...base,kind:'weapon',key,name:m.WEAPONS[key].name,rank:6};
  r.sources['weapon:slash'].damage=1234567;r.sources['weapon:slash'].channels={primary:1234567};r.damage=1234567;
  m.press('k');assert.equal(m.performanceView().rows[0].rate,null);
  for(let i=0;i<3;i++){bounds(m);m.press('ArrowRight');}
  hit(m,'source:0');bounds(m);m.press('b');for(let i=0;i<4;i++){bounds(m);m.press('ArrowRight');}
  const final=snap(m);m.render();m.render();assert.equal(snap(m),final);
  console.log('PASS: read-only performance views, scoped rates, source ordering, build context, modal gates, input cleanup, exact returns, empty/large/paged layouts and file isolation.');
})().catch(e=>{console.error(e);process.exitCode=1;});
