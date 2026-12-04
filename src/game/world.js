function buildWorld(key) {
  const src = (window.__REGIONS || {})[key];
  if (!src) throw new Error('region data missing: ' + key);
  const T = src.terrain, tw = src.w, th = src.h, N = tw * th;
  const get = (x, y) => (x >= 0 && y >= 0 && x < tw && y < th) ? T[y][x] : 'F';
  const gs = new Uint8Array(N), gf = new Uint16Array(N), solid = new Uint8Array(N), deco = new Int16Array(N).fill(-1), grass = new Int8Array(N).fill(-1);
  const M = { key, def: REGION_DEFS[key], tw, th, pw: tw * TS, ph: th * TS, gs, gf, solid, deco, grass, get,
    props: [], objects: src.objects || {}, keepers: [], beacons: [], gates: [], name: src.name };
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    const i = y * tw + x, ch = get(x, y);
    const [s, f] = key==='woods'?woodsGround(ch,get,x,y):key==='crypt'?cryptGround(ch,get,x,y):groundTile(ch, get, x, y);
    gs[i] = s; gf[i] = f;
    if (SOLID_CH.has(ch)) solid[i] = 1;
    if (ch === "'") { if (LONG_GRASS_FRAMES()) grass[i] = Math.floor(hash(x, y, 91) * 3); else deco[i] = tframe('tiles', 'tallgrass'); }
  }
  M.landscape = new Map();
  for(const [x,y,s,a] of src.landscape||[]) {
    const i=y*tw+x;
    if(!M.landscape.has(i))M.landscape.set(i,[]);
    M.landscape.get(i).push({s,f:tframe(s,a),alpha:s==='ww_ground'?.35:a.startsWith('grass_meadow_')||s==='life_edges'&&a.startsWith('grass_')?.4:1});
    deco[i]=-1;grass[i]=-1;
  }
  // props: resolve art, block what should block, and pull the gameplay ones out into their own lists
  const placed=src.props.slice();
  for (let py=0;py<th;py+=2) for (let px=(py/2)%2;px<tw;px+=2) if(get(px,py)==='F') placed.push([px,py,key==='woods'?'ww_canopy__crown_'+Math.floor(hash(px,py,32)*4):'_canopy']);
  for (let py=0;py<th;py+=2) for(let px=0;px<tw;px++) if(get(px,py)==='f') placed.push([px,py,'_wheat']);
  for (const [px, py, name0] of placed) {
    let name = name0;
    if (name === 'oak' && hash(px, py, 17) < 0.45) name = 'oak2';
    let d = PROPS[name];
    if (!d) throw new Error('Unknown prop: '+name);
    if(key==='woods'){
      const special={beacon:['ww_beacon','unlit'],waystone:['ww_waystone','glow'],chest:['ww_root_chest','closed'],vault:['ww_root_chest','closed'],runegate:['ww_root_barrier','closed'],gate:['ww_root_barrier','closed']};
      if(special[name]){const [s,a]=special[name];d={...d,s,a,anchor:'base',shadow:0,scale:1};if(name==='gate'||name==='runegate')d.solid=[3,1];}
    }
    if (['oak','oak2','blossom','_canopy'].includes(name)) d={...d,s:'mw_canopy',a:name==='blossom'?'blossom':name==='_canopy'&&hash(Math.floor(px/8),Math.floor(py/8),32)<.72?'shade':'oak'};
    if (key==='meadow' && name==='gate' && px===src.objects?.gate_west?.x && py===src.objects?.gate_west?.y) d={...d,s:'mw_fallen_oak_gate'};
    if(name==='_wheat' && px>=24 && px<=52 && py>=49 && py<=67)
      d={...d,s:'farm_crops',a:py>=61&&px<35?'cabbage_ripe':'wheat_ripe',anchor:'base'};
    const homes={house:0};
    if (Object.hasOwn(homes,name)) d={...d,s:'mw_houses',a:'house'+homes[name],solid:[3,2]};
    const p = { x: px * TS + 8, y: py * TS + 8, tx: px, ty: py, name, d, t: rnd(0, 1000) };
    p.sy = d.anchor === 'base' ? py * TS + 16 : py * TS + 10;
    if(name==='ww_bridge_rail'||name==='stone_rail'||name==='timber_rail'||name==='zen_bridge_rail')p.sy-=8; // Sort against the railing foot, so deck-side actors stay in front.
    if(name==='zen_bridge_deck')p.sy-=1000; // The walking surface is always under actors.
    if(name==='_canopy'){p.x+=Math.floor(hash(px,py,56)*11)-5;p.visualY=Math.floor(hash(px,py,57)*7)-3;}
    M.props.push(p);
    if (d.solid) for (let dy = 0; dy < d.solid[1]; dy++) for (let dx = 0; dx < d.solid[0]; dx++) {
      const xx = px - ((d.solid[0] - 1) >> 1) + dx, yy = py - (d.solid[1] - 1) + dy;
      if (xx >= 0 && yy >= 0 && xx < tw && yy < th) solid[yy * tw + xx] = 1;
    }
    if (name === 'beacon') { p.lit = false; M.beacons.push(p); }
    if (name === 'gate') { p.open = false; M.gates.push(p); }
    if (name === 'runegate') { p.open = false; M.runegate = p; }
    if (name === 'vault' || name === 'chest') p.taken = false;
    if (name === 'campfire') M.camp = p;
    if (name === 'waystone') M.stone = p;
    // a keeper stands in front of the door, two tiles below the building's anchor
    if (d.npc) {
      const k = Object.assign({}, d, { x: p.x, y: p.y + TS * 1.5, at: rnd(0, 1000), building: p });
      M.keepers.push(k);
    } else if (d.menu) {
      M.keepers.push(Object.assign({}, d, { x: p.x, y: p.y + 6, at: 0, prop: p }));
    }
  }
  // Treasure is a gamble: of the region's authored chest spots at most one holds a chest this run, and sometimes none does.
  const spots = M.objects.treasure?.spots;
  if (spots) {
    const keep = Math.random() < 0.8 ? pick(spots) : null;
    M.props = M.props.filter(p => p.name !== 'chest' || (keep && p.tx === keep[0] && p.ty === keep[1]));
  }
  if (key === 'meadow') {
    M.keepers.push({x:94*TS+8,y:33*TS+8,at:0,menu:'errand',role:'alderTown',npc:'npc_elwin',who:'GRAND WIZARD ALDER',title:'ALDER\'S GRIMOIRE',line:''});
    M.keepers.push({x:148*TS+8,y:86*TS+8,at:0,field:true,menu:'errand',role:'grandWizard',npc:'npc_elwin',who:'GRAND WIZARD ALDER',title:'THE COVENANT CANDLE',line:''});
    // Tam stands beside the gate, clear of its 9x7 sprite (tiles 82..91 x 36..43) which would otherwise draw over him.
    M.keepers.push({x:93*TS+8,y:41*TS+8,at:0,menu:'errand',role:'gateLead',npc:'npc_tam',who:'TAM',title:'MORREL IS MISSING',line:'Morrel never came back from Windmill Farm. There are creatures on the western road. Please find him.'});
    const spring = M.objects.spring;
    if (spring) {
      M.keepers.push({x:spring.x*TS+8,y:spring.y*TS+8,at:0,field:true,menu:'errand',role:'spring',who:'FAIRY SPRING',title:'THE LIVING SPRING',line:'The farm beacon wakes these waters. A blessing restores your hearts once each run.'});
      M.keepers.push({x:39*TS+8,y:60*TS+8,at:0,field:true,menu:'errand',role:'morrel',npc:'garden_morrel',who:'MORREL',title:'The Meadow Beacons',line:'I came for herbs, but the creatures have cut off my road home. The old beacon light keeps them back.'});
    }
    M.keepers.push({x:91*TS+8,y:33*TS+8,at:0,menu:'errand',role:'morrelTown',npc:'garden_morrel',who:'MORREL',title:'A CRY FROM KINGSHILL',line:'Violet held the creatures off so I could escape. She is still at Kingshill. Please bring her home.'});
    M.keepers.push({x:85*TS+8,y:69*TS+8,at:0,field:true,menu:'errand',role:'violetRescue',npc:HEROES.violet.sheet,who:'VIOLET',title:'QUEST 2: HELP VIOLET',line:'The King has trapped me here. Help me defeat him and I will join you in town!'});
    for(const [hero,x,y] of [['pip',87,36],['violet',91,36],['fern',91,39]]) M.keepers.push({x:x*TS+8,y:y*TS+8,at:0,menu:'hall',hero,role:'townHero',npc:HEROES[hero].sheet,who:hero.toUpperCase(),title:'TOWN SQUARE',line:'Ready for an adventure? Choose me to set out together.'});
  }
  if(key==='woods' && M.camp) {
    M.campState = META.camps.lanternrest ? 'restored' : 'idle';
    M.campKills = 0;
    M.errands={};
    for(const [id,data] of Object.entries(M.objects.woods_errands||{})) {
      const saved=!!META.story['woods_'+id];
      M.errands[id]={started:saved||!!META.story['woods_'+id+'_accepted'],found:saved?[0,1,2]:[],done:saved,blessed:false};
      const [x,y]=data.giver;
      M.keepers.push({x:x*TS+8,y:y*TS+8,at:0,field:true,menu:'errand',role:'woodsSide',errand:id,node:-1,who:id==='tools'?'ROWAN':'MIRROR SPRING',title:id==='tools'?'THE SCATTERED TOOLKIT':'LANTERNS ON THE WATER',line:id==='tools'?'The woodland creatures scattered my repair kit. My rope, whetstone and pruning knife are still out there. Could you keep an eye out?':'Three little lanterns once guided lost travelers around this pool. Carry their light back to the water, and the spring will remember you.'});
      data.nodes.forEach(([nx,ny],i)=>M.keepers.push({x:nx*TS+8,y:ny*TS+8,at:0,field:true,menu:'errand',role:'woodsSide',errand:id,node:i,who:id==='tools'?['ROPE BUNDLE','WHETSTONE','PRUNING KNIFE'][i]:'SPRING LANTERN',title:id==='tools'?'A WOODCUTTER LOST THIS':'A LIGHT BESIDE THE WATER',line:id==='tools'?'A piece of Rowan\'s toolkit, left beside the trail.':'A tiny flame waits under the weathered glass.'}));
    }
    M.lodgeState = heroOpen('fern') ? 'secured' : 'idle';
    M.lodgeKills = 0;
    const lodge=M.objects.ranger_lodge;
    if(lodge) M.keepers.push({x:lodge.x*TS+8,y:lodge.y*TS+8,at:0,field:true,menu:'errand',role:'rangerLodge',npc:'holy_book',who:'RANGER JOURNAL',title:'THE OLD RANGER LODGE',line:'An old trail journal lies on the overgrown lodge path. Briars stir around its weathered pages.'});
    M.camp.d={...M.camp.d,s:'ww_waystone',a:'glow'};
    M.keepers.push({x:M.camp.x,y:M.camp.y+TS,at:0,field:true,menu:'errand',role:'lanternrest',who:'LANTERNREST WAYSTONE',title:'A FOOTHOLD IN THE WOODS',line:'Roots smother the old waystone. Clear the briarlings, restore its light, and carry the route home.'});
  }
  if(key==='woods')syncWoodsErrands(M);
  if(key==='crypt')setupCrypt(M);
  if(SLICE&&key==='meadow')setupField(M);   // field-and-arena slice: brambles and caches (field.js)
  // the Sunken Crypt's stair, out on the river bank east of Kingshill
  const crypt=M.objects.crypt;
  if(crypt&&window.__REGIONS.crypt)M.gates.push({tx:crypt.x,ty:crypt.y,x:crypt.x*TS+8,y:crypt.y*TS+4,to:'crypt',label:'THE SUNKEN CRYPT',open:true,d:{},arrive:{dx:0,dy:30}});
  M.props.sort((a, b) => a.sy - b.sy);
  M.foliage=M.props.filter(p=>['zen_maple','zen_cherry','zen_pine','zen_bamboo','blossom'].includes(p.name));
  // the way out of the ward: the two named gates carry what lies beyond them
  for (const gkey of ['gate_west', 'gate_east', 'gate_south']) {
    const o = M.objects[gkey];
    if (!o) continue;
    const g = M.gates.find(g => Math.abs(g.tx - o.x) <= 1 && Math.abs(g.ty - o.y) <= 1);
    if (g) { g.to = o.to; g.label = o.name; }
  }
  // The arrival road is also the way back; it never requires clearing the zone.
  if(key==='woods'){
    const s=M.objects.start;
    M.gates.push({tx:s.x+2,ty:s.y,x:(s.x+2)*TS+8,y:s.y*TS+8,to:'meadow',label:'FALLEN OAK TRAIL',open:true,d:{}});
  }
  // the minimap, one pixel per tile
  const mc = document.createElement('canvas'); mc.width = tw; mc.height = th;
  const g2 = mc.getContext('2d');
  for (let y = 0; y < th; y++) for (let x = 0; x < tw; x++) {
    g2.fillStyle = key==='woods'?({F:'#204843',G:'#486653',p:'#8e805c',w:'#203f53','=':'#9d7655',M:'#5e7775',q:'#8ba395'}[get(x,y)]||'#35534a'):MINI_COL[get(x,y)]||'#63c74d';
    g2.fillRect(x, y, 1, 1);
  }
  for (const p of M.props) if (p.name === 'oak' || p.name === 'oak2' || p.name === 'pine' || p.name === 'willow') {
    g2.fillStyle = '#1a3e2e'; g2.fillRect(p.tx, p.ty - 1, 1, 2);
  }
  for (const p of M.props) if (p.name === 'blossom') { g2.fillStyle = '#f6757a'; g2.fillRect(p.tx, p.ty - 1, 1, 2); }
  M.mini = mc;
  const w = M.objects.ward;
  M.ward = w ? { x0: w.x0 * TS, y0: w.y0 * TS, x1: (w.x1 + 1) * TS, y1: (w.y1 + 1) * TS } : null;
  M.environment = buildEnvironment(M);
  return M;
}
const inWard = (x, y) => { const w = G.map.ward; return !!w && x > w.x0 && x < w.x1 && y > w.y0 && y < w.y1; };
function openGate(g) {
  const M = G.map; g.open = true; g.d = Object.assign({}, g.d, { a: 'open' });
  const [gw,gh]=g.d.solid || [1,1];
  for(let dy=0;dy<gh;dy++) for(let dx=0;dx<gw;dx++) {
    const x=g.tx-((gw-1)>>1)+dx,y=g.ty-(gh-1)+dy;
    if(x>=0&&y>=0&&x<M.tw&&y<M.th) M.solid[y*M.tw+x]=SOLID_CH.has(M.get(x,y))?1:0;
  }
  const gc = M.mini.getContext('2d'); gc.fillStyle = '#b86f50'; gc.fillRect(g.tx, g.ty, 1, 1);
  markSolidDirty();
}
function solidAt(px, py) {
  const M = G.map, tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= M.tw || ty >= M.th) return true;
  return M.solid[ty * M.tw + tx] === 1;
}
function footBlocked(x, y) { return solidAt(x - 3, y + 2) || solidAt(x + 3, y + 2) || solidAt(x - 3, y + 7) || solidAt(x + 3, y + 7); }
function freeSpot(x, y) {
  const M = G.map; x = clamp(x, 40, M.pw - 40); y = clamp(y, 40, M.ph - 40);
  if (!solidAt(x, y)) return { x, y };
  const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
  for (let r = 1; r < 14; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
    const xx = (tx + dx) * TS + 8, yy = (ty + dy) * TS + 8;
    if (!solidAt(xx, yy)) return { x: xx, y: yy };
  }
  return { x, y };
}
// Which walkable tiles connect to which: every non-solid tile carries the id of its 4-connected region, rebuilt on
// demand after solidity changes (a gate opens, the Ward seals). Spawning asks it whether a walker standing somewhere
// could reach the hero at all, so nothing appears in a fenced pocket or on the far bank.
function buildComps(M) {
  const N = M.tw * M.th, comp = M.comp && M.comp.length === N ? M.comp : new Int32Array(N), stack = [];
  comp.fill(-1);
  let id = 0;
  for (let i = 0; i < N; i++) {
    if (M.solid[i] || comp[i] >= 0) continue;
    comp[i] = id; stack.push(i);
    while (stack.length) {
      const j = stack.pop(), x = j % M.tw, y = (j / M.tw) | 0;
      if (x > 0 && !M.solid[j - 1] && comp[j - 1] < 0) { comp[j - 1] = id; stack.push(j - 1); }
      if (x < M.tw - 1 && !M.solid[j + 1] && comp[j + 1] < 0) { comp[j + 1] = id; stack.push(j + 1); }
      if (y > 0 && !M.solid[j - M.tw] && comp[j - M.tw] < 0) { comp[j - M.tw] = id; stack.push(j - M.tw); }
      if (y < M.th - 1 && !M.solid[j + M.tw] && comp[j + M.tw] < 0) { comp[j + M.tw] = id; stack.push(j + M.tw); }
    }
    id++;
  }
  M.comp = comp; M.compDirty = false;
  M.compSize = new Int32Array(id); for (let i = 0; i < N; i++) if (comp[i] >= 0) M.compSize[comp[i]]++;
}
// A walker stands on the point 3 px under its centre (update.js tests solidAt(x, y + 3)), so a spot is only free for
// it when THAT point is on open ground: freeSpot alone can hand back a centre whose foot is in the tile below.
// reachSpot is the nearest place a walker can stand that belongs to walkable region `comp` (any open ground when
// comp < 0 or nothing of it is near), so nothing is ever placed in a wall or in a walled-off pocket beside it.
function reachSpot(x, y, comp) {
  const M = G.map; x = clamp(x, 40, M.pw - 40); y = clamp(y, 40, M.ph - 40);
  const ok = c => c >= 0 && (comp < 0 || c === comp);
  if (ok(compAt(x, y + 3))) return { x, y };
  const tx = Math.floor(x / TS), ty = Math.floor((y + 3) / TS);
  for (let r = 1; r < 14; r++) {
    let best = null, bd = 1e9;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
      const xx = (tx + dx) * TS + 8, yy = (ty + dy) * TS + 8, dd = Math.hypot(xx - x, yy - y - 3);
      if (dd < bd && ok(compAt(xx, yy))) { best = { x: xx, y: yy - 3 }; bd = dd; }
    }
    if (best) return best;
  }
  return comp >= 0 ? reachSpot(x, y, -1) : { x, y };
}
// The walkable region a hand-placed group belongs to: the biggest one touching the tiles round its home, so a home
// tile that is itself a prop, or beside a fenced pocket, still means "the open ground here". A home set right inside
// a building or a clump of trees looks further out, ring by ring, until it finds ground.
function homeComp(x, y) {
  const M = G.map; let best = -1;
  for (let r = 2; r <= 8 && best < 0; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const c = compAt(x + dx * TS, y + dy * TS);
    if (c >= 0 && (best < 0 || M.compSize[c] > M.compSize[best])) best = c;
  }
  return best;
}
function markSolidDirty() { if (G && G.map) { G.map.compDirty = true; G.map.navRevision=(G.map.navRevision||0)+1; } }
function compAt(px, py) {   // region id of the tile under a point; -1 for solid or off the map
  const M = G.map, tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  if (tx < 0 || ty < 0 || tx >= M.tw || ty >= M.th) return -1;
  if (M.compDirty || !M.comp) buildComps(M);
  return M.comp[ty * M.tw + tx];
}
function clearWalk(x0, y0, x1, y1) {   // can a straight walker get from a to b without meeting a solid tile? (sampled every 6 px)
  const dx = x1 - x0, dy = y1 - y0, n = Math.ceil(Math.hypot(dx, dy) / 6);
  for (let i = 1; i < n; i++) { const t = i / n; if (solidAt(x0 + dx * t, y0 + dy * t)) return false; }
  return true;
}
// The same question for the way a walker really moves (one axis at a time, update.js): sampled every 4 px, and a
// step that changes tile on both axes at once needs both of the tiles it squeezes between open, so a route never
// threads the corner where two solid tiles touch diagonally (clearWalk says yes there, and the walker jams).
function walkClear(x0, y0, x1, y1) {
  const dx = x1 - x0, dy = y1 - y0, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
  let px = x0, py = y0;
  for (let i = 1; i <= n; i++) {
    const x = x0 + dx * i / n, y = y0 + dy * i / n;
    if (solidAt(x, y) || solidAt(x, py) || solidAt(px, y)) return false;
    px = x; py = y;
  }
  return true;
}
// The way to the hero on foot. A flood from the tile under the hero's feet gives every open tile within NAV.R tiles
// its walking distance (4-connected, the same rule as buildComps); it is redone when the hero changes tile, when
// solidity changes, and twice a second regardless. navDir turns it into a heading for one walker: straight at the
// hero when nothing is in the way, otherwise at the farthest tile down the route it can walk to in a straight line.
// null means "no route known" (in a wall, out of range, cut off): the caller keeps its own heading.
const NAV = { R: 40, S: 81, dist: new Int16Array(81 * 81), queue: new Int32Array(81 * 81), map: null, key: '', t: 0, ox: 0, oy: 0 };
function navField() {
  const M = G.map, p = G.player, { R, S, dist, queue } = NAV, hx = Math.floor(p.x / TS), hy = Math.floor((p.y + 3) / TS);
  const key = hx + ',' + hy + ',' + (M.navRevision || 0);
  if (NAV.map === M && NAV.key === key && Math.abs(G.time - NAV.t) < 0.5) return NAV;
  NAV.map = M; NAV.key = key; NAV.t = G.time; NAV.ox = hx - R; NAV.oy = hy - R;
  dist.fill(-1);
  const open = (lx, ly) => { const x = NAV.ox + lx, y = NAV.oy + ly; return lx >= 0 && ly >= 0 && lx < S && ly < S && x >= 0 && y >= 0 && x < M.tw && y < M.th && !M.solid[y * M.tw + x]; };
  if (!open(R, R)) return NAV;
  let head = 0, tail = 1; queue[0] = R * S + R; dist[R * S + R] = 0;
  while (head < tail) {
    const i = queue[head++], lx = i % S, ly = (i / S) | 0, d = dist[i] + 1;
    if (open(lx - 1, ly) && dist[i - 1] < 0) { dist[i - 1] = d; queue[tail++] = i - 1; }
    if (open(lx + 1, ly) && dist[i + 1] < 0) { dist[i + 1] = d; queue[tail++] = i + 1; }
    if (open(lx, ly - 1) && dist[i - S] < 0) { dist[i - S] = d; queue[tail++] = i - S; }
    if (open(lx, ly + 1) && dist[i + S] < 0) { dist[i + S] = d; queue[tail++] = i + S; }
  }
  return NAV;
}
const NAV4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function navDir(e) {
  const p = G.player, fx = e.x, fy = e.y + 3, gx = p.x, gy = p.y + 3;
  let tx = gx, ty = gy;
  if (!walkClear(fx, fy, gx, gy)) {
    const N = navField(), S = N.S, tw = G.map.tw;
    let lx = Math.floor(fx / TS) - N.ox, ly = Math.floor(fy / TS) - N.oy;
    if (lx < 0 || ly < 0 || lx >= S || ly >= S) return null;
    let d = N.dist[ly * S + lx];
    if (d <= 0) return null;
    const hl = Math.hypot(gx - fx, gy - fy) || 1, ux = (gx - fx) / hl, uy = (gy - fy) / hl;
    for (let step = 0; step < 10 && d > 0; step++) {
      let bx = -1, by = -1, bs = -9;
      for (const [ax, ay] of NAV4) {   // one tile nearer; of two equally near, the one more towards the hero
        const x = lx + ax, y = ly + ay;
        if (x < 0 || y < 0 || x >= S || y >= S || N.dist[y * S + x] !== d - 1) continue;
        // the first step keeps to the tile chosen last time while it still leads nearer: two ways round a rock are
        // often equally long, and a walker that re-chose every frame would dither in front of it
        const s = ax * ux + ay * uy + (!step && (N.oy + y) * tw + N.ox + x === e.navTo ? 4 : 0); if (s > bs) { bs = s; bx = x; by = y; }
      }
      if (bx < 0) break;
      const cx = (N.ox + bx) * TS + 8, cy = (N.oy + by) * TS + 8;
      if (!step) e.navTo = (N.oy + by) * tw + N.ox + bx;
      else if (!walkClear(fx, fy, cx, cy)) break;
      tx = cx; ty = cy; lx = bx; ly = by; d--;
    }
    if (tx === gx && ty === gy) return null;
  }
  const l = Math.hypot(tx - fx, ty - fy);
  return l < 0.5 ? null : { x: (tx - fx) / l, y: (ty - fy) / l };
}
function offScreen(x, y) {   // well outside anything the camera can show, so nothing the hero can see ever teleports
  const p = G.player, M = G.map, cx = clamp(p.x - W / 2, 0, M.pw - W), cy = clamp(p.y - H / 2 + 6, 0, M.ph - H);
  return x < cx - 24 || x > cx + W + 24 || y < cy - 80 || y > cy + H + 30;
}
