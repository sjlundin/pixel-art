// Illustrated realm overview. Local terrain and route geometry remain authored game data.
const realmAtlasImage=new Image();let realmAtlasReady=false;
function loadAtlasArt() {
  return new Promise(resolve=>{
    realmAtlasImage.onload=()=>{realmAtlasReady=true;resolve();};
    realmAtlasImage.onerror=()=>resolve();
    realmAtlasImage.src=A.atlas||'../art/maps/realm-atlas.png';
  });
}
const WORLD_PLACES={meadow:{x:.695,y:.44},woods:{x:.315,y:.61},hollow:{x:.15,y:.82},marsh:{x:.83,y:.79}};
function renderWorldMap() {
  atlasFrame('THE REALM');const g=menuCtx,v=ATLAS_VIEW;
  g.fillStyle='#294039';g.fillRect(v.x,v.y,v.w,v.h);
  if(realmAtlasReady)g.drawImage(realmAtlasImage,v.x,v.y,v.w,v.h);
  if(worldAtlas.selected!==G.regionKey&&['meadow','woods'].includes(worldAtlas.selected)){
    const route=[[.695,.44],[.686,.48],[.62,.482],[.571,.495],[.538,.50],[.507,.516],[.486,.55],[.454,.579],[.414,.601],[.355,.626],[.315,.61]];
    g.strokeStyle=ATLAS_COL.gold;g.lineWidth=2;g.setLineDash([3,5]);g.beginPath();
    route.forEach(([x,y],i)=>i?g.lineTo(v.x+x*v.w,v.y+y*v.h):g.moveTo(v.x+x*v.w,v.y+y*v.h));g.stroke();g.setLineDash([]);g.lineWidth=1;
  }
  const p=key=>({x:v.x+WORLD_PLACES[key].x*v.w,y:v.y+WORLD_PLACES[key].y*v.h});
  for(const [key,b] of Object.entries(WORLD_PLACES)) {
    const def=REGION_DEFS[key],known=META.waypoints[key]===true,point=p(key),selected=worldAtlas.selected===key;
    if(def.future){atlasLabel(atlasTitle(def.name),point.x,point.y,ATLAS_COL.muted,8);continue;}
    atlasIcon(known?'stone':'lock',point.x,point.y,known?ATLAS_COL.cyan:ATLAS_COL.muted,8);
    if(selected){g.strokeStyle=ATLAS_COL.gold;g.lineWidth=2;g.strokeRect(Math.round(point.x)-14,Math.round(point.y)-14,28,28);g.lineWidth=1;}
    atlasLabel(atlasTitle(def.name),point.x,point.y+20,selected?ATLAS_COL.gold:ATLAS_COL.pale,9);
    atlas.hits.push({region:key,x:point.x,y:point.y});
    // Generous region targets make pointer and touch selection possible without precision clicks.
    atlas.buttons.push({x:point.x-72,y:point.y-30,w:144,h:80,label:def.name,fn:()=>{atlasRemember();worldAtlas.selected=key;atlasRestore();}});
  }
  const here=p(G.regionKey);
  uiSprite('portrait',G.hero.portrait,here.x-36,here.y-26,22);
  atlasLabel('You',here.x-36,here.y-11,ATLAS_COL.pale,7);
  atlasLabel('Castle Lumen',v.x+v.w*.73,v.y+v.h*.09,ATLAS_COL.pale,8);
  atlasLabel('Maple Garden',v.x+v.w*.76,v.y+v.h*.32,ATLAS_COL.pale,8);
  atlasLabel('Fallen Oak',v.x+v.w*.43,v.y+v.h*.53,ATLAS_COL.muted,8);
  atlasSidebar();
  const available=META.waypoints[worldAtlas.selected]&&!REGION_DEFS[worldAtlas.selected]?.future;
  atlasButton('Open local map [R]',16,488,202,()=>atlasSwitchMode('local'),false,ATLAS_COL.gold,!available);
  uiText('ARROWS: SELECT',242,498,ATLAS_COL.muted,8);
  // Keep the game's actual bank-and-rest action; do not invent camp fast travel.
  if(inWard(G.player.x,G.player.y)&&G.begun)atlasButton('Bank & rest',506,488,182,()=>{if(inWard(G.player.x,G.player.y)&&G.begun)goHome();});
  else if(G.begun)atlasButton('Recall home [H]',506,488,182,startRecall);
  else uiText('Q / E: SWITCH LIST',470,498,ATLAS_COL.muted,8);
}
