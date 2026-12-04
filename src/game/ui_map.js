// Shared world/local atlas state, terrain cache, and input.
const worldAtlas={mode:'local',selected:'meadow',tab:'waypoints'};   // opening the map always starts local
const ATLAS_VIEW={x:16,y:62,w:672,h:414};
const ATLAS_COL={ink:'#181425',gold:'#fee761',cyan:'#2ce8f5',pale:'#c0cbdc',green:'#63c74d',red:'#e43b44',muted:'#8b9bb4'};
const atlas={run:null,region:'meadow',map:null,terrain:null,zoom:1,x:0,y:0,labels:true,selected:null,hits:[],buttons:[],views:{},previews:{},selections:{},page:0,drag:null};
function atlasSession() {
  if(atlas.run===G)return;
  Object.assign(atlas,{run:G,lastRegion:G.regionKey,region:G.regionKey,map:null,terrain:null,zoom:1,selected:null,views:{},previews:{},selections:{},page:0,drag:null,details:false});
  Object.assign(worldAtlas,{selected:G.regionKey,tab:'waypoints'});
}
function openWorldMap(){
  if(G.map&&G.map.rooms){banner('THE CRYPT MAP IS THE CORNER MAP','#c0cbdc');return;}   // the atlas paints the whole grid: both floors and the secret rooms. Underground, the corner map (cryptRoomShown) is the map.
  if(!META.journey.owned){banner(journeyReminder(),'#fee761');return;}
  atlasSession();atlasRemember();
  worldAtlas.mode='local';   // the map always opens on the local atlas (R switches to the world); each scale keeps its own place
  // A new region snaps both scales to where you stand; otherwise each scale opens where you last looked.
  if(atlas.lastRegion!==G.regionKey){worldAtlas.selected=G.regionKey;atlas.region=G.regionKey;atlas.lastRegion=G.regionKey;}
  atlasRestore();G.state='map';touch=null;
  prepareMapGuide();
}
function atlasSelectionKey(){return worldAtlas.mode+':'+(worldAtlas.mode==='world'?worldAtlas.selected:atlas.region)+':'+worldAtlas.tab;}
function atlasRemember() {
  atlas.selections[atlasSelectionKey()]=atlas.selected;
  if(atlas.map)atlas.views[atlas.map.key]={x:atlas.x,y:atlas.y,zoom:atlas.zoom};
}
function atlasRestore(){atlas.selected=atlas.selections[atlasSelectionKey()]||null;atlas.page=0;}
function atlasSwitchMode(mode) {
  if(mode==='local'&&(!META.waypoints[worldAtlas.selected]||REGION_DEFS[worldAtlas.selected]?.future))return;
  const focused=worldAtlas.tab==='quests'?atlasSelected()?.id:null;
  atlasRemember();
  if(mode==='local')atlas.region=META.waypoints[worldAtlas.selected]&&!REGION_DEFS[worldAtlas.selected]?.future?worldAtlas.selected:G.regionKey;
  else worldAtlas.selected=atlas.region;
  worldAtlas.mode=mode;atlasRestore();if(focused)atlas.selected=focused;atlas.drag=null;
  mapGuideAction(mode);
}
function atlasSwitchTab(tab){atlasRemember();worldAtlas.tab=tab;atlasRestore();mapGuideAction(tab);}
function atlasBrowse(delta) {
  const list=atlasEntries();if(!list.length)return;
  const current=atlasSelected(),i=list.findIndex(e=>e.id===current?.id);
  atlasSelect(list[(i+delta+list.length)%list.length]);
}
function atlasPress(k) {
  const key=k.toLowerCase();
  if(atlas.reading){if(['escape','enter','m',' '].includes(key))atlas.reading=false;return true;}
  if(key==='r'){atlasSwitchMode(worldAtlas.mode==='world'?'local':'world');return true;}
  if(key==='q'||key==='e'){atlasSwitchTab(key==='q'?'quests':'waypoints');return true;}
  if(key==='x'){G.navigation=null;return true;}
  if(key==='['||key===']'||key==='arrowup'||key==='arrowdown'){atlasBrowse(key==='['||key==='arrowup'?-1:1);return true;}
  if(key==='enter'||key===' '){
    const selected=atlasSelected();
    if(worldAtlas.mode==='world'&&worldAtlas.tab==='waypoints')fastTravel(selected?.region);
    else mapSetDestination(selected);
    return true;
  }
  if(worldAtlas.mode==='world'){
    if(['arrowleft','a','w','arrowright','d','s'].includes(key)){atlasBrowse(['arrowleft','a','w'].includes(key)?-1:1);return true;}
    return false;
  }
  atlasPrepare();
  if(['+','=','-','_'].includes(key)){atlasZoom(key==='-'||key==='_'?-1:1);return true;}
  if(key==='0'){atlas.zoom=1;return true;}
  if(key==='c'){atlasCenterPlayer();return true;}
  if(key==='l'){atlas.labels=!atlas.labels;return true;}
  if(key==='o'){atlas.details=!atlas.details;atlas.page=0;return true;}
  const d={arrowleft:[-1,0],a:[-1,0],arrowright:[1,0],d:[1,0],w:[0,-1],s:[0,1]}[key];
  if(d){const t=atlasTransform();atlas.x+=d[0]*64/t.s;atlas.y+=d[1]*64/t.s;atlasTransform();return true;}
  return false;
}
function atlasCenterPlayer(){
  if(atlas.region!==G.regionKey){atlasRemember();atlas.region=G.regionKey;worldAtlas.selected=G.regionKey;atlasRestore();}
  atlasPrepare();atlas.x=G.player.x;atlas.y=G.player.y;
}

function atlasPrepare() {
  const M=atlasMap();
  if(atlas.map===M)return;
  atlas.map=M;
  const view=atlas.views[M.key];
  atlas.zoom=view?.zoom||1;atlas.x=view?.x??M.pw/2;atlas.y=view?.y??M.ph/2;
  // Cache actual terrain and anchored, depth-sorted scenery once per region.
  const c=document.createElement('canvas');c.width=M.pw;c.height=M.ph;
  const g=c.getContext('2d');g.imageSmoothingEnabled=false;
  for(let y=0;y<M.th;y++)for(let x=0;x<M.tw;x++){
    const i=y*M.tw+x,s=sheets[TSHEETS[M.gs[i]]];
    g.drawImage(s.img,M.gf[i]*TS,0,TS,TS,x*TS,y*TS,TS,TS);
    if(M.deco[i]>=0)g.drawImage(sheets[TSHEETS[0]].img,M.deco[i]*TS,0,TS,TS,x*TS,y*TS,TS,TS);
    for(const l of M.landscape.get(i)||[]){g.globalAlpha=l.alpha;g.drawImage(sheets[l.s].img,l.f*TS,0,TS,TS,x*TS,y*TS,TS,TS);}g.globalAlpha=1;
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
  const M=atlasMap(),v=ATLAS_VIEW,s=Math.min(v.w/M.pw,v.h/M.ph)*atlas.zoom;
  const hw=v.w/(2*s),hh=v.h/(2*s);
  atlas.x=hw>=M.pw/2?M.pw/2:clamp(atlas.x,hw,M.pw-hw);
  atlas.y=hh>=M.ph/2?M.ph/2:clamp(atlas.y,hh,M.ph-hh);
  return {s,x:v.x+v.w/2-atlas.x*s,y:v.y+v.h/2-atlas.y*s};
}
function atlasZoom(d) {
  atlasPrepare();
  const next=clamp(atlas.zoom*2**d,1,4);
  if(atlas.zoom===1&&next>1){const p=atlasSelected()?.target||(atlasMap()===G.map?G.player:null);if(p){atlas.x=p.x;atlas.y=p.y;}}
  atlas.zoom=next;atlasTransform();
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

function atlasButton(label,x,y,w,fn,selected=false,color=ATLAS_COL.gold,disabled=false,h=28) {
  const g=menuCtx;
  uiSurface(x,y,w,h,selected);
  let size=10,lines=uiLines(label,w-12,size);
  while(lines.length>1&&size>8){size--;lines=uiLines(label,w-12,size);}   // a label shrinks a step or two before it wraps
  lines.forEach((line,i)=>uiText(line,x+w/2,y+(h-lines.length*(size+1))/2+i*(size+1),disabled?'#8b9bb4':selected?color:ATLAS_COL.pale,size,'center'));
  if(!disabled)atlas.buttons.push({x,y,w,h,fn,label});
}
function atlasClick(p) {
  const x=p.x*2,y=p.y*2;
  for(const b of atlas.buttons)if(x>=b.x&&x<b.x+b.w&&y>=b.y&&y<b.y+b.h){b.fn();return true;}
  let near=null,d=18;
  for(const h of atlas.hits){const n=Math.hypot(x-h.x,y-h.y);if(n<d){near=h;d=n;}}
  if(near){
    if(near.region){atlasRemember();worldAtlas.selected=near.region;atlasRestore();}
    else {const entry=atlasEntries().find(e=>e.id===near.id);if(entry)atlasSelect(entry,false);}
    return true;
  }
  return false;
}
function atlasPointerDown(e,p){
  if(atlasClick(p)||worldAtlas.mode!=='local')return;
  const x=p.x*2,y=p.y*2,v=ATLAS_VIEW;
  if(x<v.x||x>v.x+v.w||y<v.y||y>v.y+v.h)return;
  const t=atlasTransform();atlas.drag={id:e.pointerId,x,y,cx:atlas.x,cy:atlas.y,s:t.s};
  canvas.setPointerCapture(e.pointerId);
}
function atlasPointerMove(e){
  const d=atlas.drag;if(!d||d.id!==e.pointerId||G?.state!=='map')return;
  const p=canvasPos(e);atlas.x=d.cx-(p.x*2-d.x)/d.s;atlas.y=d.cy-(p.y*2-d.y)/d.s;atlasTransform();
}
const atlasEndDrag=e=>{if(atlas.drag?.id===e.pointerId)atlas.drag=null;};
canvas.addEventListener('pointerup',atlasEndDrag);canvas.addEventListener('pointercancel',atlasEndDrag);
canvas.addEventListener('wheel',e=>{
  if(screen!=='run'||HUB.menu||G?.state!=='map')return;
  e.preventDefault();const p=canvasPos(e),x=p.x*2;
  if(x>=704){const pages=Math.ceil(atlasEntries().length/4);atlas.page=clamp(atlas.page+(e.deltaY>0?1:-1),0,Math.max(0,pages-1));}
  else if(worldAtlas.mode==='local')atlasZoom(e.deltaY<0?1:-1);
},{passive:false});
addEventListener('keydown',e=>{
  if(e.repeat&&screen==='run'&&!HUB.menu&&G?.state==='map'&&['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(e.key.toLowerCase()))atlasPress(e.key);
});
function renderPixelMap(){
  atlasSession();if(worldAtlas.mode==='world')renderWorldMap();else renderLocalMap();drawMapGuide();
  if(atlas.reading){
    atlas.buttons=[];atlas.hits=[];uiSurface(80,80,800,380,false,true);
    const e=atlasSelected();uiParagraph(e?.label||'Map details',108,108,744,MENU_INK.gold,18,26);
    uiParagraph(e?.detail||'',108,176,744,MENU_INK.body,14,24);
    atlasButton('Back [Esc]',320,394,320,()=>{atlas.reading=false;},true,ATLAS_COL.gold,false,42);
  }
}
