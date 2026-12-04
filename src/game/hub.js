// ------------------------------------------------------------ the Ward's keepers and their menus
// The Outer Ward is part of the world, so there is no separate hub screen any more. Keepers stand
// in front of their doors; walking up and pressing Enter opens the same menus the old hub had,
// drawn over a paused game.
const HUB = { menu: null, near: null, t: 0 };
function apothecaryOpen() { return !!META.story.morrel && heroOpen('violet'); }
function apothecaryNote() {
  return !META.story.morrel ? 'Gone to Windmill Farm to tend the beacons. Find me beside the farm beacon, southwest of town. - Morrel' : 'Closed until Violet is safe. Meet me by the town fountain; she needs our help at Kingshill. - Morrel';
}
function keeperVisible(k) {
  if(k.role==='grandWizard')return gatewayAvailable()&&!META.story.gatewayReward;
  if(k.role==='alderTown')return !!META.story.gatewayReward;
  if(k.role==='woodsSide'&&k.node>=0) return !!G.map.errands?.[k.errand]?.started&&!G.map.errands[k.errand].found.includes(k.node);
  if(k.role==='rangerLodge') return G.map.campState==='restored' && !['secured','rescued'].includes(G.map.lodgeState);
  if(k.role==='gateLead') return !META.story.morrel;
  if(k.role==='morrel') return !META.story.morrel;
  if(k.role==='morrelTown') return !!META.story.morrel&&!apothecaryOpen();
  if(k.role==='violetRescue') return !!META.story.morrel&&!!META.story.bossLead&&!heroOpen('violet');
  if(k.role==='townHero') return (k.hero!=='violet'||!!META.story.morrel)&&heroOpen(k.hero)&&META.hero!==k.hero;
  return true;
}
function syncWoodsErrands(M) {
  const errands=M.errands;if(!errands)return;
  const data=M.objects.woods_errands;
  M.props=M.props.filter(p=>!p.name.startsWith('ww_lost_tools')||!data.tools.nodes.some(([x,y],i)=>p.tx===x&&p.ty===y&&errands.tools.found.includes(i)));
  for(const p of M.props)if(p.name==='ww_spring_lantern') {
    const i=data.lanterns.nodes.findIndex(([x,y])=>p.tx===x&&p.ty===y);
    p.d={...p.d,a:errands.lanterns.found.includes(i)?'lit':'unlit'};
  }
  if(typeof atlas!=='undefined')atlas.map=null;
}
function meadowBossReady() { return !!META.story.morrel && ((!!META.story.bossLead && !!META.story.rescue) || heroOpen('violet')); }
function hallHeroes(m) { return m.t.hero ? [m.t.hero] : [...HERO_ORDER,null]; }
function farmBeaconLit() { return !!G.maps.meadow?.beacons.find(b=>b.tx===43&&b.ty===60)?.lit; }
function worldObjective() {
  if(G.map?.rooms)return cryptObjective();
  if(SLICE){const o=fieldObjective();if(o)return o;}
  if(G.regionKey==='meadow'&&META.story.gatewayReward&&!META.story.alderGrimoire)return 'MEET ALDER EAST OF THE TOWN FOUNTAIN - A GRIMOIRE GIFT - M: MAP';
  if(G.regionKey==='meadow'&&gatewayAvailable()&&!META.story.gatewayReward)return gatewayActive()?'KEEP THE COVENANT CANDLE ALIVE - STAY INSIDE THE RUNES':META.story.gatewayPowered?'GATEWAY KINDLED - OPEN THE CHEST IN FRONT OF THE ARCH':META.story.gatewayLead?'VIOLET: MEET ALDER AT THE SOUTHEAST GATEWAY - M: MAP':'TALK TO VIOLET - A FLAME BEFORE THE WOODS';
  if(!canAdventure())return META.journey.owned?'TALK TO TAM BESIDE THE SOUTH GATE':'FETCH YOUR MAP FROM TAM BY THE SOUTH GATE';
  if(G.carriedBook&&!META.story.bookRecovered)return 'LOST BOOK RECOVERED - RETURN HOME AT LANTERNREST';
  if(G.regionKey==='meadow'&&!G.begun&&META.story.bookRecovered&&!META.story.bookHandedIn)return 'BRING THE LOST BOOK TO ELWIN AT THE SPELL PAVILION';
  if(HUB.near?.role==='woodsSide') {
    const k=HUB.near,e=G.map.errands[k.errand];
    if(!e.done)return `OPTIONAL: ${k.errand==='tools'?'ROWAN\'S TOOLKIT':'SPRING LANTERNS'} ${e.found.length}/3 - ENTER`;
  }
  if(G.regionKey==='woods') {
    const state=G.map.campState;
    if(state==='idle')return HUB.near?.role==='lanternrest'?'EXAMINE THE OVERGROWN WAYSTONE':'FIND LANTERNREST - WEST OF THE FALLEN OAK - M: MAP';
    if(state==='fighting')return `CLEAR LANTERNREST: ${G.map.campKills}/6 BRIARLINGS`;
    if(state==='cleared')return 'RETURN TO LANTERNREST AND RESTORE THE WAYSTONE';
    if(!META.camps.lanternrest)return 'LANTERNREST RESTORED - RETURN HOME TO SECURE THE ROUTE';
    if(G.map.lodgeState==='idle')return 'FIND THE RANGER JOURNAL - CROSS THE WEST BRIDGE TO THE LODGE';
    if(G.map.lodgeState==='fighting')return `DEFEND THE LODGE: ${G.map.lodgeKills}/5 - DEFEAT THE BRIAR CAPTAIN`;
    if(G.map.lodgeState==='cleared')return 'THE LODGE IS SAFE - COLLECT THE RANGER JOURNAL';
    if(G.map.lodgeState==='rescued')return 'BRING THE RANGER JOURNAL HOME - RETURN TO LANTERNREST';
    if(META.story.bookLead&&!META.story.bookRecovered&&!META.story.bookHandedIn)return G.map.runegate?.open?'THE ROOT ARCHIVE IS OPEN - FIND THE LOST BOOK - M: MAP':'FIND THE LOST BOOK - LIGHT THE THREE WOODS BEACONS - M: MAP';
    if(curReg().state==='cleared')return 'WOODS CLEARED - RETURN HOME AT EITHER WAYSTONE';
    return 'SEEK THE HOLLOW OAK - OPTIONAL: BEACONS AND SPORE GARDEN';
  }
  if(G.regionKey==='meadow') {
    const s=META.story;
    if(!s.morrel&&!s.errand&&!s.beacons)return !G.begun&&!s.gateLead?'TALK TO TAM BESIDE THE SOUTH GATE':'FIND MORREL AT WINDMILL FARM - M: MAP';
    if(!s.morrel) return s.beacons?'QUEST 1: RETURN TO MORREL AT WINDMILL FARM':`QUEST 1: LIGHT THE BEACONS ${curReg().beacons}/${G.map.beacons.length} - M: MAP`;
    if(!heroOpen('violet')) return !s.bossLead?'TALK TO MORREL BY THE TOWN FOUNTAIN':!s.rescue?'QUEST 2: FIND VIOLET AT KINGSHILL - M: MAP':'QUEST 2: HELP VIOLET DEFEAT THE KING';
  }
  if(G.regionKey==='meadow'&&!G.begun&&regionClears('woods')&&!META.story.bookLead&&!META.story.bookHandedIn)return 'ELWIN HAS NEWS OF A LOST BOOK - VISIT THE SPELL PAVILION';
  if(G.regionKey==='meadow'&&heroOpen('violet'))return !META.story.woodsLead?'TALK TO VIOLET IN THE TOWN SQUARE':!G.begun?'FOLLOW THE WESTERN TRAIL TO THE WOODS - M: WORLD MAP':'TAKE THE WESTERN GATE TO THE WOODS - M: MAP';
  const M=G.map, vault=M.props.find(p=>p.name==='vault');
  return vault?.taken?'VAULT CLAIMED - SEEK THE GUARDIAN - M: MAP':M.runegate?.open?'VAULT OPEN - CLAIM YOUR TREASURE - M: MAP':`BEACONS ${curReg().beacons}/${M.beacons.length} - LIGHT ALL TO OPEN THE VAULT`;
}
function openKeeper(t) {
  if(!keeperVisible(t)) return;
  t=gatewayKeeper(t);
  if(t.menu==='setout'){HUB.menu=null;if(!canAdventure()){banner(journeyReminder(),'#fee761');return;}openWorldMap();return;}
  if(t.role==='gateLead'&&!META.journey.owned)t={...t,title:'A MAP AND A MISSING FRIEND',line:'Morrel went out for herbs and never came back. I am worried about him.'};
  if(t.role==='morrelTown'&&heroOpen('violet'))t={...t,title:'OUR GROWING TOWN',line:'Violet is home! Our friends are gathering in the town square.'};
  if(t.menu==='unlocks')t={...t,line:META.story.bookHandedIn?'The book is yours now. Keep it close on your travels.':META.story.bookRecovered?'You found it! Set it here, where the roots cannot reach.':bookQuestItem()?'A book vanished into the roots long ago. If you find it, bring it home.':'Thunder and enchanted orbs. There is old magic in these woods.'};
  if(t.role==='woodsSide'&&t.node<0) {
    const e=G.map.errands[t.errand];
    t={...t,npc:t.errand==='tools'?'ww_woodcutter':undefined,line:e.done?(t.errand==='tools'?'There they are! Now I can mend our camp. Thank you for looking in the quiet corners of the Woods.':'The water remembers every little light. Rest here whenever the trail has been hard on you.'):t.line};
  }
  if(t.role==='rangerLodge') {
    const state=G.map.lodgeState;
    t={...t,npc:state==='rescued'?null:t.npc,line:state==='fighting'?'The Briar Captain guards the journal. Keep moving in the clearing; the moths can cross the trees.':state==='cleared'?'The briars loosen their grip. The journal names an old sanctuary beyond the Root Archive. Fern will know how to read these trails.':state==='rescued'?'The journal is packed for the journey home. Return safely so Fern can study its trails and join your expeditions.':t.line};
  }
  if(t.role==='lanternrest'&&G.map.campState==='restored')t={...t,line:META.camps.lanternrest?'Lanternrest shines again. Its path is known to the town. Rest here before choosing your next expedition.':'The light has returned. Carry this discovery home to secure the route, or explore deeper with it at stake.'};
  if(t.hero==='violet'&&!META.story.woodsLead&&!gatewayAvailable())t={...t,menu:'errand',role:'woodsLead',title:'BEYOND THE FALLEN OAK',line:'Those creatures came from the Woods. I know an old trail to Lanternrest. Restore its waystone and we can explore from there.'};
  if(t.shop==='apothecary'&&!apothecaryOpen()) t={...t,npc:null,menu:'note',who:'MORREL\'S NOTE',line:apothecaryNote()};
  if(t.role==='sign')t={...t,line:signText(t.sign)};
  HUB.menu ={ kind: t.menu, t, sel: 0, msg: null };
  if (t.menu === 'hall') HUB.menu.sel = Math.max(0, hallHeroes(HUB.menu).indexOf(META.hero));
  if (t.menu === 'bestiary') HUB.menu.sel = Math.max(0, ENEMY_ORDER.findIndex(k => beast(k).met));
  t.at = 0; SFX.select();
}
function closeMenu() { if (HUB.menu) { HUB.menu.t.at = 0; HUB.menu = null; hideKeeperMenu(); SFX.select(); } }
// One source of truth for dialogue actions and important world markers.
// Opening a conversation never accepts it; existing story/run flags own its state.
function questDialogueState(m, it) {
  const gateway=gatewayDialogue(m);if(gateway)return gateway;
  const s=META.story, k=m.t;
  const state=(status,label,mode,marker=null)=>({allowed:true,status,action:'ENTER: '+label,mode,marker,
    hint:mode==='accept'?'Accept to start. ESC: Later leaves this available.':mode==='close'?status==='ACTIVE'?'Already active. Follow the objective; ENTER or ESC closes.':'Nothing more to accept. ENTER or ESC closes.':mode==='turnin'?'Ready to finish. Confirm to continue your journey.':'Confirm this action, or ESC to leave.'});
  const offer=(label='ACCEPT QUEST')=>state('NEW',label,'accept','!');
  const active=()=>state('ACTIVE','CLOSE','close');
  const ready=label=>state('READY',label,'turnin','?');
  const done=()=>state('DONE','CLOSE','close');
  if(it?.action==='book')return s.bookRecovered?ready('RETURN BOOK'):s.bookLead?active():offer();
  if(m.kind!=='errand')return null;
  if(k.role==='gateLead')return s.errand||s.beacons?done():s.gateLead?active():offer(META.journey.owned?'ACCEPT LEAD':'TAKE MAP & QUEST');
  if(k.role==='woodsLead')return s.woodsLead?done():offer('ACCEPT & CHOOSE');
  if(k.role==='morrelTown')return heroOpen('violet')?done():s.bossLead?active():offer();
  if(k.role==='violetRescue')return s.rescue?active():offer('HELP VIOLET');
  if(k.role==='morrel')return s.beacons?ready('BRING MORREL HOME'):s.errand?active():offer();
  if(k.role==='woodsSide') {
    const e=G.map.errands[k.errand];
    if(k.node>=0)return state('OBJECTIVE',k.errand==='tools'?'COLLECT TOOL':'LIGHT LANTERN','action');
    if(!e.started)return offer();
    if(!e.done)return e.found.length===3?ready(k.errand==='tools'?'RETURN TOOLKIT':'RESTORE SPRING'):active();
    return k.errand==='tools'?done():state('SERVICE','USE SPRING','action');
  }
  if(k.role==='lanternrest')return G.map.campState==='idle'?(s.campAccepted?state('ACTIVE','RETRY THE ROOTS','action'):offer('CLEAR THE ROOTS')):G.map.campState==='fighting'?active():G.map.campState==='cleared'?ready('RESTORE WAYSTONE'):state('WAYSTONE','HOME OR EXPLORE','action');
  if(k.role==='rangerLodge')return G.map.lodgeState==='idle'?(s.lodgeAccepted?state('ACTIVE','RETRY THE DEFENSE','action'):offer('DEFEND THE LODGE')):G.map.lodgeState==='fighting'||G.map.lodgeState==='rescued'?active():ready('RECOVER JOURNAL');
  if(k.role==='spring')return state('SERVICE','USE SPRING','action');
  return null;
}
function keeperQuestMarker(k) {
  if(!keeperVisible(k))return null;
  const gateway=gatewayDialogue({t:gatewayKeeper(k)});if(gateway)return gateway.marker;
  const t=k.hero==='violet'&&!META.story.woodsLead&&!gatewayAvailable()?{...k,menu:'errand',role:'woodsLead'}:k;
  return questDialogueState({kind:t.menu,t},t.menu==='unlocks'?bookQuestItem():null)?.marker||null;
}
function keeperInteractionPrompt(k) {
  const marker=keeperQuestMarker(k);
  if(marker)return `ENTER: ${marker==='!'?'! NEW QUEST':'? READY TO FINISH'} - ${k.who}`;
  return `ENTER: ${k.role==='lanternrest'?'EXAMINE LANTERNREST WAYSTONE':k.role==='spring'?'VISIT THE FAIRY SPRING':k.shop==='apothecary'&&!apothecaryOpen()?'READ MORREL\'S NOTE':k.role==='sign'?'READ THE SIGN':k.role==='tablet'?'READ THE TABLET':k.who==='NOTICE BOARD'?'READ THE BESTIARY':'TALK TO '+k.who}`;
}
function finishDialogue(msg, bad=false) {
  closeMenu();
  if(msg)banner(msg,bad?'#ffb4a3':'#a2e89a');
}
function say(msg, bad) { HUB.menu.msg = { text: msg, bad: !!bad, t: 6 }; if (bad) SFX.hit(); else SFX.pickup(); }
function spend(cost) { if (META.acorns < cost) { say('NOT ENOUGH ACORNS. THE MEADOWS ARE FULL OF THEM.', true); return false; } META.acorns -= cost; return true; }
