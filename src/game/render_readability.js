// Presentation only. Never change combat populations, hitboxes, damage or random draws.
function combatTextLayout(){
  const p=G.player,groups=new Map(),essential=[],discoveries=[];
  for(const t of G.texts){
    if(/^\d/.test(t.str)){
      if(Math.abs(t.x-p.x)<24&&Math.abs(t.y-p.y)<30)continue;
      const key=Math.floor(t.x/32)+':'+Math.floor(t.y/20),old=groups.get(key);
      if(!old||t.t<old.t)groups.set(key,t); // one recent damage sample per occupied cell
    }else if(/^(WEAK TO|RESISTS)/.test(t.str))discoveries.push(t);
    else if(!essential.some(o=>o.str===t.str&&dist(o,t)<40))essential.push(t);
  }
  const damage=[...groups.values()].sort((a,b)=>dist(a,p)-dist(b,p)).slice(0,8);
  return {damage,essential,discoveries};
}
function drawCombatFeedback(){
  const p=G.player,{damage,essential}=combatTextLayout();
  for(const t of damage)text(t.str.replace(' CRIT','!'),Math.round(t.x),Math.round(t.y),t.color,6,'center');
  for(const t of essential)text(t.str,Math.round(t.x),Math.round(Math.abs(t.x-p.x)<32&&Math.abs(t.y-p.y)<30?p.y-32:t.y),t.color,7,'center');
}
function drawThreatWarnings(){
  const endpoints=[];
  for(const e of G.enemies)if(e.tele>0){
    ctx.strokeStyle='rgba(254,231,52,0.8)';ctx.beginPath();ctx.arc(e.bolt.x,e.bolt.y,10+(motionPreference?.matches?0:Math.sin(G.time*30)*2),0,6.283);ctx.stroke();
  }
  for(const e of G.enemies)if(e.aim){
    const k=1-e.aimT/.4,ax=Math.round(e.aim.x),ay=Math.round(e.aim.y);
    ctx.strokeStyle='rgba(228,59,68,'+(.7+k*.3)+')';ctx.lineWidth=2;ctx.setLineDash([3,3]);ctx.lineDashOffset=motionPreference?.matches?0:-G.time*40;
    ctx.beginPath();ctx.moveTo(Math.round(e.x),Math.round(e.y)+3);ctx.lineTo(ax,ay+3);ctx.stroke();ctx.setLineDash([]);
    // Each charge path remains. Nearly identical destination annotations share one ring.
    if(!endpoints.some(q=>Math.hypot(q.x-ax,q.y-ay)<12)){
      endpoints.push({x:ax,y:ay});ctx.beginPath();ctx.arc(ax,ay+3,12-k*5,0,6.283);ctx.stroke();
    }
    ctx.lineWidth=1;
  }
}
function drawPlayerLocator(){
  if(G.state==='over'||recallWarp())return;   // no ground marker while the hero is in the air
  const p=G.player,crowded=G.enemies.filter(e=>!e.dead&&dist(e,p)<52).length>=6;
  // Tall scenery can hide the body even with no nearby enemies (notably the ritual canopy).
  // Match drawProp's anchors and depth order; leave artwork and collision untouched.
  const occluded=G.map.props.some(q=>{
    const s=sheets[q.d.s],scale=q.d.scale||1;
    if(q.d.hidden||q.life||!s||s.h*scale<=24||q.sy<=p.y+8)return false;
    const bottom=q.d.anchor==='base'?(q.ty+1)*TS+(q.visualY||0):q.y+s.h*scale/2;
    return Math.abs(q.x-p.x)<s.w*scale/2+10&&bottom>p.y-16&&bottom-s.h*scale<p.y+8;
  });
  // Show the same named pose above an overlapping canopy or crowded combat effects.
  if(crowded||occluded)sheets[G.hero.sheet].draw(p.anim,p.at,p.x,p.y-(sheets[G.hero.sheet].h-16)/2,{flip:p.flip});
  ctx.fillStyle='#181425';ctx.fillRect(Math.round(p.x)-7,Math.round(p.y)+8,14,3);
  ctx.fillStyle=p.anim==='hurt'?'#ffb4a3':'#2ce8f5';
  ctx.fillRect(Math.round(p.x)-6,Math.round(p.y)+9,4,1);ctx.fillRect(Math.round(p.x)+2,Math.round(p.y)+9,4,1);
}
