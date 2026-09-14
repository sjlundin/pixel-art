// M opens the connected world; the local terrain atlas is available with R.
const worldAtlas={mode:'world',selected:'meadow'};
function openWorldMap(){worldAtlas.mode='world';worldAtlas.selected=G.regionKey;G.state='map';touch=null;}
const ATLAS_VIEW = { x:24, y:94, w:664, h:378 };
const atlas = { map:null, terrain:null, zoom:1, x:0, y:0, labels:true, selected:null, hits:[], buttons:[] };
const ATLAS_COL = { ink:'#181425', gold:'#fee761', cyan:'#2ce8f5', pale:'#c0cbdc', green:'#63c74d', red:'#e43b44' };
const WORLD_PLACES={
  meadow:{x:296,y:112,w:356,h:160,point:[.5,.48]},
  woods:{x:44,y:290,w:310,h:142,point:[.9,.49]},
  marsh:{x:454,y:330,w:198,h:102},
  hollow:{x:44,y:449,w:238,h:26},
};
const worldTerrain={};
function worldTerrainImage(key){
  if(worldTerrain[key])return worldTerrain[key];
  const src=window.__REGIONS[key];if(!src)return null;
  const c=document.createElement('canvas');c.width=src.w;c.height=src.h;const g=c.getContext('2d');
  for(let y=0;y<src.h;y++)for(let x=0;x<src.w;x++){
    g.fillStyle=key==='woods'?({F:'#204843',G:'#486653',p:'#8e805c',w:'#203f53','=':'#9d7655',M:'#5e7775',q:'#8ba395'}[src.terrain[y][x]]||'#35534a'):MINI_COL[src.terrain[y][x]]||'#63c74d';
    g.fillRect(x,y,1,1);
  }
  return worldTerrain[key]=c;
}
function renderWorldMap(){
  atlas.buttons=[];atlas.hits=[];menuReady=true;menuHitRegions=[];
  const g=menuCtx;g.clearRect(0,0,960,540);g.imageSmoothingEnabled=false;
  g.fillStyle=ATLAS_COL.ink;g.fillRect(0,0,960,540);g.fillStyle='#252b40';g.fillRect(12,12,936,516);
  g.strokeStyle='#8b6f47';g.strokeRect(12.5,12.5,935,515);
  uiText('THE REALM',26,25,'#feae34',10);uiText('WORLD MAP',26,45,ATLAS_COL.gold,20);
  uiText('PAUSED / EVERY TRAIL LEADS SOMEWHERE',26,73,ATLAS_COL.pale,10);
  atlasButton('LOCAL MAP [R]',520,42,168,()=>{worldAtlas.mode='local';});
  atlasButton('CLOSE [M]',802,27,132,()=>{G.state='play';});
  g.fillStyle='#151f2c';g.fillRect(24,94,664,384);
  const route=(points,locked=false)=>{
    g.strokeStyle=locked?'#5a6988':'#fee761';g.lineWidth=3;g.setLineDash(locked?[4,6]:[]);
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.setLineDash([]);g.lineWidth=1;
  };
  route([[315,248],[315,278],[340,278],[340,363]]);
  route([[642,240],[668,240],[668,372],[650,372]],true);
  route([[188,424],[188,456]],true);
  for(const [key,b] of Object.entries(WORLD_PLACES)){
    const def=REGION_DEFS[key],known=META.waypoints[key]===true,selected=worldAtlas.selected===key;
    const terrain=worldTerrainImage(key);
    g.fillStyle='#202b3c';g.fillRect(b.x,b.y,b.w,b.h);
    if(terrain){g.globalAlpha=known?1:.32;g.drawImage(terrain,b.x,b.y,b.w,b.h);g.globalAlpha=1;}
    g.strokeStyle=selected?'#ffffff':known?'#8b9bb4':'#3a4466';g.lineWidth=selected?2:1;g.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);g.lineWidth=1;
    g.fillStyle='rgba(24,20,37,.9)';g.fillRect(b.x+2,b.y+2,b.w-4,22);
    uiText(def.name,b.x+b.w/2,b.y+8,selected?ATLAS_COL.gold:ATLAS_COL.pale,key==='hollow'?10:11,'center');
    if(b.point){
      const x=b.x+b.w*b.point[0],y=b.y+b.h*b.point[1];
      atlasIcon(known?'stone':'lock',x,y,known?ATLAS_COL.cyan:'#8b9bb4',8);
      if(key===G.regionKey){
        const px=clamp(b.x+G.player.x/G.map.pw*b.w,b.x+12,b.x+b.w-12),py=clamp(b.y+G.player.y/G.map.ph*b.h,b.y+34,b.y+b.h-38);
        uiSprite('portrait',G.hero.portrait,px,py,18);uiText('YOU',px,py+16,'#ffffff',8,'center');
      }
      uiText(known?'WAYPOINT UNLOCKED':'EXPLORE TO UNLOCK',b.x+b.w/2,b.y+b.h-16,known?ATLAS_COL.cyan:ATLAS_COL.pale,9,'center');
    }else if(key!=='hollow')uiText('UNEXPLORED / COMING LATER',b.x+b.w/2,b.y+54,'#8b9bb4',7,'center');
    atlas.buttons.push({...b,fn:()=>{worldAtlas.selected=key;}});
  }
  uiText('N',42,111,ATLAS_COL.gold,11);uiText('^',42,129,ATLAS_COL.pale,11);
  // Town is part of the Meadows, where every fast-travel journey begins.
  uiText('MAPLE GARDEN / TOWN',474,153,ATLAS_COL.gold,9,'center');
  const key=worldAtlas.selected,def=REGION_DEFS[key],known=META.waypoints[key]===true,town=inWard(G.player.x,G.player.y);
  uiText(town?'IN TOWN / TRAVEL READY':'EXPLORING THE REALM',708,100,town?ATLAS_COL.green:ATLAS_COL.gold,10);
  uiParagraph(town?'Choose an unlocked waypoint, then fast travel.':'Fast travel begins inside Maple Garden. Walk the trails to return to town.',708,125,222,ATLAS_COL.pale,11,17);
  g.fillStyle='#5a6988';g.fillRect(708,220,224,1);
  uiText('DESTINATION',708,236,ATLAS_COL.gold,10);
  const y=uiParagraph(def.name,708,258,222,'#ffffff',14,20)+12;
  uiText(def.future?'COMING LATER':known?'WAYPOINT UNLOCKED':'WAYPOINT UNDISCOVERED',708,y,known?ATLAS_COL.cyan:'#8b9bb4',9);
  uiParagraph(def.future?'This trail is not open yet.':known?'This waypoint is saved permanently, even if an expedition is lost.':'Walk into this zone to unlock its waypoint. No guardian clear is required.',708,y+25,222,ATLAS_COL.pale,10,16);
  if(canFastTravel(key))atlasButton('FAST TRAVEL [ENTER]',708,400,224,()=>fastTravel(worldAtlas.selected));
  else uiParagraph(def.future?'DESTINATION UNAVAILABLE':!known?'VISIT ON FOOT FIRST':'RETURN TO TOWN TO TRAVEL',708,400,222,'#8b9bb4',10,16);
  if(town&&G.begun)atlasButton('BANK & REST',708,446,224,()=>{if(inWard(G.player.x,G.player.y)&&G.begun)goHome();});
  uiText('CYAN: UNLOCKED WAYPOINT',26,494,ATLAS_COL.cyan,9);
  uiText('GOLD: CONNECTED TRAIL',26,510,ATLAS_COL.gold,9);
  uiText('CLICK / ARROWS: SELECT   ENTER: FAST TRAVEL',320,494,ATLAS_COL.pale,10);
  uiText('R: LOCAL TERRAIN AND QUESTS   M / ESC: CLOSE',320,512,'#8b9bb4',9);
}

function atlasPrepare() {
  const M=G.map;
  if(atlas.map===M)return;
  atlas.map=M;atlas.zoom=1;atlas.x=M.pw/2;atlas.y=M.ph/2;atlas.selected=null;
  // Cache actual terrain and anchored, depth-sorted scenery once per region.
  const c=document.createElement('canvas');c.width=M.pw;c.height=M.ph;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  for(let y=0;y<M.th;y++)for(let x=0;x<M.tw;x++){
    const i=y*M.tw+x,s=sheets[TSHEETS[M.gs[i]]];
    g.drawImage(s.img,M.gf[i]*TS,0,TS,TS,x*TS,y*TS,TS,TS);
    if(M.deco[i]>=0)g.drawImage(sheets[TSHEETS[0]].img,M.deco[i]*TS,0,TS,TS,x*TS,y*TS,TS,TS);
  }
  const dynamic=new Set(['beacon','campfire','gate','runegate','chest','vault','waystone']);
  for(const p of M.props){
    if(p.d.hidden||dynamic.has(p.name))continue;
    const s=sheets[p.d.s];if(!s)continue;
    const y=p.d.anchor==='base'?(p.ty+1)*TS-s.h+(p.visualY||0):p.y-s.h/2;
    g.drawImage(s.img,s.frame(p.d.a,0)*s.w,0,s.w,s.h,Math.round(p.x-s.w/2),Math.round(y),s.w,s.h);
  }
  atlas.terrain=c;
}
function atlasTransform() {
  const M=G.map,v=ATLAS_VIEW,s=Math.min(v.w/M.pw,v.h/M.ph)*atlas.zoom;
  const hw=v.w/(2*s),hh=v.h/(2*s);
  atlas.x=hw>=M.pw/2?M.pw/2:clamp(atlas.x,hw,M.pw-hw);
  atlas.y=hh>=M.ph/2?M.ph/2:clamp(atlas.y,hh,M.ph-hh);
  return {s,x:v.x+v.w/2-atlas.x*s,y:v.y+v.h/2-atlas.y*s};
}
function atlasZoom(d) {
  atlasPrepare();
  const next=clamp(atlas.zoom*2**d,1,4);
  if(atlas.zoom===1&&next>1){atlas.x=G.player.x;atlas.y=G.player.y;}
  atlas.zoom=next;atlasTransform();
}
function atlasPress(k) {
  const wk=k.toLowerCase();
  if(wk==='r'){worldAtlas.mode=worldAtlas.mode==='world'?'local':'world';return true;}
  if(wk==='b'&&worldAtlas.mode==='local'){worldAtlas.mode='world';return true;}
  if(worldAtlas.mode==='world'){
    const order=Object.keys(REGION_DEFS),i=order.indexOf(worldAtlas.selected);
    if(['arrowleft','arrowup','a','w','arrowright','arrowdown','d','s'].includes(wk)){
      const d=['arrowleft','arrowup','a','w'].includes(wk)?-1:1;worldAtlas.selected=order[(i+d+order.length)%order.length];return true;
    }
    if(wk==='enter'||wk===' '){fastTravel(worldAtlas.selected);return true;}
    return false;
  }
  atlasPrepare();const key=k.toLowerCase();
  if(['+','=','-','_'].includes(key)){atlasZoom(key==='-'||key==='_'?-1:1);return true;}
  if(key==='0'){atlas.zoom=1;return true;}
  if(key==='c'){atlas.x=G.player.x;atlas.y=G.player.y;return true;}
  if(key==='l'){atlas.labels=!atlas.labels;return true;}
  const d={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],arrowup:[0,-1],w:[0,-1],arrowdown:[0,1],s:[0,1]}[key];
  if(d){const t=atlasTransform();atlas.x+=d[0]*64/t.s;atlas.y+=d[1]*64/t.s;atlasTransform();return true;}
  return false;
}
function atlasMarkers() {
  const M=G.map,R=curReg(),a=[];
  const add=(id,x,y,label,kind,color,detail)=>a.push({id,x,y,label,kind,color,detail});
  const prop=(p,id,label,kind,color,detail)=>{if(p)add(id,p.x,p.y,label,kind,color,detail);};
  const o=M.objects;
  const wp=waypointPosition(G.regionKey);
  add('waypoint',wp.x,wp.y,'Zone waypoint','stone',ATLAS_COL.cyan,'Unlocked on first entry and saved permanently. Open the world map from Maple Garden to fast travel here.');
  if(M.key==='woods' && !META.story.bookHandedIn && !META.story.bookRecovered && !G.carriedBook && META.story.bookLead){
    const v=M.props.find(p=>p.name==='vault');
    prop(v,'lostBook','The lost book','chest',ATLAS_COL.cyan,M.runegate?.open?'The Archive is open. Recover the book from its chest and return safely to Elwin.':'Light the three Woods beacons to open the Root Archive. The lost book waits inside.');
  }
  for(const [i,k] of M.keepers.entries())if(k.role==='woodsSide'&&keeperVisible(k)) {
    const e=M.errands[k.errand];
    add('woodlandErrand'+i,k.x,k.y,k.node<0?k.who:k.who,'camp',e.done?ATLAS_COL.cyan:ATLAS_COL.gold,k.node>=0?'Optional errand. Visit this marked place and press Enter.':e.done?'Errand finished. Return home to preserve it.':`Optional: ${e.found.length}/3 ${k.errand==='tools'?'tools recovered':'lanterns lit'}. Visit to learn more.`);
  }
  if(o.ranger_lodge)add('rangerLodge',o.ranger_lodge.x*TS+8,o.ranger_lodge.y*TS+8,'Old Ranger Lodge','camp',ATLAS_COL.gold,M.lodgeState==='secured'?'Fern and her trail journal are safe in town.':M.lodgeState==='rescued'?'Journal recovered. Return east to Lanternrest and choose home to recruit Fern.':M.lodgeState==='fighting'?`Defend the clearing: ${M.lodgeKills}/5 attackers defeated.`:'Across the bridge west of Lanternrest. Restore the camp, then speak to Fern at the lodge.');
  if(o.great_gate)add('castle',o.great_gate.x*TS+8,o.great_gate.y*TS+8,'Castle Lumen','lock',ATLAS_COL.gold,'The Great Gate is sealed. The castle overlooks the garden.');
  for(const [i,b] of M.beacons.entries())prop(b,'beacon'+i,'Beacon '+(i+1),'beacon',b.lit?ATLAS_COL.gold:ATLAS_COL.pale,b.lit?'Lit. Its flame counts toward opening the vault.':'Unlit. Walk close to kindle this beacon. Light every beacon to open the vault.');
  prop(M.stone,'stone',M.key==='woods'?'The Hollow Oak':'Kingshill','stone',R.state==='cleared'?ATLAS_COL.cyan:ATLAS_COL.red,R.state==='cleared'?'Cleared. Return to the waystone to go home.':R.state==='awake'?'The guardian is awake. Defeat it to open the way home.':M.key==='woods'&&M.campState!=='restored'?'Restore Lanternrest before challenging the Hollow Oak.':M.key==='meadow'&&!meadowBossReady()?'Talk to Morrel in town, then help Violet here to awaken the King.':'Approach the waystone to awaken this region’s guardian.');
  prop(M.camp,'camp',M.key==='woods'?'Lanternrest':'Ford Camp','camp',M.key==='woods'||META.camps.ford?'#feae34':ATLAS_COL.pale,M.key==='woods'?(M.campState==='restored'?(META.camps.lanternrest?'Secured starting point. Return here to bank rewards.':'Restored this run. Return home here to secure a new starting point.'):'Clear six briarlings, then restore this waystone to open a way home.'):META.camps.ford?'Camp lit. Available as a starting point on future runs.':'An unlit camp by the river. Visit it to unlock a new starting point.');
  for(const p of M.props)if(p.name==='chest'||p.name==='vault')prop(p,'treasure'+p.tx+','+p.ty,p.name==='vault'?'The Vault':M.key==='woods'?'Spore Garden chest':'Orchard chest','chest',p.taken?'#8b9bb4':ATLAS_COL.gold,p.taken?'Already collected this run.':p.name==='vault'?(M.runegate?.open?'The vault is open. Treasure awaits.':'Sealed. Light all '+M.beacons.length+' beacons to open the entrance.'):'An unopened treasure chest.');
  for(const p of M.gates)prop(p,'gate'+p.tx,p.label||'Region gate',p.open?'passage':'gate',p.open?ATLAS_COL.green:ATLAS_COL.red,(p.open?'Open. ':'Closed. ')+(REGION_DEFS[p.to]?.name||'Another region')+' lies beyond.'+(REGION_DEFS[p.to]?.future?' This region is not built yet.':''));
  if(o.spring)add('spring',o.spring.x*TS+8,o.spring.y*TS+8,'Fairy Spring','spring',ATLAS_COL.cyan,'Light the farm beacon to awaken the spring. Restores all hearts once per run. This blessing is optional.');
  const names={hall:'Heroes',shrine:'Blessings',unlocks:'Spells',records:'Tea House',bestiary:'Notice Board',setout:'South Gate'};
  for(const [i,k] of M.keepers.entries())if(keeperVisible(k)&&k.role!=='spring'&&k.role!=='lanternrest'&&k.role!=='rangerLodge'&&k.role!=='woodsSide')add('keeper'+i,k.x,k.y,k.role==='gateLead'?'Tam / First quest':k.role==='morrel'?'Morrel':k.role==='morrelTown'?'Morrel / Fountain':k.hero||k.role==='violetRescue'?k.who:names[k.menu]||(k.shop==='smithy'?'Forge':k.shop==='apothecary'?'Herbs':'Market'),'keeper','#feae34',k.role==='gateLead'?'Morrel is missing. Talk to Tam, then find Windmill Farm west of town.':k.role==='morrel'?'Light all three beacons and return to Morrel. He will join you in town.':k.role==='violetRescue'?'Talk to Violet here and help her defeat the King.':k.role==='morrelTown'?'Violet protected Morrel during his escape. Talk to him by the fountain for her location.':k.hero?'Talk to '+k.who+' to play as this hero.':k.shop==='apothecary'&&!META.story.morrel?'Morrel is away at Windmill Farm. Help him to reopen this shop.':k.who+' / '+k.title+'. Visit this keeper in the Maple Garden.');
  for(const [i,e] of G.enemies.filter(e=>e.boss||e.lodgeCaptain&&!e.dead).entries())add('boss'+i,e.x,e.y,e.lodgeCaptain?'Briar Captain':ETYPES[e.type].title||'Boss','boss',ATLAS_COL.red,e.lodgeCaptain?'Lodge encounter leader. Defeat all five attackers, then return to Fern.':'An active region guardian.');
  return a;
}
function atlasIcon(kind,x,y,color,size=7) {
  const g=menuCtx;x=Math.round(x);y=Math.round(y);
  g.fillStyle=ATLAS_COL.ink;g.fillRect(x-size-2,y-size-2,size*2+5,size*2+5);
  g.strokeStyle=color;g.lineWidth=1;g.strokeRect(x-size-1.5,y-size-1.5,size*2+4,size*2+4);
  g.fillStyle=color;
  if(kind==='beacon'||kind==='camp'){
    g.fillRect(x-2,y-5,4,7);g.fillRect(x-4,y-2,8,4);g.fillRect(x-5,y+5,10,2);
  }else if(kind==='chest'){
    g.fillRect(x-5,y-3,10,8);g.fillStyle=ATLAS_COL.ink;g.fillRect(x-5,y,10,1);g.fillStyle=color;g.fillRect(x-1,y-1,2,4);
  }else if(kind==='passage'){
    g.fillRect(x-5,y-5,2,11);g.fillRect(x+3,y-5,2,11);g.fillRect(x-5,y-5,10,2);
  }else if(kind==='gate'||kind==='lock'){
    g.fillRect(x-5,y-1,10,7);g.strokeStyle=color;g.strokeRect(x-3.5,y-6.5,7,7);g.fillStyle=ATLAS_COL.ink;g.fillRect(x,y+1,1,3);
  }else if(kind==='keeper'){
    g.fillRect(x-5,y-4,10,3);g.fillRect(x-4,y,8,5);g.fillStyle=ATLAS_COL.ink;g.fillRect(x-1,y+1,2,4);
  }else if(kind==='boss'){
    g.fillRect(x-5,y-5,10,8);g.fillRect(x-3,y+3,6,3);g.fillStyle=ATLAS_COL.ink;g.fillRect(x-3,y-2,2,2);g.fillRect(x+2,y-2,2,2);
  }else{
    g.beginPath();g.moveTo(x,y-6);g.lineTo(x+5,y);g.lineTo(x,y+6);g.lineTo(x-5,y);g.closePath();g.fill();
  }
}
function atlasButton(label,x,y,w,fn) {
  menuCtx.fillStyle='#3a4466';menuCtx.fillRect(x,y,w,26);
  menuCtx.strokeStyle='#5a6988';menuCtx.strokeRect(x+.5,y+.5,w-1,25);
  uiText(label,x+w/2,y+8,ATLAS_COL.pale,10,'center');
  atlas.buttons.push({x,y,w,h:26,fn});
}
function atlasClick(p) {
  const x=p.x*2,y=p.y*2;
  for(const b of atlas.buttons)if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){b.fn();return;}
  if(worldAtlas.mode==='world')return;
  let near=null,d=18;
  for(const h of atlas.hits){const n=Math.hypot(x-h.x,y-h.y);if(n<d){near=h;d=n;}}
  if(near){atlas.selected=near.id;return;}
  const v=ATLAS_VIEW;
  if(x>=v.x&&x<v.x+v.w&&y>=v.y&&y<v.y+v.h){
    const t=atlasTransform();atlas.x=(x-t.x)/t.s;atlas.y=(y-t.y)/t.s;atlas.zoom=Math.min(4,atlas.zoom*2);atlasTransform();
  }
}
canvas.addEventListener('wheel',e=>{
  if(screen==='run'&&!HUB.menu&&G?.state==='map'&&worldAtlas.mode==='local'){e.preventDefault();atlasZoom(e.deltaY<0?1:-1);}
},{passive:false});
addEventListener('keydown',e=>{
  if(e.repeat&&screen==='run'&&!HUB.menu&&G?.state==='map'&&['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(e.key.toLowerCase()))atlasPress(e.key);
});

function renderPixelMap() {
  if(worldAtlas.mode==='world')return renderWorldMap();
  renderLocalMap();
}
function renderLocalMap() {
  atlasPrepare();atlas.buttons=[];atlas.hits=[];
  menuReady=true;menuHitRegions=[];menuCtx.clearRect(0,0,MENU_W,MENU_H);menuCtx.imageSmoothingEnabled=false;
  const g=menuCtx,M=G.map,R=curReg(),v=ATLAS_VIEW,t=atlasTransform();
  g.fillStyle=ATLAS_COL.ink;g.fillRect(0,0,960,540);
  g.fillStyle='#252b40';g.fillRect(12,12,936,516);
  g.strokeStyle='#8b6f47';g.strokeRect(12.5,12.5,935,515);
  atlasButton('< WORLD [R]',26,16,156,()=>{worldAtlas.mode='world';});
  uiText((M.name||'THE REGION').toUpperCase(),26,45,ATLAS_COL.gold,20);
  uiText('PAUSED / PLAN YOUR JOURNEY',26,73,ATLAS_COL.pale,10);
  atlasButton('-',508,51,30,()=>atlasZoom(-1));atlasButton('+',544,51,30,()=>atlasZoom(1));
  atlasButton('OVERVIEW',580,51,108,()=>{atlas.zoom=1;});
  atlasButton('CLOSE [M]',802,27,132,()=>{G.state='play';});
  g.fillStyle='#142e28';g.fillRect(v.x,v.y,v.w,v.h);
  g.save();g.beginPath();g.rect(v.x,v.y,v.w,v.h);g.clip();
  g.drawImage(atlas.terrain,t.x,t.y,M.pw*t.s,M.ph*t.s);
  // Fine survey grid, low contrast so rivers, paths and bridge decks stay clear.
  g.strokeStyle='rgba(192,203,220,.12)';g.lineWidth=1;
  for(let x=0;x<=M.tw;x+=20){const sx=Math.round(t.x+x*TS*t.s)+.5;g.beginPath();g.moveTo(sx,v.y);g.lineTo(sx,v.y+v.h);g.stroke();}
  for(let y=0;y<=M.th;y+=20){const sy=Math.round(t.y+y*TS*t.s)+.5;g.beginPath();g.moveTo(v.x,sy);g.lineTo(v.x+v.w,sy);g.stroke();}
  if(M.ward){const w=M.ward;g.strokeStyle=ATLAS_COL.gold;g.setLineDash([5,4]);g.strokeRect(t.x+w.x0*t.s,t.y+w.y0*t.s,(w.x1-w.x0)*t.s,(w.y1-w.y0)*t.s);g.setLineDash([]);}
  const labels=[];
  function label(str,x,y,color=ATLAS_COL.pale,size=9){
    const w=str.length*size+10,h=size+8;
    if(w>v.w)return;
    x=clamp(Math.round(x-w/2),v.x+3,v.x+v.w-w-3);y=Math.round(y);
    if(y<v.y+3||y+h>v.y+v.h-3||labels.some(b=>x<b.x+b.w+3&&x+w+3>b.x&&y<b.y+b.h+3&&y+h+3>b.y))return;
    labels.push({x,y,w,h});g.fillStyle='rgba(24,20,37,.88)';g.fillRect(x,y,w,h);uiText(str,x+5,y+4,color,size);return true;
  }
  const markers=atlasMarkers(),visible=markers.filter(m=>m.kind!=='keeper'||atlas.zoom>1||atlas.selected===m.id);
  for(const m of visible){
    const x=t.x+m.x*t.s,y=t.y+m.y*t.s;
    if(x<v.x+10||x>v.x+v.w-10||y<v.y+10||y>v.y+v.h-10)continue;
    atlasIcon(m.kind,x,y,m.color,m.kind==='keeper'?5:7);atlas.hits.push({id:m.id,x,y});
    // Reserve symbols before placing labels; text may never obscure another objective.
    labels.push({x:x-11,y:y-11,w:22,h:22});
    if(atlas.selected===m.id){g.strokeStyle='#ffffff';g.strokeRect(Math.round(x)-12.5,Math.round(y)-12.5,26,26);}
  }
  const px=t.x+G.player.x*t.s,py=t.y+G.player.y*t.s;
  if(px>=v.x+10&&px<=v.x+v.w-10&&py>=v.y+10&&py<=v.y+v.h-10){
    labels.push({x:px-13,y:py-13,w:26,h:26});
    g.fillStyle=ATLAS_COL.ink;g.fillRect(Math.round(px)-10,Math.round(py)-10,21,21);
    g.strokeStyle='#ffffff';g.strokeRect(Math.round(px)-10.5,Math.round(py)-10.5,22,22);
    uiSprite('portrait',G.hero.portrait,px,py,16);
    label('YOU',px,py+15,'#ffffff',9);
  }
  if(atlas.labels){
    for(const m of visible){const h=atlas.hits.find(h=>h.id===m.id);if(h&&!label(m.label.toUpperCase(),h.x,h.y+14,m.color,8))label(m.label.toUpperCase(),h.x,h.y-30,m.color,8);}
    if(M.key==='meadow')for(const [str,x,y] of [['MAPLE GARDEN',88,40],['WINDMILL FARM',43,72],['BLOSSOM ORCHARD',128,65],['WILLOW POND',34,96]]){
      const sx=t.x+x*TS*t.s,sy=t.y+y*TS*t.s;if(sx>v.x&&sx<v.x+v.w)label(str,sx,sy,ATLAS_COL.pale,9);
    }
  }
  g.restore();g.strokeStyle='#8b9bb4';g.strokeRect(v.x-.5,v.y-.5,v.w+1,v.h+1);
  // Compass and a real tile-distance scale remain fixed while the world pans.
  g.fillStyle=ATLAS_COL.ink;g.fillRect(v.x+8,v.y+8,24,32);uiText('N',v.x+20,v.y+12,ATLAS_COL.gold,10,'center');uiText('^',v.x+20,v.y+26,ATLAS_COL.pale,10,'center');
  const bar=Math.round(10*TS*t.s);g.fillStyle=ATLAS_COL.ink;g.fillRect(v.x+8,v.y+v.h-30,Math.max(78,bar+12),24);g.fillStyle=ATLAS_COL.pale;g.fillRect(v.x+14,v.y+v.h-12,bar,2);uiText('10 TILES',v.x+14,v.y+v.h-26,ATLAS_COL.pale,8);
  uiText(atlas.zoom+'X',v.x+v.w-8,v.y+8,ATLAS_COL.gold,10,'right');
  const sx=708;
  uiText('EXPEDITION',sx,96,ATLAS_COL.gold,12);
  uiText(!G.begun?'GARDEN / SAFE':R.state==='cleared'?'REGION CLEARED':R.night?'NIGHT HAS FALLEN':'NIGHT IN '+fmtTime(R.T),sx,119,!G.begun?ATLAS_COL.green:R.night?ATLAS_COL.red:ATLAS_COL.pale,10);
  uiText('BEACONS '+R.beacons+'/'+M.beacons.length,sx,145,ATLAS_COL.pale,11);
  M.beacons.forEach((b,i)=>{atlasIcon('beacon',sx+12+i*30,179,b.lit?ATLAS_COL.gold:'#8b9bb4');});
  uiText(M.runegate?.open?'VAULT / OPEN':'VAULT / SEALED',sx,201,M.runegate?.open?ATLAS_COL.green:ATLAS_COL.pale,10);
  g.fillStyle='#5a6988';g.fillRect(sx,223,224,1);
  const selected=markers.find(m=>m.id===atlas.selected);
  uiText(selected?'SELECTED PLACE':'YOUR NEXT STEP',sx,237,ATLAS_COL.gold,10);
  let y=260;
  if(selected){
    y=uiParagraph(selected.label.toUpperCase(),sx,y,222,selected.color,12,18)+9;
    let size=10;while(size>7&&uiLines(selected.detail,222,size).length*(size+4)>386-y)size--;
    uiParagraph(selected.detail,sx,y,222,ATLAS_COL.pale,size,size+4);
  }
  else uiParagraph(worldObjective(),sx,y,222,ATLAS_COL.pale,11,18);
  uiText('MAP KEY',sx,397,ATLAS_COL.gold,10);
  [['beacon','BEACON / CAMP',ATLAS_COL.gold],['stone','WAYSTONE',ATLAS_COL.cyan],['chest','TREASURE',ATLAS_COL.gold],['gate','LOCKED GATE',ATLAS_COL.red]].forEach(([kind,label,color],i)=>{atlasIcon(kind,sx+8,425+i*22,color,5);uiText(label,sx+26,421+i*22,ATLAS_COL.pale,9);});
  atlasButton('CENTER [C]',24,484,132,()=>{atlas.x=G.player.x;atlas.y=G.player.y;});
  atlasButton('LABELS [L] '+(atlas.labels?'ON':'OFF'),166,484,174,()=>{atlas.labels=!atlas.labels;});
  uiText('ARROWS / WASD: PAN   +/- / WHEEL: ZOOM',354,486,ATLAS_COL.pale,9);
  uiText('CLICK A SYMBOL TO INSPECT / CLICK LAND TO ZOOM',354,504,'#8b9bb4',8);
}
