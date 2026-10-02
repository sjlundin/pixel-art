// Map entries adapt the game's existing flags; they never accept quests or advance the expedition.
const atlasTitle=s=>String(s||'').toLowerCase().replace(/\b\w/g,c=>c.toUpperCase());
function atlasWaypoint(M) {
  const o=M.key==='meadow'?{x:88,y:48}:M.objects.start;
  return {x:o.x*TS+8,y:o.y*TS+8};
}
function atlasKeeperVisible(k,M) {
  if(k.role==='woodsSide'&&k.node>=0)return !!M.errands?.[k.errand]?.started&&!M.errands[k.errand].found.includes(k.node);
  if(k.role==='rangerLodge')return M.campState==='restored'&&!['secured','rescued'].includes(M.lodgeState);
  return keeperVisible(k);
}
function atlasMap() {
  const key=worldAtlas.mode==='world'?worldAtlas.selected:atlas.region;
  // A saved, discovered region can be inspected without entering it or unlocking anything.
  if(G.maps[key])return G.maps[key];
  if(!META.waypoints[key]||!window.__REGIONS[key])return G.map;
  return atlas.previews[key]||(atlas.previews[key]=buildWorld(key));
}
function atlasEntriesFor(M,tab,details=false) {
  const markers=atlasMarkers(M),region=M.key,s=META.story,out=[];
  const find=id=>markers.find(m=>m.id===id);
  const keeper=role=>M.keepers.find(k=>k.role===role&&atlasKeeperVisible(k,M));
  const entry=(id,label,detail,target,related=[])=>{
    if(target)out.push({id,label,detail,target,related,region,color:tab==='quests'?ATLAS_COL.gold:ATLAS_COL.cyan});
  };
  if(tab==='waypoints') {
    if(find('alderTown'))entry('alderTown','Alder / Recipe grimoire',find('alderTown').detail,find('alderTown'));
    entry('waypoint',region==='meadow'?'Meadows Waypoint':'Woods Waypoint','Discovered on your first visit.',find('waypoint'));
    if(M.ward)entry('town','Maple Garden','Safe ground. Return here to bank rewards or fast travel.',{id:'town',x:88*TS+8,y:38*TS+8,kind:'camp',color:ATLAS_COL.cyan,label:'Maple Garden'});
    if(find('camp'))entry('camp',find('camp').label,find('camp').detail,find('camp'));
    for(const m of markers.filter(m=>m.id.startsWith('gate'))) {
      const gate=M.gates.find(g=>g.x===m.x&&g.y===m.y);
      if(gate&&!REGION_DEFS[gate.to]?.future)entry(m.id,atlasTitle(gate.label||'Connecting trail'),m.detail,m);
    }
    if(find('stone'))entry('stone',find('stone').label,find('stone').detail,find('stone'));
    if(details)for(const m of markers)if(!out.some(e=>e.target.x===m.x&&e.target.y===m.y))entry(m.id,atlasTitle(m.label),m.detail,m);
    return out;
  }
  const unlit=M.beacons.map((b,i)=>!b.lit?find('beacon'+i):null).filter(Boolean);
  const nearest=list=>list.slice().sort((a,b)=>M===G.map?Math.hypot(a.x-G.player.x,a.y-G.player.y)-Math.hypot(b.x-G.player.x,b.y-G.player.y):0)[0];
  if(region==='meadow') {
    if(s.gatewayReward&&!s.alderGrimoire)entry('grimoire','Alder\'s Grimoire',gatewayDetail(),keeper('alderTown'));
    if(!s.morrel) {
      const tam=keeper('gateLead'),morrel=keeper('morrel');
      if(!s.gateLead&&!s.errand&&!s.beacons)entry('morrel','Find Morrel','Talk to Tam by the south gate.',tam);
      else if(!s.errand||s.beacons||!unlit.length)entry('morrel','Find Morrel',s.beacons?'Return to Morrel at Windmill Farm.':'Speak to Morrel at Windmill Farm.',morrel);
      else entry('morrel','Light the Beacons',`Light the remaining beacons (${M.beacons.filter(b=>b.lit).length}/${M.beacons.length}).`,nearest(unlit),unlit);
    } else if(!heroOpen('violet')) {
      const target=!s.bossLead?keeper('morrelTown'):keeper('violetRescue')||find('stone');
      entry('violet','Bring Violet Home',!s.bossLead?'Speak to Morrel by the fountain.':s.rescue?'Help Violet defeat the King.':'Find Violet at Kingshill.',target);
    } else if(!s.gatewayReward) {
      entry('gateway','The Covenant Candle',gatewayDetail(),s.gatewayPowered?M.props.find(p=>p.name==='vault'):s.gatewayLead||G.heroKey==='violet'?keeper('grandWizard'):M.keepers.find(k=>k.hero==='violet'));
    } else if(!s.woodsLead) {
      entry('woods','Beyond the Fallen Oak','Speak to Violet in the town square.',M.keepers.find(k=>k.hero==='violet'));
    } else entry('woods','Beyond the Fallen Oak','Follow the western trail into Whispering Woods.',markers.find(m=>m.id.startsWith('gate')&&m.kind==='passage'));
    if(s.bookRecovered&&!s.bookHandedIn)entry('book','The Lost Book','Return the recovered book to Elwin.',M.keepers.find(k=>k.menu==='unlocks'));
  } else if(region==='woods') {
    const camp=find('camp'),lodge=find('rangerLodge');
    if(M.campState!=='restored'||!META.camps.lanternrest)entry('lanternrest','Restore Lanternrest',
      M.campState==='fighting'?`Clear the camp: ${M.campKills}/6 briarlings.`:M.campState==='cleared'?'Return to the waystone and restore its light.':M.campState==='restored'?'Return home to secure the restored camp. A banked Woods clear also unlocks this start.':'Examine the overgrown waystone.',camp);
    if(M.campState==='restored'&&M.lodgeState!=='secured')entry('fern','The Ranger Journal',
      M.lodgeState==='rescued'?'Bring the Ranger Journal home from Lanternrest to unlock Fern.':M.lodgeState==='fighting'?`Defend the lodge: ${M.lodgeKills}/5 attackers.`:M.lodgeState==='cleared'?'Collect the Ranger Journal at the lodge.':'Examine the Ranger Journal at the Old Ranger Lodge.',M.lodgeState==='rescued'?camp:lodge);
    if((s.bookLead||G.carriedBook)&&!s.bookHandedIn&&!s.bookRecovered)entry('book','The Lost Book',
      G.carriedBook?'Return home at Lanternrest with the book.':M.runegate?.open?'Recover the book from the Root Archive.':`Light the Woods beacons (${M.beacons.filter(b=>b.lit).length}/${M.beacons.length}).`,
      G.carriedBook?camp:M.runegate?.open?find('lostBook'):nearest(unlit),G.carriedBook||M.runegate?.open?[]:unlit);
    for(const [id,e] of Object.entries(M.errands||{})) {
      if(e.done)continue;
      const giver=M.keepers.find(k=>k.errand===id&&k.node<0);
      const nodes=M.keepers.filter(k=>k.errand===id&&k.node>=0&&!e.found.includes(k.node));
      entry('errand:'+id,id==='tools'?'The Scattered Toolkit':'Lanterns on the Water',
        !e.started?(id==='tools'?'Speak to Rowan.':'Visit Mirror Spring.'):e.found.length===3?'Return to finish the errand.':`${e.found.length}/3 ${id==='tools'?'tools recovered':'lanterns lit'}.`,
        !e.started||e.found.length===3?giver:nearest(nodes),e.started?nodes:[]);
    }
  }
  return out;
}
function atlasEntries() {
  if(worldAtlas.mode==='local')return atlasEntriesFor(atlasMap(),worldAtlas.tab,atlas.details);
  if(worldAtlas.tab==='quests')return REGION_DEFS[worldAtlas.selected]?.future||!META.waypoints[worldAtlas.selected]?[]:atlasEntriesFor(atlasMap(),'quests');
  return Object.entries(REGION_DEFS).filter(([,def])=>!def.interior).map(([region,def])=>({
    id:region,region,label:atlasTitle(def.name),disabled:def.future||!META.waypoints[region],
    detail:def.future?'This trail is not open yet.':META.waypoints[region]?'Waypoint discovered.':'Visit this region on foot to discover its waypoint.',
    color:META.waypoints[region]?ATLAS_COL.cyan:ATLAS_COL.muted,
    target:!def.future&&META.waypoints[region]?atlasWaypoint(G.maps[region]||{key:region,objects:window.__REGIONS[region].objects}):null
  }));
}
function atlasSelected() {
  const entries=atlasEntries();
  const id=worldAtlas.mode==='world'&&worldAtlas.tab==='waypoints'?worldAtlas.selected:atlas.selected;
  return entries.find(e=>e.id===id)||entries[0]||null;
}
function atlasSelect(entry,center=true) {
  if(worldAtlas.mode==='world'&&worldAtlas.tab==='waypoints')worldAtlas.selected=entry.region;
  else atlas.selected=entry.id;
  const i=atlasEntries().findIndex(e=>e.id===entry.id);atlas.page=Math.max(0,Math.floor(i/4));
  if(center&&worldAtlas.mode==='local'&&entry.target){atlasPrepare();atlas.x=entry.target.x;atlas.y=entry.target.y;}
}

function atlasMarkers(M=atlasMap()) {
  const R=G.reg[M.key],s=META.story,a=[];
  const add=(id,x,y,label,kind,color,detail)=>a.push({id,x,y,label,kind,color,detail});
  const prop=(p,id,label,kind,color,detail)=>{if(p)add(id,p.x,p.y,label,kind,color,detail);};
  const o=M.objects;
  const alder=M.keepers.find(k=>k.role==='alderTown'&&atlasKeeperVisible(k,M));
  if(alder)prop(alder,'alderTown','Alder / Recipe grimoire','keeper',ATLAS_COL.gold,s.alderGrimoire?'Alder lives east of the town fountain. Visit to read your special weapon recipes, or press C.':gatewayDetail());
  const wp=atlasWaypoint(M);
  add('waypoint',wp.x,wp.y,'Zone waypoint','stone',ATLAS_COL.cyan,'Unlocked on first entry and saved permanently. Open the world map from Maple Garden to fast travel here.');
  if(M.key==='woods' && !META.story.bookHandedIn && !META.story.bookRecovered && !G.carriedBook && META.story.bookLead){
    const v=M.props.find(p=>p.name==='vault');
    prop(v,'lostBook','The lost book','chest',ATLAS_COL.cyan,M.runegate?.open?'The Archive is open. Recover the book from its chest and return safely to Elwin.':'Light the three Woods beacons to open the Root Archive. The lost book waits inside.');
  }
  for(const [i,k] of M.keepers.entries())if(k.role==='woodsSide'&&atlasKeeperVisible(k,M)) {
    const e=M.errands[k.errand];
    add('woodlandErrand'+i,k.x,k.y,k.node<0?k.who:k.who,'camp',e.done?ATLAS_COL.cyan:ATLAS_COL.gold,k.node>=0?'Optional errand. Visit this marked place and press Enter.':e.done?'Errand finished. Return home to preserve it.':`Optional: ${e.found.length}/3 ${k.errand==='tools'?'tools recovered':'lanterns lit'}. Visit to learn more.`);
  }
  if(o.ranger_lodge)add('rangerLodge',o.ranger_lodge.x*TS+8,o.ranger_lodge.y*TS+8,'Old Ranger Lodge','camp',ATLAS_COL.gold,M.lodgeState==='secured'?'Fern is available as your guide.':M.lodgeState==='rescued'?'Journal recovered. Return east to Lanternrest and choose home to unlock Fern.':M.lodgeState==='fighting'?`Defend the clearing: ${M.lodgeKills}/5 attackers defeated.`:'Across the bridge west of Lanternrest. Restore the camp, then examine the Ranger Journal at the lodge.');
  if(o.great_gate)add('castle',o.great_gate.x*TS+8,o.great_gate.y*TS+8,'Castle Lumen','lock',ATLAS_COL.gold,'The Great Gate is sealed. The castle overlooks the garden.');
  for(const [i,b] of M.beacons.entries())prop(b,'beacon'+i,'Beacon '+(i+1),'beacon',b.lit?ATLAS_COL.gold:ATLAS_COL.pale,b.lit?'Lit. Its flame counts toward opening the vault.':'Unlit. Walk close to kindle this beacon. Light every beacon to open the vault.');
  prop(M.stone,'stone',M.key==='woods'?'The Hollow Oak':'Kingshill','stone',R.state==='cleared'?ATLAS_COL.cyan:ATLAS_COL.red,R.state==='cleared'?'Cleared. Return to the waystone to go home.':R.state==='awake'?'The guardian is awake. Defeat it to open the way home.':M.key==='woods'&&M.campState!=='restored'?'Restore Lanternrest before challenging the Hollow Oak.':M.key==='meadow'&&!meadowBossReady()?'Talk to Morrel in town, then help Violet here to awaken the King.':'Approach the waystone to awaken this region’s guardian.');
  prop(M.camp,'camp',M.key==='woods'?'Lanternrest':'Ford Camp','camp',M.key==='woods'||META.camps.ford?'#feae34':ATLAS_COL.pale,M.key==='woods'?(M.campState==='restored'?(META.camps.lanternrest?'Secured starting point. Return here to bank rewards.':'Restored this run. Return home here to secure a new starting point.'):'Clear six briarlings, then restore this waystone to open a way home.'):META.camps.ford?'Camp lit. Available as a starting point on future runs.':'An unlit camp by the river. Visit it to unlock a new starting point.');
  for(const p of M.props)if(p.name==='chest'||p.name==='vault')prop(p,'treasure'+p.tx+','+p.ty,p.name==='vault'?'The Vault':M.key==='woods'?'Spore Garden chest':p.tx<88?'Farm chest':'Orchard chest','chest',p.taken?'#8b9bb4':ATLAS_COL.gold,p.taken?'Already collected this run.':p.name==='vault'?(M.key==='meadow'&&!s.gatewayReward&&(!META.gatewayLegacy||gatewayAvailable())?'The Wizard\'s chest. Violet must kindle the gateway with the Covenant Candle to unlock its Duplicator.':M.runegate?.open?'The vault is open. Treasure awaits.':'Sealed. Light all '+M.beacons.length+' beacons to open the entrance.'):'An unopened treasure chest.');
  for(const p of M.gates)prop(p,'gate'+p.tx,p.label||'Region gate',p.open?'passage':'gate',p.open?ATLAS_COL.green:ATLAS_COL.red,(p.open?'Open. ':'Closed. ')+(REGION_DEFS[p.to]?.name||'Another region')+' lies beyond.'+(REGION_DEFS[p.to]?.future?' This region is not built yet.':''));
  if(o.spring)add('spring',o.spring.x*TS+8,o.spring.y*TS+8,'Fairy Spring','spring',ATLAS_COL.cyan,'Light the farm beacon to awaken the spring. Restores all hearts once per run. This blessing is optional.');
  const names={hall:'Heroes',shrine:'Blessings',unlocks:'Spells',records:'Tea House',bestiary:'Notice Board',setout:'South Gate',errand:'Grand Wizard Alder'};
  for(const [i,k] of M.keepers.entries())if(atlasKeeperVisible(k,M)&&k.role!=='alderTown'&&k.role!=='spring'&&k.role!=='lanternrest'&&k.role!=='rangerLodge'&&k.role!=='woodsSide')add('keeper'+i,k.x,k.y,k.role==='gateLead'?'Tam / First quest':k.role==='morrel'?'Morrel':k.role==='morrelTown'?'Morrel / Fountain':k.hero||k.role==='violetRescue'?k.who:names[k.menu]||(k.shop==='smithy'?'Forge':k.shop==='apothecary'?'Herbs':'Market'),'keeper','#feae34',k.role==='gateLead'?'Morrel is missing. Talk to Tam, then find Windmill Farm west of town.':k.role==='morrel'?'Light all three beacons and return to Morrel. He will join you in town.':k.role==='violetRescue'?'Talk to Violet here and help her defeat the King.':k.role==='morrelTown'?'Violet protected Morrel during his escape. Talk to him by the fountain for her location.':k.hero?'Talk to '+k.who+' to play as this hero.':k.shop==='apothecary'&&!apothecaryOpen()?apothecaryNote():k.who+' / '+k.title+'. Visit this keeper in the Maple Garden.');
  for(const [i,e] of (M===G.map?G.enemies:M.entities?.enemies||[]).filter(e=>e.boss||e.lodgeCaptain&&!e.dead).entries())add('boss'+i,e.x,e.y,e.lodgeCaptain?'Briar Captain':ETYPES[e.type].title||'Boss','boss',ATLAS_COL.red,e.lodgeCaptain?'Lodge encounter leader. Defeat all five attackers, then collect the Ranger Journal.':'An active region guardian.');
  return a;
}
