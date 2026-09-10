// A 960x540 pixel-art menu layer, composited over the 480x270 game world.
// Five tall rows per page; descriptions never share a row with borders or prices.
const MENU_W=960,MENU_H=540,MENU_PAGE_SIZE=5;
const menuCanvas=document.createElement('canvas');menuCanvas.width=MENU_W;menuCanvas.height=MENU_H;
const menuCtx=menuCanvas.getContext('2d');
let menuReady=false,menuHitRegions=[];
const MENU_INK={white:'#ffffff',body:'#e4ebf3',gold:'#fee761',muted:'#bbcbdc',good:'#a2e89a',bad:'#ffb4a3'};
function uiText(str,x,y,color=MENU_INK.white,size=16,align='left'){
  menuCtx.font=`${size}px "Press Start 2P", monospace`;menuCtx.textAlign=align;menuCtx.textBaseline='top';
  menuCtx.fillStyle='#181425';menuCtx.fillText(String(str),Math.round(x)+1,Math.round(y)+2);
  menuCtx.fillStyle=color;menuCtx.fillText(String(str),Math.round(x),Math.round(y));
}
function uiLines(str,width,size=16){
  const n=Math.max(1,Math.floor(width/size)),out=[];
  for(const para of String(str||'').split('\n')){
    let line='';
    for(let word of para.split(' ')){
      if(line.length+word.length+1>n&&line){out.push(line);line='';}
      while(word.length>n){out.push(word.slice(0,n));word=word.slice(n);}
      line+=(line?' ':'')+word;
    }
    out.push(line);
  }
  return out;
}
function uiParagraph(str,x,y,width,color=MENU_INK.body,size=16,lineHeight=22){
  const lines=uiLines(str,width,size);lines.forEach((line,i)=>uiText(line,x,y+i*lineHeight,color,size));
  return y+lines.length*lineHeight;
}
function uiPanel(x,y,w,h,selected=false,wood=false){
  const s=sheets[wood?'ui_panel_gold':'ui_panel'],anim=wood?'wood':selected?'selected':'normal',sx=s.anim(anim).from*24;
  const cols=[[0,4,x,8],[4,16,x+8,w-16],[20,4,x+w-8,8]],rows=[[0,4,y,8],[4,16,y+8,h-16],[20,4,y+h-8,8]];
  for(const r of rows)for(const c of cols)menuCtx.drawImage(s.img,sx+c[0],r[0],c[1],r[1],c[2],r[2],c[3],r[3]);
}
function uiSprite(name,anim,x,y,box=40){
  const s=sheets[name];if(!s)return;
  const frame=typeof anim==='number'?anim:s.frame(anim||s.first.name,HUB.t*1000);
  const scale=Math.min(box/s.w,box/s.h),w=Math.round(s.w*scale),h=Math.round(s.h*scale);
  menuCtx.drawImage(s.img,frame*s.w,0,s.w,s.h,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
function itemSprite(m,it,x,y,box=38){
  if(m.kind==='shrine')return uiSprite(STATS[it.key].sheet||'ui_stat',it.key,x,y,box);
  if(m.kind==='setout')return uiSprite(it.key==='ward'?'zen_torii':it.key==='camp'?'beacon':'waystone',it.key==='camp'?'lit':undefined,x,y,box);
  const name=it.weapon||it.iconName||SHOPS[m.t.shop]?.find(v=>v.key===it.key)?.icon;
  uiSprite(name,iconFrame(name),x,y,box);
}
function menuItemState(m,it){
  if(m.kind==='shrine'){
    if(it.maxed)return {allowed:false,status:'MAX',reason:'This blessing is fully upgraded.'};
    if(it.capped)return {allowed:false,status:'LOCKED',reason:it.cap===0?`Chart ${it.req} region${it.req===1?'':'s'} to unlock.`:'Chart another region to raise this cap.'};
  }else if(m.kind==='setout')return it.open?{allowed:true,status:'OPEN',action:'ENTER: SET OUT'}:{allowed:false,status:'LOCKED',reason:it.key==='camp'?'Light the Ford Camp first.':'Clear Kingshill and return home first.'};
  else if(it.permanent){
    if(it.owned)return {allowed:false,status:'LEARNED',reason:'Already in your power pool.'};
    if(it.gated)return {allowed:false,status:'LOCKED',reason:`Chart ${it.req} regions to learn this weapon.`};
  }else if(it.owned>=3)return {allowed:false,status:'PACKED',reason:'You can carry three at a time.'};
  if(META.acorns<it.cost)return {allowed:false,status:String(it.cost),action:'NOT ENOUGH ACORNS',reason:`You need ${it.cost-META.acorns} more acorns.`};
  return {allowed:true,status:String(it.cost),action:`ENTER: ${m.kind==='shrine'?'UPGRADE':it.permanent?'LEARN':'BUY'} (${it.cost})`};
}
function keeperCount(m){return m.kind==='hall'?4:m.kind==='bestiary'?ENEMY_ORDER.length:m.kind==='records'?keeperRecords().length:menuItems(m).length;}
function keeperPage(m){return Math.floor(m.sel/MENU_PAGE_SIZE);}
function keeperRow(i){return {x:48,y:88+(i%MENU_PAGE_SIZE)*58,w:420,h:54};}
function keeperPageMove(d){const m=HUB.menu,n=keeperCount(m);if(n<=MENU_PAGE_SIZE)return;const pages=Math.ceil(n/MENU_PAGE_SIZE);m.sel=Math.min(n-1,((keeperPage(m)+d+pages)%pages)*MENU_PAGE_SIZE+m.sel%MENU_PAGE_SIZE);m.msg=null;SFX.select();}
function uiButton(label,x,y,w,h,fn,enabled=true){uiPanel(x,y,w,h,enabled);uiText(label,x+w/2,y+(h-14)/2,enabled?MENU_INK.gold:MENU_INK.muted,14,'center');menuHitRegions.push({x,y,w,h,fn});}
function keeperCanvasClick(p){const x=p.x*2,y=p.y*2;for(const hit of menuHitRegions)if(x>=hit.x&&x<hit.x+hit.w&&y>=hit.y&&y<hit.y+hit.h){hit.fn();return;}}
function keeperRecords(){
  const b=META.best,entries=[['Runs',META.runs,'Adventures started beyond the garden.'],['Deaths',META.deaths,'Runs that ended before you made it home.'],['Longest run',fmtTime(b.time),'Your longest adventure so far.'],['Most kills',b.kills,'The most enemies defeated in one run.'],['Total kills',META.kills,'Enemies defeated across all your runs.'],['Acorns earned',META.earned,'All acorns you have brought home.'],['Acorns lost',META.lost,'Unbanked acorns lost while pressing on.'],['Camps lit',Object.keys(META.camps).length,'Lit camps provide new starting points.']];
  for(const k of REGION_ORDER){const r=META.regions[k];entries.push([REGION_DEFS[k].name,r?`CLEARED ${r.clears}x`:'NOT CHARTED',r?`Best time: ${fmtTime(r.best)}. Return safely to bank your progress.`:'Clear this region and return home to chart it.']);}
  return entries;
}
function keeperRows(m){
  if(m.kind==='hall')return [...HERO_ORDER,null].map(k=>({key:k,name:k&&heroOpen(k)?HEROES[k].name:'Unknown hero',sub:k&&heroOpen(k)?(META.hero===k?'CHOSEN':'AVAILABLE'):'LOCKED',sprite:k&&heroOpen(k)?HEROES[k].sheet:'portrait',anim:k&&heroOpen(k)?'idle':'locked'}));
  if(m.kind==='bestiary')return ENEMY_ORDER.map(k=>({key:k,name:beast(k).met?(ETYPES[k].title||k).replaceAll('_',' '):'Unknown creature',sub:beast(k).met?(ETYPES[k].boss?'BOSS':'CREATURE'):'NOT ENCOUNTERED',sprite:beast(k).met?k:'portrait',anim:beast(k).met?'walk':'locked'}));
  if(m.kind==='records')return keeperRecords().map((r,i)=>({key:i,name:r[0],sub:String(r[1]),sprite:'acorn',anim:'idle'}));
  return menuItems(m).map(it=>({...it,sub:m.kind==='shrine'?`LEVEL ${it.lv}/${it.max}`:m.kind==='setout'?'STARTING POINT':it.permanent?'PERMANENT':`ONE RUN - ${it.owned||0} PACKED`,state:menuItemState(m,it)}));
}
function drawKeeperList(m,rows){
  const start=keeperPage(m)*MENU_PAGE_SIZE;
  for(let i=start;i<Math.min(rows.length,start+MENU_PAGE_SIZE);i++){
    const it=rows[i],r=keeperRow(i),sel=i===m.sel;uiPanel(r.x,r.y,r.w,r.h,sel);
    if(it.sprite)uiSprite(it.sprite,it.anim,r.x+28,r.y+27,36);else itemSprite(m,it,r.x+28,r.y+27);
    uiText(it.name.toUpperCase(),r.x+58,r.y+10,sel?MENU_INK.gold:MENU_INK.white,16);
    uiText(it.sub,r.x+58,r.y+33,MENU_INK.body,12);
    if(it.state){const state=it.state;uiText(state.status,r.x+r.w-14,r.y+32,state.allowed?MENU_INK.gold:MENU_INK.bad,14,'right');if(/^\d+$/.test(state.status))uiSprite('acorn','idle',r.x+r.w-28-state.status.length*14,r.y+39,16);}
    if(sel)uiSprite('ui_cursor','bounce',r.x-8,r.y+26,20);
    menuHitRegions.push({...r,fn:()=>{if(m.sel===i&&!['records','bestiary'].includes(m.kind))menuConfirm();else{m.sel=i;m.msg=null;SFX.select();}}});
  }
  const pages=Math.ceil(rows.length/MENU_PAGE_SIZE);
  if(pages>1){uiButton('<',48,382,44,28,()=>keeperPageMove(-1));uiText(`${keeperPage(m)+1} / ${pages}`,258,390,MENU_INK.body,14,'center');uiButton('>',424,382,44,28,()=>keeperPageMove(1));}
}
function drawKeeperDetail(m,it){
  const x=510,width=376;let y=104,footer=null;
  if(m.kind==='hall'){
    const h=HEROES[it.key],open=h&&heroOpen(it.key);
    uiText(open?'CHOOSE YOUR HERO':'NOT RECRUITED',x,y,MENU_INK.muted,12);
    y=uiParagraph(it.name.toUpperCase(),x,128,width,MENU_INK.gold,20,26)+12;
    if(!open){uiParagraph(h?h.unlock.text:FUTURE_HERO.hint,x,y,width);uiButton('LOCKED',510,356,376,40,()=>menuConfirm(),false);return null;}
    uiText(`${h.hp/2} HEARTS   SPEED ${h.speed}`,x,y,MENU_INK.body,14);y+=28;
    y=uiParagraph(WEAPONS[h.weapon].name+' / '+h.trait,x,y,width,MENU_INK.good,14,20)+12;
    uiText(h.passiveName,x,y,MENU_INK.gold,14);y+=24;
    uiParagraph(h.passiveDesc,x,y,width,MENU_INK.body,16,22);
    const rank=masteryRank(it.key),next=rank>=4?'MASTERED':rank===0?WEAPONS[h.exclusive].name:rank===1?h.perk:rank===3?h.perk2:MASTERY[rank];
    footer=`Mastery ${rank}/4. Next: ${next}. Earn stars by clearing regions and returning home with this hero.`;
    uiButton(META.hero===it.key?'ENTER: KEEP HERO':'ENTER: CHOOSE',510,356,376,40,()=>menuConfirm());
  }else if(m.kind==='bestiary'){
    const b=beast(it.key),d=ETYPES[it.key];uiText(b.met?(d.boss?'BOSS':'CREATURE'):'UNDISCOVERED',x,y,MENU_INK.muted,12);
    y=uiParagraph(it.name.toUpperCase(),x,128,width,MENU_INK.gold,18,24)+12;
    if(!b.met){uiParagraph('Encounter this creature to learn about it.',x,y,width);return null;}
    y=uiParagraph(d.about,x,y,width,MENU_INK.body,14,20)+12;
    uiText(`HP ${d.hp}  DAMAGE ${d.dmg}`,x,y,MENU_INK.body,14);y+=24;uiText(`SPEED ${d.speed}  XP ${d.xp}`,x,y,MENU_INK.body,14);y+=24;
    uiText(`DEFEATED: ${b.kills}`,x,y,MENU_INK.good,14);
    const elements=xs=>xs?.length?xs.map(e=>b.known[e]?ELEMENTS[e].name:'unknown').join(', '):'none';footer=`Weak to: ${elements(d.weak)}. Resists: ${elements(d.resist)}. Try different weapons to discover weaknesses.`;
  }else if(m.kind==='records'){
    uiText('YOUR ADVENTURES',x,y,MENU_INK.muted,12);y=uiParagraph(it.name.toUpperCase(),x,132,width,MENU_INK.gold,20,26)+20;
    y=uiParagraph(it.sub,x,y,width,MENU_INK.white,24,30)+24;uiParagraph(keeperRecords()[it.key][2],x,y,width);
  }else{
    const state=it.state;uiText(m.kind==='shrine'?'PERMANENT BLESSING':m.kind==='setout'?'DEPARTURE POINT':it.permanent?'PERMANENT UNLOCK':'ONE-RUN SUPPLY',x,y,MENU_INK.muted,12);
    y=uiParagraph(it.name.toUpperCase(),x,130,width,MENU_INK.gold,20,26)+14;
    y=uiParagraph(it.desc,x,y,width,MENU_INK.white,16,22)+16;
    if(m.kind==='shrine'){uiText(`LEVEL ${it.lv} / ${it.max}`,x,y,MENU_INK.body,14);y+=24;uiText(`CURRENT CAP: ${it.cap}`,x,y,MENU_INK.body,14);y+=28;}
    else if(m.kind==='shop'&&!it.permanent){uiText(`PACKED: ${it.owned||0} / 3`,x,y,MENU_INK.body,14);y+=28;}
    if(state.reason)uiParagraph(state.reason,x,y,width,MENU_INK.bad,16,22);
    uiButton(state.action||state.status,510,356,376,40,()=>menuConfirm(),state.allowed);
  }
  return footer;
}
function renderKeeperMenu(m,dt){
  menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,MENU_W,MENU_H);menuCtx.imageSmoothingEnabled=false;
  menuCtx.fillStyle='rgba(24,20,37,.65)';menuCtx.fillRect(0,0,MENU_W,MENU_H);
  uiPanel(32,20,896,398);uiText(m.t.title,54,42,MENU_INK.gold,20);
  uiSprite('acorn','idle',786,52,24);uiText(META.acorns,856,43,MENU_INK.gold,18,'right');uiButton('X',878,34,34,34,()=>closeMenu());
  const rows=keeperRows(m);let footer=null;
  if(rows.length){drawKeeperList(m,rows);uiPanel(490,88,414,316);footer=drawKeeperDetail(m,rows[m.sel]);}
  else{if(m.t.npc)uiSprite(m.t.npc,'idle',166,224,144);uiParagraph(m.t.line,284,134,590,MENU_INK.body,18,28);uiButton('ENTER: BACK TO THE GARDEN',284,344,590,46,()=>closeMenu());}
  uiPanel(32,426,896,96,false,true);if(m.t.npc)uiSprite(m.t.npc,'talk',82,474,64);
  uiText(m.t.who,128,438,MENU_INK.gold,16);
  if(m.msg){m.msg.t-=dt;if(m.msg.t<=0)m.msg=null;}
  const line=m.msg?m.msg.text:footer||m.t.line;
  uiParagraph(line,128,462,766,m.msg?(m.msg.bad?MENU_INK.bad:MENU_INK.good):MENU_INK.body,14,18);
  uiText(rows.length>MENU_PAGE_SIZE?'UP/DOWN: SELECT   LEFT/RIGHT: PAGE   ENTER: CONFIRM   ESC: LEAVE':'ARROWS: SELECT   ENTER: CONFIRM   ESC: LEAVE',480,526,MENU_INK.body,12,'center');
}
function hideKeeperMenu(){menuReady=false;menuHitRegions=[];}

function renderPixelLevelUp(){
  menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,MENU_W,MENU_H);menuCtx.imageSmoothingEnabled=false;
  menuCtx.fillStyle='rgba(24,20,37,.75)';menuCtx.fillRect(0,0,MENU_W,MENU_H);
  uiPanel(44,16,872,500);
  uiText(G.vaultRoll?'VAULT TREASURE!':'LEVEL UP!',480,34,MENU_INK.gold,28,'center');
  uiText(`CHOOSE A POWER   WEAPONS ${Object.keys(G.weapons).length}/${maxWeapons()}   ITEMS ${Object.keys(G.passives).length}/${MAX_PASSIVES}`,480,78,MENU_INK.body,14,'center');
  G.choices.forEach((c,i)=>{
    const base=choiceRect(i),r={x:base.x*2,y:base.y*2,w:base.w*2,h:base.h*2},sel=i===G.sel;
    const def=c.type==='evo'?EVOS[c.key]:c.type==='weapon'?WEAPONS[c.key]:PASSIVES[c.key];
    const rarity=c.type==='evo'?'legendary':c.type==='weapon'?(c.lv===0?'epic':c.lv===4?'legendary':'rare'):def.vault?'epic':'common';
    uiPanel(r.x,r.y,r.w,r.h,sel);uiSprite('ui_slot',rarity,r.x+50,r.y+52,64);
    if(c.type==='passive')uiSprite(def.stat?'ui_stat':def.icon,def.stat||iconFrame(def.icon),r.x+50,r.y+52,44);
    else uiSprite(WEAPONS[c.key].icon,iconFrame(WEAPONS[c.key].icon),r.x+50,r.y+52,44);
    const x=r.x+108,width=r.w-132,tag=c.type==='evo'?(c.key==='slash'?'MASTER!':'EVOLVE!'):c.type==='weapon'?(c.lv===0?'NEW!':c.lv===4?'MAX':'LV '+(c.lv+1)):(def.once?'HEAL':'LV '+(c.lv+1));
    uiText(def.name.toUpperCase(),x,r.y+12,sel?MENU_INK.gold:MENU_INK.white,18);
    uiText(tag,r.x+r.w-22,r.y+14,MENU_INK.good,14,'right');
    uiParagraph(c.type==='weapon'&&def.upgrades?def.upgrades[c.lv]:def.desc,x,r.y+40,width,MENU_INK.white,16,22);
    const hints=[];
    if(c.type!=='passive'){
      const w=WEAPONS[c.key],el=ELEMENTS[w.elem||'steel'];hints.push(el.name);
      const ev=EVOS[c.key];
      if(c.type==='weapon'&&ev)hints.push(`LV 5 + ${PASSIVES[ev.with].name.toUpperCase()}${G.passives[ev.with]?' (OWNED)':PASSIVES[ev.with].vault?' (VAULT)':''}: ${c.key==='slash'?'MASTER':'EVOLVE'}`);
      if(c.type==='weapon'&&c.lv===0&&Object.keys(G.weapons).some(k=>k!==c.key&&(WEAPONS[k].elem||'steel')===(w.elem||'steel')))hints.push('RESONANCE');
    }else{
      if(def.vault)hints.push('VAULT TREASURE');
      const partners=Object.keys(EVOS).filter(k=>EVOS[k].with===c.key&&G.weapons[k]&&G.weapons[k]<6);
      if(partners.length)hints.push('UPGRADES '+partners.map(k=>WEAPONS[k].name.toUpperCase()).join(', '));
    }
    if(hints.length)uiParagraph(hints.join(' / '),x,r.y+64,width,MENU_INK.body,14,18);
    if(sel)uiSprite('ui_cursor','bounce',r.x-10,r.y+52,20);
  });
  const rr=rerollRect();uiButton(G.rerolls>0?`R: REROLL (${G.rerolls})`:'NO REROLLS',rr.x*2,rr.y*2,rr.w*2,rr.h*2,()=>reroll(),G.rerolls>0);
  uiText('1 / 2 / 3: PICK   ARROWS + ENTER: CHOOSE   TAP A CARD',480,522,MENU_INK.body,12,'center');
}
