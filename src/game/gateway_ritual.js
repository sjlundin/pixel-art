// Violet's first expedition: summon a ward into the southeast Meadow arch.
const GATEWAY_RITUAL = { duration:135, radius:112, hit:28, drain:12.5, regen:2, recovery:6, cap:36, waveInterval:4.5, speedBase:1.05, xpMultiplier:2 };
const gatewayAvailable = () => !!META.story.morrel && heroOpen('violet');
const gatewayActive = () => G?.regionKey==='meadow' && G.map.ritual?.state==='active';
function gatewayDetail() {
  const s=META.story,r=G.maps.meadow?.ritual;
  if(s.gatewayReward)return s.alderGrimoire?'Alder has joined Maple Garden. Gateway, Duplicator pool and recipe grimoire: unlocked permanently. C: Codex. Next: Fallen Oak trail to Lanternrest.':'Alder has joined Maple Garden. Meet him east of the town fountain for his recipe grimoire. The arch is sealed for good. The Duplicator (+1 projectile) can now turn up among your upgrades, and you carry one rank of it for the rest of this expedition.';
  if(s.gatewayPowered)return 'The arch is sealed for good. Open the chest in front of it: the Duplicator (+1 projectile) joins your upgrades, with one rank for this expedition.';
  if(r?.state==='active')return 'Keep the Covenant Candle alive until the rune ring fills. Stay inside the circle; hits weaken the flame. Leaving pauses the ring and drains the candle.';
  if(!s.gatewayLead)return 'Before the Woods, speak to Violet in the town square about the southeast gateway.';
  return (r?.state==='failed'?'The candle went out. Retry with the Wizard. ':'')+'Play as Violet and meet Grand Wizard Alder at the southeast rune arch. Keep his candle alight until the rune ring fills.';
}
function gatewayKeeper(t) {
  if(t.role==='alderTown')return {...t,line:META.story.alderGrimoire?'My grimoire is yours. Pair a mastered weapon with its matching charm, then find a chest to awaken its special form.':'You kept the flame alive. I have made my home here, as promised. Take my grimoire; its recipes will help you face what waits beyond the arch.'};
  if(t.role==='grandWizard')return {...t,line:META.story.gatewayReward?'The ward is holding. Go and find what stirred the Woods.':META.story.gatewayPowered?'The ward answers! I can hear its magic echoing through the stone.':'The arch leaks wild magic. I can seal it, if you keep my flame alive while the creatures gather.'};
  if(t.hero==='violet' && gatewayAvailable() && !META.story.gatewayLead && !META.story.gatewayReward)
    return {...t,menu:'errand',role:'gatewayLead',title:'A FLAME BEFORE THE WOODS',line:'The Woods sent these creatures, but the southeast arch still leaks magic. Alder is waiting there. Let me kindle his ward before we leave.'};
  return t;
}
function gatewayDialogue(m) {
  const role=m.t.role;
  if(role==='gatewayFarewell')return {allowed:true,status:'DONE',action:'ENTER: CLOSE',mode:'close',marker:null,hint:'ENTER or ESC: Close.'};
  if(role==='alderTown')return {allowed:true,status:META.story.alderGrimoire?'SERVICE':'READY',action:'ENTER: '+(META.story.alderGrimoire?'OPEN CODEX':'TAKE GRIMOIRE'),mode:'action',marker:META.story.alderGrimoire?null:'?',hint:'The grimoire and its recipes are permanent. ESC: Later.'};
  if(role!=='gatewayLead'&&role!=='grandWizard')return null;
  const active=gatewayActive(),done=META.story.gatewayReward,powered=META.story.gatewayPowered;
  const close=role==='grandWizard'&&(active||powered||G.heroKey!=='violet'||G.enemies.some(e=>e.boss&&!e.dead));
  return {allowed:true,status:done?'DONE':powered?'READY':active||META.story.gatewayAccepted?'ACTIVE':'NEW',
    action:'ENTER: '+(close?'CLOSE':role==='gatewayLead'?'ACCEPT & CHOOSE':META.story.gatewayAccepted?'RELIGHT & RETRY':'TAKE CANDLE & BEGIN'),
    mode:close?'close':META.story.gatewayAccepted?'action':'accept',marker:done||active||META.story.gatewayAccepted&&!powered?null:powered?'?':'!',
    hint:close?'ENTER or ESC: Close.':role==='gatewayLead'?'Accept the lead, then choose Violet. ESC: Later.':'Starts the ritual immediately. ESC: Prepare first.'};
}
function gatewayMenuItem(role) {
  if(role==='gatewayFarewell')return {key:'errand',name:'Alder joins Maple Garden',desc:gatewayDetail(),icon:'holy_book',cost:0};
  if(role==='alderTown')return {key:'errand',name:META.story.alderGrimoire?'Open your recipe grimoire':'Alder\'s recipe grimoire',desc:META.story.alderGrimoire?'C opens the Codex anywhere. Recover Elwin\'s lost book from the Root Archive for its book power and final formula.':'A gift for tending the flame: seven special weapon recipes and permanent Codex access. Learn which weapon and charm belong together. C opens the Codex on your travels.',icon:'holy_book',cost:0};
  return {key:'errand',name:role==='gatewayLead'?'The Covenant Candle':META.story.gatewayPowered?'The Wizard\'s chest':G.heroKey!=='violet'?'Violet must carry the flame':'Keep the candle alive',
    desc:role==='gatewayLead'?(SLICE?'Choose Violet and meet Grand Wizard Alder at the southeast rune arch. Hold his candle through a summoning to seal the arch, before following the creatures into Whispering Woods.':'Choose Violet and gather upgrades on the way to the southeast rune arch. Meet Grand Wizard Alder and summon a ward before following the creatures into Whispering Woods.'):META.story.gatewayPowered?gatewayDetail():G.heroKey!=='violet'?'Choose Violet in the town square, then return to Alder at the southeast gateway.':
    G.enemies.some(e=>e.boss&&!e.dead)?'Defeat the awakened King before beginning the summoning. Alder will keep the candle safe.':
    'Keep the candle alight until the rune ring fills. Hits weaken the flame; leaving drains it and pauses the ring. Avoid hits inside to recover. If it goes out, speak to Alder to retry. Reward: the Duplicator (+1 projectile) joins your upgrades for good, with one rank this expedition. Then meet me in town for a recipe grimoire.',icon:'arc_rune_lantern',cost:0};
}
function claimAlderGrimoire() {
  if(!META.story.gatewayReward||!inWard(G.player.x,G.player.y))return;
  META.story.alderGrimoire=true;
  META.book.formulas=[...new Set([...META.book.formulas,...ALDER_FORMULAS])];
  saveMeta();closeMenu();openCodex();
}
function acceptGatewayLead(t) {
  META.story.gatewayLead=true;saveMeta();
  openKeeper({...t,hero:'violet',menu:'hall',role:'townHero',title:'CHOOSE VIOLET',line:'First, the southeast gateway. Alder is waiting beside the rune arch. Afterward, we follow the creatures into Whispering Woods.'});
}
function startGatewayRitual() {
  if(!gatewayAvailable()||G.heroKey!=='violet'||META.story.gatewayPowered||gatewayActive()||G.bossIntro||G.enemies.some(e=>e.boss&&!e.dead))return;
  const k=G.map.keepers.find(k=>k.role==='grandWizard');
  if(!k||dist(G.player,k)>40)return;
  META.story.gatewayLead=true;META.story.gatewayAccepted=true;saveMeta();
  closeMenu();beginRun();
  if(!G.map.runegate.open)openGate(G.map.runegate);
  G.map.ritual={state:'active',elapsed:0,flame:100,hitAgo:6,nextWave:0,wave:0,phase:-1,x:148*TS+8,y:92*TS+8};
  combatCheckpoint('ritual-start');
  arenaBegin('ritual');   // the slice: the ritual is an arena with its own build (field.js)
  // Summoned creatures have their own budget; previous wandering crowds cannot stack onto it.
  G.enemies=G.enemies.filter(e=>e.boss);G.projectiles=[];G.bolts=[];
  G.player.inv=Math.max(G.player.inv,2);
  banner('COVENANT CANDLE ENTRUSTED - STAY INSIDE THE RUNES','#2ce8f5');
}
function stopGatewayRitual(success) {
  const r=G.maps.meadow?.ritual;if(r?.state!=='active')return;
  r.state=success?'complete':'failed';
  combatCheckpoint(success ? 'ritual-complete' : 'ritual-failed');
  G.enemies=G.enemies.filter(e=>!e.ritual);G.bolts=[];G.spawnT=5;
  if(G.arena?.kind==='ritual')arenaEnd('THE CANDLE POWER FADES');
  if(success){
    META.story.gatewayPowered=true;saveMeta();
    if(!G.map.runegate.open)openGate(G.map.runegate);
    addFx('arc_ember_burst','burst',r.x,r.y);SFX.clear();
    banner('GATEWAY KINDLED! OPEN THE CHEST IN FRONT OF THE ARCH.','#2ce8f5');
  }else banner('THE CANDLE WENT OUT - RETURN TO ALDER TO RETRY','#ffb4a3');
}
function hurtGatewayCandle() {
  if(!gatewayActive())return;
  const r=G.map.ritual;r.flame=Math.max(0,r.flame-GATEWAY_RITUAL.hit);r.hitAgo=0;
  if(!r.flame)stopGatewayRitual(false);
}
function updateGatewayRitual(dt) {
  if(!gatewayActive())return;
  const r=G.map.ritual,c=GATEWAY_RITUAL,inside=dist(G.player,r)<=c.radius;
  r.hitAgo+=dt;
  r.flame=clamp(r.flame+(inside?(r.hitAgo>=c.recovery?c.regen:0):-c.drain)*dt,0,100);
  if(!r.flame){stopGatewayRitual(false);return;}
  // Leaving cannot progress the objective or avoid later waves.
  if(inside)r.elapsed=Math.min(c.duration,r.elapsed+dt);
  if(r.elapsed>=c.duration){stopGatewayRitual(true);return;}
  const phase=Math.min(5,Math.floor(r.elapsed/(c.duration/6)));
  if(phase!==r.phase){r.phase=phase;banner(['THE FIRST SPARK','THE ROOTS ANSWER','THE STONES ANSWER','THE VEIL THINS','HOLD THE FLAME','THE FINAL SUMMONING'][phase],'#fee761');}
  r.nextWave-=dt;
  if(r.nextWave>0)return;
  r.nextWave+=c.waveInterval;r.wave++;
  const pool=phase<3?['shroomp','slime','ww_briarling']:phase<5?['ww_briarling','bat','shroomp','ghost']:['ghost','ww_briarling','bat','skeleton'];
  const count=Math.min(2+phase,c.cap-G.enemies.filter(e=>!e.dead).length);
  for(let i=0;i<count;i++) {
    const type=pool[(r.wave+i)%pool.length],d=ETYPES[type],f=spawnSpot(!!d.fly),e=spawnEnemy(type,f.x,f.y);
    // Ritual-local scaling makes a retry fair even after a long approach or an earlier failure.
    e.ritual=true;e.hp=e.maxHp=Math.ceil(d.hp*(1+phase*.18));e.speed=d.speed*(c.speedBase+phase*.025);e.dmg=1;
  }
}
function claimGatewayChest(q) {
  if(G.regionKey==='meadow'&&q.name==='vault'&&!META.gatewayLegacy&&!META.story.gatewayPowered)return true;
  if(G.regionKey!=='meadow'||q.name!=='vault'||!gatewayAvailable()||META.story.gatewayReward)return false;
  if(!META.story.gatewayPowered)return true;
  META.story.gatewayReward=true;META.story.woodsLead=true;META.unlocks.amount=true;saveMeta();
  q.taken=true;q.d={...q.d,a:'open'};
  // A quest gift has a reserved slot: a full passive inventory must never lose the reward.
  if(!G.passives.amount){G.passives.amount=1;G.mods.amount++;}
  combatCheckpoint('ritual-gift');
  G.acorns+=10;openStoryRoutes();SFX.clear();
  banner('DUPLICATOR UNLOCKED! ALDER WILL MEET YOU IN TOWN.','#2ce8f5');
  const k=G.map.keepers.find(k=>k.role==='grandWizard');
  openKeeper({...k,role:'gatewayFarewell',title:'A NEW HOME FOR ALDER',line:'The ward holds! I will join you in Maple Garden. Find me east of the fountain; I have a grimoire of special weapon recipes for you.'});
  return true;
}
