// ---------------------------------------------------------------- props
// s / a = sprite and anim. anchor: 'base' stands the sprite on the bottom of its tile, 'tile'
// centres it. shadow = multiplier on the shared shadow sprite, 0 for anything with its own plinth.
// solid = [w, h] in tiles blocked, measured from the anchor tile.
const PROPS = {
  stone_rail: {s:'mw_stone_rail',a:'idle',anchor:'base',solid:[15,1]},
  timber_rail: {s:'mw_timber_rail',a:'idle',anchor:'base',solid:[13,1]},
  vault_pier: {s:'mw_ground',a:'forest',anchor:'tile',solid:[1,1],hidden:true},
  palace: {s:'mw_palace',a:'idle',anchor:'base',shadow:0},
  cloister: {s:'mw_cloister',a:'idle',anchor:'base',shadow:0},
  reed: {s:'lumenwild_details',a:'reeds',anchor:'tile',shadow:0},
  lily: {s:'lumenwild_details',a:'water_lily',anchor:'tile',shadow:0},
  flowers: {s:'lumenwild_details',a:'wildflowers',anchor:'tile',shadow:0},
  petals: {s:'lumenwild_details',a:'fallen_petals',anchor:'tile',shadow:0},
  fern: {s:'lw_props',a:'fern',anchor:'tile',shadow:0},
  pumpkin: {s:'lw_props',a:'pumpkin',anchor:'tile',shadow:0},
  _canopy: {s:'mw_canopy',a:'shade',anchor:'base',shadow:0},
  _wheat: {s:'lw_props',a:'wheat',anchor:'tile',shadow:0},
  oak: { s: 'tree', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  oak2: { s: 'tree_oak2', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  willow: { s: 'tree_willow', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  blossom: { s: 'tree_blossom', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  pine: { s: 'tree_pine', a: 'tree', anchor: 'base', shadow: 2, solid: [1, 1] },
  bush: { s: 'tiles', a: 'bush', anchor: 'tile', shadow: 1 },
  rock: { s: 'tiles', a: 'rock', anchor: 'tile', shadow: 1, solid: [1, 1] },
  sign: { s: 'tiles', a: 'sign', anchor: 'tile', shadow: 0.8 },
  menhir: { s: 'mw_ring_stone', a: 'idle', anchor: 'base', shadow: 1.2, solid: [1, 1] },
  lamp: { s: 'lamp_post', a: 'glow', anchor: 'base', shadow: 1 },
  well: { s: 'well', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1] },
  haystack: { s: 'tiles_village', a: 'hay_bale', anchor: 'tile', shadow: 1.2 },
  cart: { s: 'cart', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1] },
  fountain: { s: 'mw_court_fountain', a: 'idle', anchor: 'base', shadow: 0, solid: [3, 1] },
  statue: { s: 'tiles_village', a: 'dummy', anchor: 'tile', shadow: 1, solid: [1, 1] },
  barrel: { s: 'tiles_village', a: 'barrel', anchor: 'tile', shadow: 0.8 },
  crate: { s: 'tiles_village', a: 'crate', anchor: 'tile', shadow: 0.8 },
  sack: { s: 'tiles_village', a: 'sack', anchor: 'tile', shadow: 0.8 },
  anvil: { s: 'tiles_village', a: 'anvil', anchor: 'tile', shadow: 0.8 },
  bench: { s: 'tiles_village', a: 'bench', anchor: 'tile', shadow: 0.8 },
  duck: { s: 'chicken', a: 'idle', anchor: 'tile', shadow: 0.6 },
  board: { s: 'tiles_village', a: 'notice_board', anchor: 'tile', shadow: 1, menu: 'bestiary', who: 'NOTICE BOARD', title: 'BESTIARY', line: 'Every beast the realm has met is pinned here. Hit them with everything you have and learn what they fear.' },
  waystone: { s: 'mw_elder_waystone', a: 'glow', anchor: 'base', shadow: 1.2 },
  crypt_entrance: { s: 'crypt_entrance', a: 'idle', anchor: 'base', shadow: 0 },
  beacon: { s: 'beacon', a: 'unlit', anchor: 'base', scale: 2, shadow: 1.6 },
  campfire: { s: 'beacon', a: 'lit', anchor: 'tile', shadow: 1.2 },
  vault: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  chest: { s: 'chest', a: 'closed', anchor: 'tile', shadow: 1.2 },
  runegate: { s: 'mw_vault_arch', a: 'closed', anchor: 'base', shadow: 0, solid: [3, 1] },
  gate: { s: 'mw_trail_gate', a: 'closed', anchor: 'base', shadow: 0, solid: [1, 1] },
  house: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2] },
  barn: { s: 'farm_barn', a: 'open', anchor: 'base', shadow: 0, solid: [5, 2] },
  windmill: { s: 'mw_great_windmill', a: 'spin', anchor: 'base', shadow: 0, solid: [2, 2] },
  hero_hall: { s: 'hero_hall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_greta', who: 'GRETA', menu: 'hall', title: 'HALL OF HEROES', line: 'Pick your champion. Each hero grows on their own: clear a region with one and they learn a new trick.' },
  smithy: { s: 'smithy', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_brann', who: 'BRANN', menu: 'shop', shop: 'smithy', title: 'THE SMITHY', line: 'Tempered steel for your next run. It will not last past one, mind.' },
  tavern: { s: 'tavern', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_marta', who: 'MARTA', menu: 'records', title: 'THE TAVERN', line: 'Sit down, hero. Every death is a story here, and the realm loves a story.' },
  apothecary: { s: 'apothecary', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_morrel', who: 'MORREL', menu: 'shop', shop: 'apothecary', title: 'THE APOTHECARY', line: 'Brews and tonics! One dose lasts one run. Do not drink two.' },
  library: { s: 'library', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2], npc: 'npc_elwin', who: 'ELWIN THE WIZARD', menu: 'unlocks', title: 'MOONLEAF SPELL PAVILION', line: 'Thunder, enchanted orbs and ancient spellbooks. Bring acorns, apprentice, and I will teach you their magic.' },
  shrine: { s: 'mw_village_shrine', a: 'idle', anchor: 'base', shadow: 0, solid: [3, 2], npc: 'npc_sera', who: 'SERA', menu: 'shrine', title: 'SHRINE OF THE MEADOW', line: 'Offer acorns and grow stronger. The meadow deepens each blessing only for those who have charted its regions.' },
  market_stall: { s: 'market_stall', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 1], npc: 'npc_ollo', who: 'OLLO', menu: 'talk', title: 'THE MARKET STALL', line: 'Acorns fall from beasts, from coins, from every minute you last and from every quest you finish. Bring me stories.' },
  castle_wall: { s: 'castle_wall', a: 'plain', anchor: 'base', shadow: 0 },
  castle_tower: { s: 'castle_tower', a: 'idle', anchor: 'base', shadow: 0 },
  castle_gate: { s: 'castle_gate', a: 'sealed', anchor: 'base', shadow: 0 },
  castle_keep: { s: 'castle_keep', a: 'idle', anchor: 'base', shadow: 0 },
  castle_spire: { s: 'castle_spire', a: 'idle', anchor: 'base', shadow: 0 },
  castle_bastion: { s: 'castle_bastion', a: 'idle', anchor: 'base', shadow: 0 },
  town_gate: { s: 'mw_arrival_gate', a: 'open', anchor: 'base', shadow: 0, menu: 'setout', who: 'THE TOWN GATE',
    title: 'SET OUT', line: 'South lies Willow Meadows. Once you have lit a camp or cleared the stones you may start from there instead.' },
  waterfall: { s: 'waterfall', a: 'flow', anchor: 'base', shadow: 0 },
};
// Keep service IDs and save data stable while giving each place its own architecture.
const GARDEN_BUILDINGS={hero_hall:'dojo',smithy:'forge',tavern:'tea_house',apothecary:'herbs',library:'wizard_house',market_stall:'market'};
for(const [name,art] of Object.entries(GARDEN_BUILDINGS)) Object.assign(PROPS[name],{s:'zen_'+art,a:'idle',solid:[name==='hero_hall'||name==='tavern'?5:3,2]});
for(const d of Object.values(PROPS)) if(d.npc) d.npc=d.npc.replace('npc_','garden_');
Object.assign(PROPS.hero_hall,{menu:'talk',title:'THE GARDEN DOJO',who:'GRETA THE CAPTAIN',line:'Your companions gather in the town square. Talk to the hero you want to play.'});
Object.assign(PROPS.smithy,{who:'BRANN THE SMITH',line:'Blades and supplies for your next run. My axe and bomb blueprints unlock weapons permanently.'});
Object.assign(PROPS.tavern,{title:'MAPLE TEA HOUSE',who:'MARTA THE HOST'});
Object.assign(PROPS.apothecary,{who:'MORREL'});
for(const name of ['lantern','bridge_deck','bridge_rail','torii','pine','maple','cherry','bamboo','stone','koi']) {
  PROPS['zen_'+name]={s:'zen_'+name,a:'idle',anchor:name==='koi'?'tile':'base',shadow:0};
  if(['pine','maple','cherry','bamboo','stone'].includes(name)) PROPS['zen_'+name].solid=[1,1];
  if(name==='bridge_rail') PROPS['zen_'+name].solid=[7,1];
}
PROPS.zen_foot={s:'zen_stone',a:'idle',anchor:'base',shadow:0,solid:[1,1],hidden:true};
const GARDEN_SERVICES={hero_hall:['heroes','HEROES'],smithy:['forge','WEAPONS & SUPPLIES'],tavern:['tea','TEA HOUSE & RECORDS'],apothecary:['herbs','POTIONS'],library:['spells','SPELLS'],shrine:['blessings','BLESSINGS'],market_stall:['market','MARKET']};
for(const [building,[symbol,label]] of Object.entries(GARDEN_SERVICES)) {
  PROPS[building].service=label;
  PROPS['zen_sign_'+symbol]={s:'zen_service_sign',a:symbol,anchor:'base',shadow:0};
}
// Farm art is addressable by sheet or sheet__tag, matching its portable catalog.
// Low crops, supplies and ambient animals remain non-solid. Gate art is decorative.
const FARM_SOLID={farm_barn:[5,2],farm_granary:[2,1],farm_drying_shed:[3,1],farm_grain_wagon:[2,1],
  farm_hayrick:[1,1],farm_cider_press:[1,1],farm_flour_bench:[2,1],farm_tool_rack:[1,1],
  farm_henhouse:[1,1],farm_dovecote:[1,1],farm_grindstone:[1,1],farm_water_pump:[2,1]};
for(const m of A.manifest.filter(m=>m.name.startsWith('farm_'))) {
  for(const a of m.anims) {
    const d={s:m.name,a:a.name,anchor:m.kind==='tileset'?'tile':'base',shadow:0};
    if(FARM_SOLID[m.name])d.solid=FARM_SOLID[m.name];
    PROPS[m.name+'__'+a.name]=d;
    if(a===m.anims[0])PROPS[m.name]=d;
  }
}
for(const m of A.manifest.filter(m=>['life_plants','life_trees'].includes(m.name)))for(const a of m.anims)
  PROPS[m.name+'__'+a.name]={s:m.name,a:a.name,anchor:'base',shadow:m.name==='life_trees'?1.2:0};
const MINI_COL = {
  G: '#63c74d', ',': '#7bd15b', "'": '#3e8948', o: '#8ccd78', p: '#e4a672', c: '#8b9bb4',
  q: '#c0cbdc', S: '#c0cbdc', w: '#124e89', '~': '#0099db', '=': '#b86f50', X: '#5a6988',
  '#': '#3a4466', M: '#c0cbdc', h: '#265c42', f: '#fee761', d: '#743f39', R: '#8b9bb4',
  s: '#f5cba0', F: '#1a3e2e',
};

for(const m of A.manifest.filter(m=>m.name.startsWith('ww_')))for(const a of m.anims){
  const d={s:m.name,a:a.name,anchor:m.kind==='tileset'?'tile':'base',shadow:0};
  const solids={ww_ranger_lodge:[5,2],ww_woodcutter_lodge:[5,2],ww_hollow_oak:[7,2],ww_tall_oak:[1,1],ww_trees:[1,1],ww_mirror_spring:[3,1],ww_log_stack:[2,1],ww_axe_block:[1,1],ww_supply_cart:[2,1],ww_sawhorse:[2,1]};
  if(solids[m.name])d.solid=solids[m.name];PROPS[m.name+'__'+a.name]=d;if(a===m.anims[0])PROPS[m.name]=d;
}
PROPS.ww_bridge_rail={s:'ww_construction',a:'rail_n',anchor:'base',shadow:0,solid:[1,1]};
function woodsGround(ch,get,x,y){
  if(ch==='w'){const mask=[[0,-1,1],[1,0,2],[0,1,4],[-1,0,8]].reduce((m,[dx,dy,b])=>m|(get(x+dx,y+dy)!=='w'?b:0),0);return [13,tframe('ww_stream','shore_'+String(mask).padStart(2,'0'))];}
  if(ch==='=')return [14,tframe('ww_construction','deck')];
  if(ch==='M')return [14,tframe('ww_construction','stone_face')];
  return [12,tframe('ww_ground',ch==='F'?'root_soil':ch==='p'?'path_fill':ch==='q'||ch==='M'?'old_paving':hash(x,y,321)<.025?'moss':'clearing')];
}
