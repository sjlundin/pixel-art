// A single walking destination, scoped to the current expedition. No teleport or movement automation.
function mapWalkable(M,x,y) {
  return [[-3,2],[3,2],[-3,7],[3,7]].every(([dx,dy])=>{
    const tx=Math.floor((x+dx)/TS),ty=Math.floor((y+dy)/TS);
    return tx>=0&&ty>=0&&tx<M.tw&&ty<M.th&&!M.solid[ty*M.tw+tx];
  });
}
function mapWalkSegment(M,a,b) {
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/4));
  for(let i=0;i<=n;i++)if(!mapWalkable(M,a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n))return false;
  return true;
}
function mapFindRoute(M,start,target) {
  const N=M.tw*M.th,point=i=>({x:(i%M.tw)*TS+8,y:Math.floor(i/M.tw)*TS+4});
  let first=-1,best=Infinity;
  const sx=Math.floor(start.x/TS),sy=Math.floor(start.y/TS);
  for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++) {
    const x=sx+dx,y=sy+dy;if(x<0||y<0||x>=M.tw||y>=M.th)continue;
    const i=y*M.tw+x,p=point(i),d=Math.hypot(p.x-start.x,p.y-start.y);
    if(d<best&&mapWalkSegment(M,start,p)){first=i;best=d;}
  }
  if(first<0)return [];
  const prev=new Int32Array(N).fill(-1),queue=new Int32Array(N);let head=0,tail=1;
  queue[0]=first;prev[first]=first;let end=-1,near=Infinity;
  while(head<tail) {
    const i=queue[head++],p=point(i),d=Math.hypot(p.x-target.x,p.y-target.y);
    // NPCs and waystones can stand on solid props: stop on reachable ground within interaction range.
    if(d<near&&d<=20){end=i;near=d;break;}
    const x=i%M.tw,y=Math.floor(i/M.tw);
    for(const j of [x>0?i-1:-1,x<M.tw-1?i+1:-1,y>0?i-M.tw:-1,y<M.th-1?i+M.tw:-1]) {
      // Centered cardinal steps stay inside these two tiles, including the hero's foot box.
      if(j<0||prev[j]>=0||M.solid[j])continue;
      prev[j]=i;queue[tail++]=j;
    }
  }
  if(end<0)return [];
  const path=[];for(let i=end;;i=prev[i]){path.push(point(i));if(i===first)break;}
  path.reverse();path.unshift({x:start.x,y:start.y});
  // Preserve corners; remove only collinear steps, never cut across collision geometry.
  return path.filter((p,i)=>!i||i===path.length-1||
    (p.x-path[i-1].x)*(path[i+1].y-p.y)!==(p.y-path[i-1].y)*(path[i+1].x-p.x));
}
const mapRouteCache={};
function mapRoute(M,target) {
  if(M!==G.map||!target)return [];
  const p=G.player,key=[Math.floor(p.x/TS),Math.floor(p.y/TS),target.x,target.y,M.navRevision||0].join(':');
  if(mapRouteCache.map!==M||mapRouteCache.key!==key){
    mapRouteCache.map=M;mapRouteCache.key=key;mapRouteCache.path=mapFindRoute(M,p,target);
  }
  return mapRouteCache.path;
}
function mapSetDestination(entry) {
  if(!entry||entry.disabled||!entry.target)return false;
  const id=worldAtlas.mode==='world'&&worldAtlas.tab==='waypoints'?'waypoint':entry.id;
  G.navigation={region:entry.region,id,tab:worldAtlas.tab,label:entry.label};
  return true;
}
function mapNavigationTarget() {
  const nav=G?.navigation;if(!nav)return null;
  if(nav.region!==G.regionKey){
    const gate=G.map.gates.find(g=>g.to===nav.region&&g.open&&!REGION_DEFS[g.to]?.future);
    return gate?{...gate,label:'Trail to '+atlasTitle(REGION_DEFS[nav.region].name)}:null;
  }
  const entry=atlasEntriesFor(G.map,nav.tab,true).find(e=>e.id===nav.id);
  if(!entry?.target){G.navigation=null;return null;}
  return {...entry.target,label:entry.label};
}
function drawMapNavigation() {
  if(!G.navigation||G.state!=='play'||HUB.menu||G.bossIntro)return;
  const target=mapNavigationTarget();if(!target)return;
  const path=mapRoute(G.map,target),p=G.player,arrived=Math.hypot(p.x-target.x,p.y-target.y)<TS*2;
  const next=path.find(q=>Math.hypot(q.x-p.x,q.y-p.y)>TS)||target;
  const dx=next.x-p.x,dy=next.y-p.y,angle=Math.atan2(dy,dx);
  // One compact bearing beside the minimap; no extra objective paragraph over combat.
  const x=18,y=92;ctx.fillStyle='rgba(24,20,37,.9)';ctx.fillRect(5,81,106,22);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.fillStyle=ATLAS_COL.gold;
  ctx.beginPath();ctx.moveTo(6,0);ctx.lineTo(-4,-4);ctx.lineTo(-2,0);ctx.lineTo(-4,4);ctx.closePath();ctx.fill();ctx.restore();
  text(arrived?'DESTINATION':path.length?'FOLLOW TRAIL':'NO CLEAR PATH',29,86,ATLAS_COL.gold,5);
  text('M: MAP',29,95,ATLAS_COL.pale,5);
}
