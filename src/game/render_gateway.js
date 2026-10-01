// Pixel geometry and the existing Arcana sheets keep the ritual in the world palette.
function drawCovenantCandle(x,y) {
  const r=G.map.ritual,low=r?.flame<=30;
  x=Math.round(x);y=Math.round(y);
  ctx.fillStyle='#181425';ctx.fillRect(x-3,y-1,7,12);
  ctx.fillStyle='#fee761';ctx.fillRect(x-4,y+9,9,2);
  ctx.fillStyle='#ffffff';ctx.fillRect(x-2,y,5,9);
  ctx.fillStyle='#c0cbdc';ctx.fillRect(x+1,y+3,2,6);
  ctx.fillStyle='#b86f50';ctx.fillRect(x,y-2,1,3);
  ctx.fillStyle=low?'#e43b44':'#f77622';ctx.fillRect(x-2,y-6,5,4);
  ctx.fillStyle=low?'#feae34':'#fee761';ctx.fillRect(x-1,y-7,3,5);
  ctx.fillStyle='#ffffff';ctx.fillRect(x,y-4,1,2);
}
function drawGatewayCircle() {
  if(G.regionKey!=='meadow'||!gatewayAvailable())return;
  const r=G.map.ritual,active=gatewayActive(),powered=META.story.gatewayPowered;
  const x=148*TS+8,y=92*TS+8,rad=GATEWAY_RITUAL.radius;
  const wizard=G.map.keepers.find(k=>['grandWizard','alderTown'].includes(k.role)&&keeperVisible(k));
  if(wizard)sheets.arc_floating_tome.draw('idle',HUB.t*1000,wizard.x+18,wizard.y-4);
  if(!active&&!powered)return;
  ctx.save();
  const color=active&&r.flame<=30?'#e43b44':powered?'#2ce8f5':'#fee761';
  const progress=powered?1:clamp(r.elapsed/GATEWAY_RITUAL.duration,0,1);
  ctx.globalAlpha=.9;
  for(let i=0;i<120;i++) {
    const a=i*Math.PI*2/120-Math.PI/2;
    ctx.fillStyle=i<Math.floor(progress*120)?'#2ce8f5':color;
    ctx.globalAlpha=i<Math.floor(progress*120)?.95:.5;
    ctx.fillRect(Math.round(x+Math.cos(a)*rad),Math.round(y+Math.sin(a)*rad),2,2);
  }
  ctx.globalAlpha=.6;
  for(let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    sheets.arc_rune_circle.draw('idle',motionPreference?.matches?0:HUB.t*1000,x+Math.cos(a)*(rad-10),y+Math.sin(a)*(rad-10),{scale:.5});
  }
  ctx.globalAlpha=1;
  sheets.arc_rune_circle.draw('idle',motionPreference?.matches?0:HUB.t*1000,x,y,{scale:1.5});
  if(powered){
    sheets.arc_spell_glint.draw('idle',HUB.t*1000,G.map.runegate.x,G.map.runegate.y-36);
    if(!META.story.gatewayReward)text('DUPLICATOR',x,y-24,'#2ce8f5',6,'center');
  }
  ctx.restore();
}
function drawGatewayHud() {
  if(!gatewayActive())return;
  const r=G.map.ritual,inside=dist(G.player,r)<=GATEWAY_RITUAL.radius;
  ctx.fillStyle='rgba(24,20,37,0.92)';ctx.fillRect(148,34,164,33);
  text(r.flame<=30?'CANDLE FADING':'COVENANT CANDLE',230,38,r.flame<=30?'#ffb4a3':'#fee761',7,'center');
  ctx.fillStyle='#313951';ctx.fillRect(156,49,148,4);
  ctx.fillStyle=r.flame<=30?'#e43b44':'#f77622';ctx.fillRect(156,49,Math.ceil(148*r.flame/100),4);
  text(inside?'STAY INSIDE - FILL THE RUNES':'RETURN TO CIRCLE - FLAME FADING',230,57,inside?'#2ce8f5':'#ffb4a3',5,'center');
}
