// A 960x540 pixel-art menu layer, composited over the game world at the same source density.
// Five tall rows per page; descriptions never share a row with borders or prices.
const MENU_W=960,MENU_H=540,MENU_PAGE_SIZE=5;
const menuCanvas=document.createElement('canvas');menuCanvas.width=MENU_W;menuCanvas.height=MENU_H;
const menuCtx=menuCanvas.getContext('2d');
let menuReady=false,menuHitRegions=[];
const MENU_INK={white:'#ffffff',body:'#e4ebf3',gold:'#fee761',muted:'#bbcbdc',good:'#a2e89a',bad:'#ffb4a3'};
const UI_TYPE={title:22,heading:18,body:14,status:12,action:14};
function uiSurface(x,y,w,h,selected=false,frame=false){
  menuCtx.fillStyle=selected?'#313951':frame?'#131626':'#20263b';menuCtx.fillRect(x,y,w,h);
  menuCtx.strokeStyle=selected?MENU_INK.gold:frame?'#8b6f47':'#5a6988';menuCtx.strokeRect(x+.5,y+.5,w-1,h-1);
}
function uiText(str,x,y,color=MENU_INK.white,size=16,align='left'){
  str=progressText(str);
  if(TRACE.text)TRACE.text.push({str:String(str),x,y,size,align,state:G?G.state:screen});
  menuCtx.font=`${size}px "Press Start 2P", monospace`;menuCtx.textAlign=align;menuCtx.textBaseline='top';
  menuCtx.fillStyle='#181425';menuCtx.fillText(String(str),Math.round(x)+1,Math.round(y)+2);
  menuCtx.fillStyle=color;menuCtx.fillText(String(str),Math.round(x),Math.round(y));
}
function uiLines(str,width,size=16){
  str=progressText(str||'');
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
  uiSurface(x,y,w,h,selected,wood);
}
function uiSprite(name,anim,x,y,box=40){
  const s=sheets[name];if(!s)return;
  const frame=typeof anim==='number'?anim:s.frame(anim||s.first.name,HUB.t*1000);
  const scale=Math.min(box/s.w,box/s.h),w=Math.round(s.w*scale),h=Math.round(s.h*scale);
  menuCtx.drawImage(s.img,frame*s.sourceW,0,s.sourceW,s.sourceH,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
function itemSprite(m,it,x,y,box=38){
  if(m.kind==='shrine')return uiSprite(STATS[it.key].sheet||'ui_stat',it.key,x,y,box);
  if(m.kind==='setout')return uiSprite(it.key==='ward'?'zen_torii':it.key==='camp'?'beacon':'waystone',it.key==='camp'?'lit':undefined,x,y,box);
  const name=it.weapon||it.iconName||SHOPS[m.t.shop]?.find(v=>v.key===it.key)?.icon;
  uiSprite(name,iconFrame(name),x,y,box);
}
function menuItemState(m,it){
  const quest=questDialogueState(m,it);if(quest)return quest;
  if(it?.action)return {allowed:true,status:'READ',action:'ENTER: OPEN CODEX'};
  if(m.kind==='shrine'){
    if(it.automatic)return {allowed:false,status:'GRANTED',reason:it.maxed?'All three rerolls refill each run.':'Unlock a new zone for +1 reroll.'};
    if(it.maxed)return {allowed:false,status:'MAX',reason:'This blessing is fully upgraded.'};
    if(it.capped)return {allowed:false,status:'LOCKED',reason:it.cap===0?`Chart ${it.req} region${it.req===1?'':'s'} to unlock.`:'Chart another region to raise this cap.'};
  }else if(m.kind==='setout')return it.open?{allowed:true,status:'OPEN',action:'ENTER: SET OUT'}:{allowed:false,status:'LOCKED',reason:it.key==='camp'?'Light the Ford Camp first.':it.key==='woodsTrail'?(META.gatewayLegacy?'Rescue Violet and ask her about the Woods.':"Complete Alder's Covenant Candle and claim its chest."):it.key==='lanternrest'?'Restore Lanternrest and return home, or bank a Woods clear.':'Clear Kingshill, then end the expedition.'};
  else if(it.permanent){
    if(it.owned)return {allowed:false,status:'LEARNED',reason:'Already in your power pool.'};
    if(it.gated)return {allowed:false,status:'LOCKED',reason:`Chart ${it.req} regions to learn this weapon.`};
  }else if(it.owned>=3)return {allowed:false,status:'PACKED',reason:'You can carry three at a time.'};
  if(META.acorns<it.cost)return {allowed:false,status:String(it.cost),action:'NOT ENOUGH ACORNS',reason:`You need ${it.cost-META.acorns} more acorns.`};
  return {allowed:true,status:String(it.cost),action:`ENTER: ${m.kind==='shrine'?'UPGRADE':it.permanent?'LEARN':'BUY'} (${it.cost})`};
}
function keeperCount(m){return m.kind==='hall'?hallHeroes(m).length:m.kind==='bestiary'?ENEMY_ORDER.length:m.kind==='records'?keeperRecords().length:menuItems(m).length;}
function keeperPage(m){return Math.floor(m.sel/MENU_PAGE_SIZE);}
function keeperRow(i){return {x:48,y:88+(i%MENU_PAGE_SIZE)*58,w:420,h:54};}
function keeperPageMove(d){const m=HUB.menu,n=keeperCount(m);if(n<=MENU_PAGE_SIZE)return;const pages=Math.ceil(n/MENU_PAGE_SIZE);m.sel=Math.min(n-1,((keeperPage(m)+d+pages)%pages)*MENU_PAGE_SIZE+m.sel%MENU_PAGE_SIZE);m.msg=null;SFX.select();}
function uiButton(label,x,y,w,h,fn,enabled=true){uiPanel(x,y,w,h,enabled);uiText(label,x+w/2,y+(h-14)/2,enabled?MENU_INK.gold:MENU_INK.muted,14,'center');menuHitRegions.push({x,y,w,h,fn});}
function keeperCanvasClick(p){const x=p.x*2,y=p.y*2;for(const hit of menuHitRegions)if(x>=hit.x&&x<hit.x+hit.w&&y>=hit.y&&y<hit.y+hit.h){hit.fn();return;}}
function keeperRecords(){
  const b=META.best,entries=[['Runs',META.runs,'Adventures started beyond the garden.'],['Deaths',META.deaths,'Runs that ended before you made it home.'],['Longest run',fmtTime(b.time),'Your longest adventure so far.'],['Most kills',b.kills,'The most enemies defeated in one run.'],['Total kills',META.kills,'Enemies defeated across all your runs.'],['Acorns earned',META.earned,'Acorns banked on home, death or title abandonment.'],['Acorns lost',META.lost,'Historical losses from the retired risk system.'],['Camps lit',Object.keys(META.camps).length,'Lit camps provide new starting points.']];
  for(const k of REGION_ORDER){const r=META.regions[k];entries.push([REGION_DEFS[k].name,r?`CLEARED ${r.clears}x`:'NOT CHARTED',r?`Best time: ${fmtTime(r.best)}. Clears bank on home, death or title abandonment.`:'Clear this region, then end the expedition to chart it. Reload does not bank a clear.']);}
  return entries;
}
function keeperRows(m){
  if(m.kind==='codex')return menuItems(m).map(it=>({...it,sub:'RECOVERED FORMULA',sprite:it.weapon,anim:iconFrame(it.weapon)}));
  if(m.kind==='hall')return hallHeroes(m).map(k=>({key:k,name:k&&heroOpen(k)?HEROES[k].name:'Unknown hero',sub:k&&heroOpen(k)?(META.hero===k?'CHOSEN':'AVAILABLE'):'LOCKED',sprite:k&&heroOpen(k)?HEROES[k].sheet:'portrait',anim:k&&heroOpen(k)?'idle':'locked'}));
  if(m.kind==='bestiary')return ENEMY_ORDER.map(k=>({key:k,name:beast(k).met?(ETYPES[k].title||k).replaceAll('_',' '):'Unknown creature',sub:beast(k).met?(ETYPES[k].boss?'BOSS':'CREATURE'):'NOT ENCOUNTERED',sprite:beast(k).met?k:'portrait',anim:beast(k).met?'walk':'locked'}));
  if(m.kind==='records')return keeperRecords().map((r,i)=>({key:i,name:r[0],sub:String(r[1]),sprite:'acorn',anim:'idle'}));
  return menuItems(m).map(it=>({...it,sub:it.action==='book'?'A LOST BOOK':it.action==='codex'?'RECOVERED KNOWLEDGE':m.kind==='errand'?'JOURNEY':m.kind==='shrine'?`LEVEL ${it.lv}/${it.max}`:m.kind==='setout'?'STARTING POINT':it.permanent?'PERMANENT':`ONE RUN - ${it.owned||0} PACKED`,state:menuItemState(m,it)}));
}
function drawKeeperList(m,rows){
  const start=keeperPage(m)*MENU_PAGE_SIZE;
  for(let i=start;i<Math.min(rows.length,start+MENU_PAGE_SIZE);i++){
    const it=rows[i],r=keeperRow(i),sel=i===m.sel;uiPanel(r.x,r.y,r.w,r.h,sel);
    if(it.sprite)uiSprite(it.sprite,it.anim,r.x+28,r.y+27,36);else itemSprite(m,it,r.x+28,r.y+27);
    uiParagraph(it.name,r.x+58,r.y+8,348,sel?MENU_INK.gold:MENU_INK.white,14,16);
    uiText(it.sub,r.x+58,r.y+33,MENU_INK.body,12);
    if(it.state){const state=it.state;uiText(state.status,r.x+r.w-14,r.y+32,it.automatic?MENU_INK.good:state.allowed?MENU_INK.gold:MENU_INK.bad,14,'right');if(/^\d+$/.test(state.status))uiSprite('acorn','idle',r.x+r.w-28-state.status.length*14,r.y+39,16);}
    if(sel)uiSprite('ui_cursor','bounce',r.x-8,r.y+26,20);
    menuHitRegions.push({...r,fn:()=>{if(m.sel===i&&!['records','bestiary','codex'].includes(m.kind))menuConfirm();else{m.sel=i;m.msg=null;SFX.select();}}});
  }
  const pages=Math.ceil(rows.length/MENU_PAGE_SIZE);
  if(pages>1){uiButton('<',48,382,44,28,()=>keeperPageMove(-1));uiText(`${keeperPage(m)+1} / ${pages}`,258,390,MENU_INK.body,14,'center');uiButton('>',424,382,44,28,()=>keeperPageMove(1));}
}
function drawKeeperDetail(m,it){
  const x=510,width=376;let y=104,footer=null;
  if(m.kind==='codex'){
    const ev=EVOS[it.key],w=WEAPONS[it.key];
    uiText('RECOVERED FORMULA',x,y,MENU_INK.muted,12);
    y=uiParagraph(ev.name.toUpperCase(),x,132,width,MENU_INK.gold,18,24)+20;
    y=uiParagraph(w.name+' / LEVEL 5',x,y,width,MENU_INK.white,14,20)+10;
    y=uiParagraph('+ '+PASSIVES[ev.with].name+' / ANY LEVEL',x,y,width,MENU_INK.good,14,20)+16;
    uiParagraph(ev.desc,x,y,width,MENU_INK.body,14,20);
    return 'With both in your pack, seek a level or chest. More pages lie beyond the Woods.';
  }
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
    footer=`Mastery ${rank}/4. Next: ${next}. Clear regions with this hero; stars bank on home, death or title abandonment.`;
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
    const state=it.state;uiText(it.action==='book'?'QUEST / '+state.status:it.action?'DISCOVERY':m.kind==='shrine'?'PERMANENT BLESSING':m.kind==='setout'?'DEPARTURE POINT':it.permanent?'PERMANENT UNLOCK':'ONE-RUN SUPPLY',x,y,MENU_INK.muted,12);
    y=uiParagraph(it.name.toUpperCase(),x,130,width,MENU_INK.gold,20,26)+14;
    y=uiParagraph(it.desc,x,y,width,MENU_INK.white,16,22)+16;
    if(m.kind==='shrine'){uiText(it.automatic?`PER RUN: ${it.lv} / ${it.max}`:`LEVEL ${it.lv} / ${it.max}`,x,y,MENU_INK.body,14);y+=24;if(!it.automatic){uiText(`CURRENT CAP: ${it.cap}`,x,y,MENU_INK.body,14);y+=28;}}
    else if(m.kind==='shop'&&!it.permanent){uiText(`PACKED: ${it.owned||0} / 3`,x,y,MENU_INK.body,14);y+=28;}
    if(state.reason)uiParagraph(state.reason,x,y,width,it.automatic?MENU_INK.good:MENU_INK.bad,16,22);
    uiButton(state.action||state.status,510,356,376,40,()=>menuConfirm(),state.allowed);
    if(it.action==='book')footer=state.hint;
  }
  return footer;
}
function drawQuestDialogue(m,it){
  const state=menuItemState(m,it),head={NEW:'QUEST AVAILABLE',ACTIVE:'QUEST ACTIVE',READY:'READY TO FINISH',DONE:'COMPLETE',SERVICE:'BLESSING',WAYSTONE:'WAYSTONE',OBJECTIVE:'QUEST OBJECTIVE'}[state.status];
  uiPanel(56,88,848,252);
  uiText((state.marker?state.marker+'  ':'')+head,80,106,state.status==='READY'?MENU_INK.good:MENU_INK.gold,16);
  uiText(m.t.role==='woodsSide'?'OPTIONAL':'',878,108,MENU_INK.muted,12,'right');
  const y=uiParagraph(it.name.toUpperCase(),80,140,800,MENU_INK.white,20,26)+18;
  uiParagraph(it.desc,80,y,800,MENU_INK.body,16,22);
  // Actions below already explain accept/close; avoid repeating those instructions here.
  uiButton(state.action,56,352,408,44,()=>menuConfirm());
  uiChoice(state.mode==='accept'?'ESC: LATER':'ESC: CLOSE',496,352,408,44,false,()=>closeMenu());
  return null;
}
function renderKeeperMenu(m,dt){
  menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,MENU_W,MENU_H);menuCtx.imageSmoothingEnabled=false;
  menuCtx.fillStyle='rgba(24,20,37,.65)';menuCtx.fillRect(0,0,MENU_W,MENU_H);
  uiPanel(32,20,896,398);uiText(m.kind==='errand'?m.t.who:m.t.title,54,42,MENU_INK.gold,20);
  if(m.kind==='codex')uiText(`${menuItems(m).length} FORMULAS`,856,43,MENU_INK.good,12,'right');
  else if(m.kind!=='errand'&&m.kind!=='note'){uiSprite('acorn','idle',786,52,24);uiText(META.acorns,856,43,MENU_INK.gold,18,'right');}
  uiButton('X',878,34,34,34,()=>closeMenu());
  const rows=keeperRows(m);let footer=null;
  if(m.kind==='errand')footer=drawQuestDialogue(m,rows[m.sel]);
  else if(rows.length){drawKeeperList(m,rows);uiPanel(490,88,414,316);footer=drawKeeperDetail(m,rows[m.sel]);}
  else{if(m.t.npc)uiSprite(m.t.npc,'idle',166,224,144);uiParagraph(m.t.line,284,134,590,MENU_INK.body,18,28);uiButton('ENTER: CLOSE',284,344,590,46,()=>closeMenu());}
  uiPanel(32,426,896,96,false,true);if(m.t.npc)uiSprite(m.t.npc,'talk',82,474,64);
  uiText(m.t.who,128,438,MENU_INK.gold,16);
  if(m.msg){m.msg.t-=dt;if(m.msg.t<=0)m.msg=null;}
  const line=m.msg?m.msg.text:footer||(m.kind==='note'?'':m.t.line);   // a note or sign is read once, in the panel above
  uiParagraph(line,128,462,766,m.msg?(m.msg.bad?MENU_INK.bad:MENU_INK.good):MENU_INK.body,14,18);
  uiText(m.kind==='note'?'ENTER OR ESC: STOP READING':m.kind==='errand'?'! NEW QUEST   ? READY TO FINISH   ESC: LEAVE':rows.length>MENU_PAGE_SIZE?'UP/DOWN: SELECT   LEFT/RIGHT: PAGE   ENTER: CONFIRM   ESC: LEAVE':'ARROWS: SELECT   ENTER: CONFIRM   ESC: LEAVE',480,526,MENU_INK.body,12,'center');
}
function hideKeeperMenu(){menuReady=false;menuHitRegions=[];}

function renderPixelLevelUp(){
  menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,MENU_W,MENU_H);menuCtx.imageSmoothingEnabled=false;
  menuCtx.fillStyle='rgba(24,20,37,.75)';menuCtx.fillRect(0,0,MENU_W,MENU_H);
  uiPanel(44,16,872,500);
  uiText(G.vaultRoll?'Vault treasure':'Level up',480,30,MENU_INK.gold,UI_TYPE.title,'center');
  uiText(`CHOOSE A POWER   WEAPONS ${Object.keys(G.weapons).length}/${maxWeapons()}   ITEMS ${Object.keys(G.passives).length}/${MAX_PASSIVES}`,480,78,MENU_INK.body,14,'center');
  uiText('Selected powers last this expedition',480,94,MENU_INK.muted,12,'center');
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
    const description=c.type==='weapon'&&def.upgrades?def.upgrades[c.lv]:def.desc;
    uiParagraph(description,x,r.y+38,width,MENU_INK.white,UI_TYPE.body,18);
    const hints=[];
    if(c.type!=='passive'){
      const w=WEAPONS[c.key],el=ELEMENTS[w.elem||'steel'];hints.push(el.name);
      if(c.type==='weapon'&&c.lv===0&&Object.keys(G.weapons).some(k=>k!==c.key&&(WEAPONS[k].elem||'steel')===(w.elem||'steel')))hints.push('RESONANCE');
    }else{
      if(def.vault)hints.push('VAULT TREASURE');
    }
    if(hints.length)uiParagraph(hints.join(' / '),x,r.y+84,width,MENU_INK.muted,12,16);
    if(sel)uiSprite('ui_cursor','bounce',r.x-10,r.y+52,20);
  });
  const rr=rerollRect();uiButton(G.rerolls>0?`R: REROLL (${G.rerolls}/${G.rerollCapacity})`:'NO REROLLS THIS RUN',rr.x*2,rr.y*2,rr.w*2,rr.h*2,()=>reroll(),G.rerolls>0);
  uiText('1 / 2 / 3: PICK   ARROWS + ENTER: CHOOSE   TAP A CARD',480,522,MENU_INK.body,12,'center');
}

// The file select after the title: three files, each its own garden. Enter plays the highlighted one (an empty file
// starts fresh), X asks a second time before deleting one. Drawn on the 2x menu layer over the scrolling title world.
function uiChoice(label,x,y,w,h,focused,fn){uiPanel(x,y,w,h,focused);uiText(label,x+w/2,y+(h-14)/2,focused?MENU_INK.gold:MENU_INK.white,14,'center');menuHitRegions.push({x,y,w,h,fn});}
function renderFileSelect(dt){
  HUB.t+=dt;menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,MENU_W,MENU_H);menuCtx.imageSmoothingEnabled=false;
  if(FILES.confirm>=0)return renderDeleteQuestion();
  uiText('CHOOSE A FILE',480,36,MENU_INK.gold,24,'center');
  uiText('EACH FILE IS ITS OWN GARDEN: HERO, BLESSINGS, ACORNS AND RECORDS',480,74,MENU_INK.muted,12,'center');
  for(let i=0;i<SAVE_FILES;i++){
    const r={x:120,y:110+i*120,w:720,h:104},sel=i===FILES.sel,s=fileSummary(i+1);
    uiPanel(r.x,r.y,r.w,r.h,sel);
    if(s)uiSprite(s.sheet,'idle',r.x+52,r.y+52,48);else uiSprite('portrait','locked',r.x+52,r.y+52,32);
    uiText(`FILE ${i+1}`,r.x+104,r.y+16,sel?MENU_INK.gold:MENU_INK.white,20);
    if(s){
      uiText(`${s.hero.toUpperCase()}   ${s.runs} RUN${s.runs===1?'':'S'}   ${s.charted} LAND${s.charted===1?'':'S'} CHARTED`,r.x+104,r.y+50,MENU_INK.body,14);
      uiText(`LONGEST RUN ${fmtTime(s.best)}   ${s.kills} KILLS`,r.x+104,r.y+76,MENU_INK.muted,12);
      const n=String(s.acorns);uiText(n,r.x+r.w-26,r.y+18,MENU_INK.gold,16,'right');uiSprite('acorn','idle',r.x+r.w-40-n.length*16,r.y+26,20);
      uiButton('X: DELETE',r.x+r.w-170,r.y+62,146,32,()=>askDelete(i));
    }else{
      const known=store.known(fileKey(i+1));
      uiText(known?'EMPTY':'UNAVAILABLE',r.x+104,r.y+50,MENU_INK.body,14);
      uiText(known?'A NEW GARDEN. PIP WAITS AT THE GATE.':'PLAY A TEMPORARY GARDEN. EXISTING SAVE PROTECTED.',r.x+104,r.y+76,MENU_INK.muted,12);
    }
    if(sel)uiSprite('ui_cursor','bounce',r.x-10,r.y+52,20);
    menuHitRegions.push({...r,fn:()=>{if(FILES.sel===i)pickFile(i+1);else{FILES.sel=i;SFX.select();}}});
  }
  if(FILES.error)uiText(FILES.error,480,478,MENU_INK.bad,12,'center');
  uiText(fileUsed(FILES.sel+1)?'UP/DOWN: SELECT   ENTER: PLAY   X: DELETE   ESC: BACK':'UP/DOWN: SELECT   ENTER: PLAY   ESC: BACK',480,506,MENU_INK.body,12,'center');
}
function renderDeleteQuestion(){   // the second question takes the list's place; only its two answers are clickable
  const s=fileSummary(FILES.confirm+1);
  menuCtx.fillStyle='rgba(24,20,37,.5)';menuCtx.fillRect(0,0,MENU_W,MENU_H);
  uiPanel(190,140,580,250,false,true);
  uiText(`DELETE FILE ${FILES.confirm+1}?`,480,166,MENU_INK.gold,22,'center');
  if(s)uiText(`${s.hero.toUpperCase()}   ${s.acorns} ACORNS   ${s.runs} RUN${s.runs===1?'':'S'}   ${s.charted} LAND${s.charted===1?'':'S'} CHARTED`,480,210,MENU_INK.body,12,'center');
  uiText('EVERYTHING IN THIS FILE IS LOST FOR GOOD.',480,244,MENU_INK.bad,14,'center');
  uiChoice('NO, KEEP IT',226,290,240,44,!FILES.yes,()=>answerDelete(false));
  uiChoice('YES, DELETE',494,290,240,44,FILES.yes,()=>answerDelete(true));
  uiText('LEFT/RIGHT: CHOOSE   ENTER: CONFIRM   ESC: KEEP',480,352,MENU_INK.body,12,'center');
}
