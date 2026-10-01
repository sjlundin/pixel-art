// Calm shared chrome: one list, one selected detail, one navigation target.
function atlasFrame(title) {
  atlas.buttons=[];atlas.hits=[];menuReady=true;menuHitRegions=[];
  const g=menuCtx;g.clearRect(0,0,960,540);g.imageSmoothingEnabled=false;
  g.fillStyle='#131626';g.fillRect(0,0,960,540);g.strokeStyle='#8b6f47';g.strokeRect(7.5,7.5,945,525);
  for(const x of [12,944])for(const y of [12,520]){g.fillStyle='#b88c52';g.fillRect(x,y,4,4);g.fillRect(x-2,y+2,8,1);}
  uiText(title,25,28,ATLAS_COL.pale,title.length>22?10:12);
  atlasButton('World',384,18,104,()=>atlasSwitchMode('world'),worldAtlas.mode==='world');
  atlasButton('Local [R]',496,18,114,()=>atlasSwitchMode('local'),worldAtlas.mode==='local',ATLAS_COL.gold,worldAtlas.mode==='world'&&(!META.waypoints[worldAtlas.selected]||REGION_DEFS[worldAtlas.selected]?.future));
  uiText('PAUSED',715,29,ATLAS_COL.muted,8);
  atlasButton('Close [M]',802,18,132,()=>{G.state='play';atlas.drag=null;});
  atlasButton('Quests [Q]',704,64,112,()=>atlasSwitchTab('quests'),worldAtlas.tab==='quests');
  atlasButton('Waypoints [E]',822,64,122,()=>atlasSwitchTab('waypoints'),worldAtlas.tab==='waypoints',ATLAS_COL.cyan);
  g.strokeStyle='#695d4d';g.strokeRect(ATLAS_VIEW.x-.5,ATLAS_VIEW.y-.5,ATLAS_VIEW.w+1,ATLAS_VIEW.h+1);
}
function atlasDetailText(str,x,y,width,color,size,maxLines) {
  const lines=uiLines(str,width,size);lines.slice(0,maxLines).forEach((line,i)=>
    uiText(i===maxLines-1&&lines.length>maxLines?line.slice(0,-3)+'...':line,x,y+i*(size+6),color,size));
}
function atlasSidebar() {
  const entries=atlasEntries(),selected=atlasSelected(),g=menuCtx;
  uiText(worldAtlas.mode==='world'&&worldAtlas.tab==='waypoints'?'THE REALM':atlasTitle(atlasMap().name),708,105,ATLAS_COL.muted,8);
  const pages=Math.max(1,Math.ceil(entries.length/4));atlas.page=clamp(atlas.page,0,pages-1);
  for(const [i,e] of entries.slice(atlas.page*4,atlas.page*4+4).entries()) {
    const y=124+i*46,on=selected?.id===e.id,color=e.color||ATLAS_COL.gold;
    g.fillStyle=on?'#2d3449':'#1b2133';g.fillRect(704,y,240,40);
    g.strokeStyle=on?ATLAS_COL.gold:'#39425b';g.strokeRect(704.5,y+.5,239,39);
    atlasIcon(e.disabled?'lock':worldAtlas.tab==='quests'?'chest':'stone',718,y+20,e.disabled?ATLAS_COL.muted:color,4);
    atlasDetailText(e.label,732,y+8,200,e.disabled?ATLAS_COL.muted:ATLAS_COL.pale,9,2);
    atlas.buttons.push({x:704,y,w:240,h:40,label:e.label,fn:()=>atlasSelect(e)});
  }
  if(!entries.length)atlasDetailText('No current quests here. Explore the region and speak to its keepers.',708,136,224,ATLAS_COL.muted,10,5);
  if(pages>1) {
    atlasButton('<',708,310,28,()=>{atlas.page=Math.max(0,atlas.page-1);});
    uiText((atlas.page+1)+' / '+pages,816,320,ATLAS_COL.muted,8,'center');
    atlasButton('>',910,310,28,()=>{atlas.page=Math.min(pages-1,atlas.page+1);});
  }
  g.fillStyle='#3b4255';g.fillRect(708,348,228,1);
  if(selected) {
    atlasDetailText(selected.label,708,362,226,selected.color||ATLAS_COL.gold,11,2);
    atlasButton('Read objective / details',708,403,228,()=>{atlas.reading=true;},false,ATLAS_COL.gold,false,30);
    const isTravel=worldAtlas.mode==='world'&&worldAtlas.tab==='waypoints';
    if(isTravel) {
      const tracked=G.navigation?.region===selected.region&&G.navigation?.id==='waypoint';
      atlasButton(tracked?'Clear destination [X]':'Set destination',708,438,228,()=>{if(tracked)G.navigation=null;else mapSetDestination(selected);},false,ATLAS_COL.gold,selected.disabled,26);
      atlasButton('Fast travel [Enter]',708,472,228,()=>fastTravel(selected.region),true,ATLAS_COL.gold,!canFastTravel(selected.region),30);
      uiText(REGION_DEFS[selected.region]?.future?'Coming later':selected.disabled?'Explore to unlock':canFastTravel(selected.region)?'From Maple Garden':'Return to town to travel',708,510,ATLAS_COL.muted,8);
    } else {
      const nav=G.navigation,tracked=nav&&nav.region===selected.region&&nav.id===selected.id;
      atlasButton(tracked?'Clear destination [X]':'Set destination [Enter]',708,457,228,()=>{if(tracked)G.navigation=null;else mapSetDestination(selected);},true,ATLAS_COL.gold,!selected.target,30);
      uiText(tracked?'Following this destination':'Walking guidance',708,493,ATLAS_COL.muted,8);
    }
  } else atlasDetailText('Select a place on the map or choose an item above.',708,369,224,ATLAS_COL.muted,10,4);
}
function atlasLabel(str,x,y,color=ATLAS_COL.pale,size=9) {
  const v=ATLAS_VIEW,w=str.length*size+12,h=size+10,g=menuCtx;
  x=clamp(x-w/2,v.x+4,v.x+v.w-w-4);y=clamp(y,v.y+4,v.y+v.h-h-4);
  g.fillStyle='rgba(19,22,38,.88)';g.fillRect(Math.round(x),Math.round(y),w,h);
  uiText(str,x+6,y+5,color,size);
}
function atlasDrawRoute(M,target,t) {
  const path=mapRoute(M,target);if(path.length<2)return;
  const g=menuCtx;g.lineWidth=2;g.strokeStyle=ATLAS_COL.gold;g.setLineDash([3,5]);g.beginPath();
  path.forEach((p,i)=>{const x=t.x+p.x*t.s,y=t.y+p.y*t.s;i?g.lineTo(x,y):g.moveTo(x,y);});
  g.stroke();g.setLineDash([]);g.lineWidth=1;
}
function renderLocalMap() {
  atlasPrepare();const M=atlasMap(),g=menuCtx,v=ATLAS_VIEW,t=atlasTransform();
  atlasFrame(atlasTitle(M.name));
  const selected=atlasSelected(),entries=atlasEntries();
  g.fillStyle='#1e3934';g.fillRect(v.x,v.y,v.w,v.h);
  g.save();g.beginPath();g.rect(v.x,v.y,v.w,v.h);g.clip();
  g.drawImage(atlas.terrain,t.x,t.y,M.pw*t.s,M.ph*t.s);
  // A slight ink wash quiets tile detail beneath the active layer.
  g.fillStyle='rgba(19,22,38,.12)';g.fillRect(v.x,v.y,v.w,v.h);
  const tracked=M===G.map?mapNavigationTarget():null;
  const target=selected?.target||tracked;atlasDrawRoute(M,target,t);
  const seen=new Set();
  for(const e of entries) {
    const m=e.target;if(!m)continue;
    const signature=m.x+','+m.y;if(seen.has(signature))continue;seen.add(signature);
    const x=t.x+m.x*t.s,y=t.y+m.y*t.s;
    if(x<v.x+10||x>v.x+v.w-10||y<v.y+10||y>v.y+v.h-10)continue;
    const on=e.id===selected?.id;
    // Quest mode reveals only the selected quest; waypoint mode shows a short navigation layer.
    if(worldAtlas.tab==='quests'&&!on)continue;
    atlasIcon(worldAtlas.tab==='quests'?'chest':m.kind||'stone',x,y,on?ATLAS_COL.gold:e.color,on?7:5);
    atlas.hits.push({id:e.id,x,y});
    if(on){g.strokeStyle=ATLAS_COL.gold;g.strokeRect(Math.round(x)-12.5,Math.round(y)-12.5,26,26);}
  }
  const selectedHit=atlas.hits.find(h=>h.id===selected?.id);
  const nearSelected=M===G.map&&selectedHit&&Math.abs(t.x+G.player.x*t.s-selectedHit.x)<110&&Math.abs(t.y+G.player.y*t.s-selectedHit.y)<48;
  if(selected?.target&&atlas.labels&&selectedHit){
    const labelY=nearSelected?Math.min(selectedHit.y,t.y+G.player.y*t.s)-29:selectedHit.y+17;
    atlasLabel(selected.target.label||selected.label,selectedHit.x,clamp(labelY,v.y+2,v.y+v.h-14),ATLAS_COL.gold,8);
  }
  if(M===G.map) {
    const px=t.x+G.player.x*t.s,py=t.y+G.player.y*t.s;
    if(px>=v.x+12&&px<=v.x+v.w-12&&py>=v.y+12&&py<=v.y+v.h-12){
      g.fillStyle=ATLAS_COL.ink;g.fillRect(Math.round(px)-11,Math.round(py)-11,23,23);
      uiSprite('portrait',G.hero.portrait,px,py,18);atlasLabel('You',px,py+14,'#ffffff',8);
    }
  }
  g.restore();g.strokeStyle='#695d4d';g.strokeRect(v.x-.5,v.y-.5,v.w+1,v.h+1);
  atlasLabel('N',v.x+16,v.y+8,ATLAS_COL.gold,8);
  atlasButton('-',554,482,30,()=>atlasZoom(-1));atlasButton('+',590,482,30,()=>atlasZoom(1));
  atlasButton('Fit',626,482,62,()=>{atlas.zoom=1;});
  atlasButton('Center [C]',16,482,120,atlasCenterPlayer);
  atlasButton('Places [O]',144,482,112,()=>{atlas.details=!atlas.details;atlas.page=0;},atlas.details,ATLAS_COL.gold,worldAtlas.tab!=='waypoints');
  uiText('Drag / WASD: pan',274,486,ATLAS_COL.muted,8);
  uiText('Wheel: zoom  '+atlas.zoom+'x',274,502,ATLAS_COL.muted,8);
  uiText('UP / DOWN: SELECT    L: LABELS',18,520,ATLAS_COL.muted,7);
  atlasSidebar();
}
