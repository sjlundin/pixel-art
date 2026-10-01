const assert=require('node:assert/strict'),load=require('../harness.cjs');
(async()=>{
 const m=await load(),p=m.G.player;
 m.G.texts=Array.from({length:100},(_,i)=>({str:'3 CRIT',x:p.x+40+i*2,y:p.y-8,t:i/100,color:'#fff'}));
 m.G.texts.push({str:'99',x:p.x,y:p.y,t:0,color:'#fff'},{str:'GUARD!',x:p.x,y:p.y,t:0,color:'#fff'},
  {str:'WEAK TO FIRE!',x:p.x,y:p.y,t:0,color:'#fff'});
 const original=JSON.stringify(m.G.texts),v=m.combatTextLayout();assert(v.damage.length<=8);
 assert(!v.damage.some(t=>t.str==='99'));assert.equal(v.essential[0].str,'GUARD!');assert.equal(v.discoveries[0].str,'WEAK TO FIRE!');
 assert.equal(JSON.stringify(m.G.texts),original,'Presentation leaves combat feedback data intact');
 for(const h of Object.values(m.HEROES))for(const state of ['idle','walk','hurt','talk'])assert(m.sheets[h.sheet].anim(state),h.name+' '+state);
 // Real scenery at the ordinary-play ritual canopy: a second named pose must survive its depth layer.
 m.G.enemies=[];m.G.state='review';m.G.banner=null;
 for(const hero of ['pip','fern','violet']){
  m.META.hero=hero;m.start('ward');m.G.enemies=[];m.G.state='review';
  const s=m.sheets[m.G.hero.sheet],draw=s.draw,poses=[];
  s.draw=function(...args){poses.push(args[0]);return draw.apply(this,args);};
  m.warp(145.4168,96.8439);const before=JSON.stringify(m.G);m.render();
  assert(poses.length>=2,hero+' remains visible through the ritual canopy without crowding');
  assert(poses.every(a=>a===m.G.player.anim));assert.equal(JSON.stringify(m.G),before);
  poses.length=0;m.warp(88,60);m.render();assert.equal(poses.length,1,'Open ground preserves normal depth');
  s.draw=draw;
 }
 console.log('PASS: bounded feedback, named poses, canopy visibility for all heroes and unchanged simulation state.');
})().catch(e=>{console.error(e);process.exitCode=1;});
