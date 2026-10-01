function drawProp(p) {
  if(G.map.key==='woods'&&p===G.map.camp) {
    const restored=G.map.campState==='restored';
    sheets.ww_waystone.draw('glow',restored?G.time*1000:0,p.x,p.y,{alpha:restored?1:.45});
    if(!restored)sheets.ww_understory.draw('bramble',0,p.x,p.y+5);
    return;
  }
  if(p.d.hidden) return;
  if(G.regionKey==='woods' && p.name==='vault' && !p.taken && !META.story.bookRecovered && !META.story.bookHandedIn) sheets.holy_book.draw('idle',HUB.t*1000,p.x,p.y-20);
  const s = sheets[p.d.s], t = p.t + HUB.t * 1000;
  if(p.life) {
    const a=p.life,reduced=motionPreference?.matches,x=reduced?p.x:a.x,y=reduced?p.y:a.y;
    const moving=!reduced&&a.moving,clock=reduced?0:G.map.environment.time*1000+p.t;
    if(!a.fish) sheets.shadow.draw('idle',0,x,y+6,{alpha:.35,scale:.65});
    s.draw(moving&&!a.fish?'walk':'idle',clock,x,y,{flip:!reduced&&a.flip});
    return;
  }
  if(p.d.s==='ww_owl') {
    s.draw('idle',motionPreference?.matches?0:t,p.x,p.y,{flip:G.player.x<p.x-8});return;
  }
  if(p.d.s==='life_plants' || p.d.s==='ww_understory') {
    const reduced=motionPreference?.matches,clock=reduced?0:t;
    const dx=p.x-G.player.x,dy=p.y-G.player.y;
    const bend=reduced?0:Math.round(clamp(1-Math.hypot(dx,dy)/21,0,1)*3)*(dx<0?-1:1);
    const f=s.frame(p.d.a,clock),x=Math.round(p.x-s.w/2),y=(p.ty+1)*TS-s.h;
    // Brush past the leaves while their last four root pixels remain planted.
    ctx.drawImage(s.img,f*s.w,s.h-4,s.w,4,x,y+s.h-4,s.w,4);
    ctx.drawImage(s.img,f*s.w,0,s.w,s.h-4,x+bend,y,s.w,s.h-4);return;
  }
  if(p.d.s==='ww_root_barrier'){
    for(let dx=-16;dx<=16;dx+=16)s.draw(p.d.a,t,p.x+dx,(p.ty+1)*TS-8);return;
  }
  if(p.name==='farm_beehive'&&!motionPreference?.matches) {
    for(let i=0;i<3;i++){const a=HUB.t*2+i*2;ctx.fillStyle='#fee761';ctx.fillRect(Math.round(p.x+Math.cos(a)*14),Math.round(p.y-15+Math.sin(a*1.7)*6),2,1);}
  }
  if(!motionPreference?.matches && ['zen_maple','zen_cherry','zen_pine','zen_bamboo'].includes(p.name)) {
    // Shift only foliage; roots stay planted. Integer offsets keep the pixel edges sharp.
    const top=s.h-20,dx=Math.round(Math.sin(HUB.t*1.6+p.tx)*breeze(HUB.t)*1.5),x=Math.round(p.x-s.w/2),y=(p.ty+1)*TS-s.h;
    ctx.drawImage(s.img,0,top,s.w,s.h-top,x,y+top,s.w,s.h-top);
    ctx.drawImage(s.img,0,0,s.w,top,x+dx,y,s.w,top);return;
  }
  const scale = p.d.scale || 1;
  if (p.d.anchor === 'base') s.draw(p.d.a, t, p.x, (p.ty + 1) * TS - s.h * scale / 2+(p.visualY||0), { scale });
  else s.draw(p.d.a, t, p.x, p.y, { scale });
  // Tiny local pixel accents give the restored water and flames a visible pulse.
  if(p.name==='beacon'&&p.lit || p.name==='fountain'&&p.tx===17&&p.ty===62&&farmBeaconLit()) {
    const water=p.name==='fountain', clock=motionPreference?.matches?0:HUB.t;
    ctx.save();ctx.globalAlpha=.7;
    for(let i=0;i<6;i++) {const a=clock*1.4+i*Math.PI/3,r=water?22:10;ctx.fillStyle=water?'#2ce8f5':'#fee761';ctx.fillRect(Math.round(p.x+Math.cos(a)*r),Math.round(p.y-14+Math.sin(a)*6-(clock*8+i*3)%16),1,2);}
    ctx.restore();
  }
  if(p.name==='apothecary') {
    sheets.ui_bubble.draw(apothecaryOpen()?'coin':'dots',t,p.x,p.y-14);
    if(apothecaryOpen()) {sheets.potion.draw('idle',t,p.x-18,p.y+5);sheets.farm_supplies.draw('honey_pot',t,p.x+19,p.y+5);}
  }
  if(!motionPreference?.matches && (p.name==='smithy'||p.name==='tavern'||p.name==='library')) {
    const left=Math.round(p.x-s.w/2),top=(p.ty+1)*TS-s.h;
    // Small local details stay attached to their source and never enter gameplay state.
    if(p.name==='smithy') {
      ctx.fillStyle=Math.sin(HUB.t*9)>.2?'#fee761':'#f77622';ctx.fillRect(left+55,top+54,3,5);
      for(let i=0;i<3;i++) {const age=(HUB.t*.35+i/3)%1;ctx.globalAlpha=(1-age)*.4;ctx.fillStyle='#c0cbdc';ctx.fillRect(left+57+Math.round(age*8+Math.sin(age*5)),top+4-Math.round(age*14),3+Math.floor(age*3),2);}
    } else if(p.name==='tavern') {
      // Warm paper lanterns flicker softly, without a screen-wide light effect.
      ctx.globalAlpha=.25+.12*Math.sin(HUB.t*3);ctx.fillStyle='#fee761';
      for(const x of [16,74])ctx.fillRect(left+x+2,top+37,3,6);
    } else {
      for(let i=0;i<3;i++){const a=HUB.t*1.3+i*2.094;ctx.fillStyle=i%2?'#fee761':'#75c6bd';ctx.globalAlpha=.55;ctx.fillRect(left+38+Math.round(Math.cos(a)*11),top+73+Math.round(Math.sin(a)*4),1,2);}
    }
    ctx.globalAlpha=1;
  }
}
function drawServiceLabel() {
  if(HUB.menu||!inWard(G.player.x,G.player.y)||!['play','review'].includes(G.state))return;
  let near=null,distance=64;
  for(const k of G.map.keepers)if(k.service){const d=dist(k,G.player);if(d<distance){distance=d;near=k;}}
  if(!near)return;
  const label=near.shop==='apothecary'&&!apothecaryOpen()?'POTIONS - CLOSED':near.service,width=label.length*5+10;
  const building=near.building,art=building&&sheets[building.d.s];
  // Keep the prompt above the roof, clear of the hero and keeper at the doorway.
  const x=Math.round(near.x-width/2),y=Math.round(art?(building.ty+1)*TS-art.h*(building.d.scale||1)-16:near.y-35);
  ctx.fillStyle='rgba(24,20,37,.88)';ctx.fillRect(x,y,width,12);
  ctx.fillStyle=HUB.near===near?'#fee761':'#cfb27c';ctx.fillRect(x,y+11,width,1);
  text(label,near.x,y+3,HUB.near===near?'#fee761':'#eee6d5',5,'center',false);
}
