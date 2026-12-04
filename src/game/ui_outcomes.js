// Presentation only: capture discoveries before endRun's home-only branch changes META.
function carriedDiscoveries() {
  const s=META.story,w=G.maps.woods,out=[];
  if(G.carriedBook&&!s.bookRecovered&&!s.bookHandedIn)out.push('Lost book (then give it to Elwin)');
  if(w?.lodgeState==='rescued'&&!s.fern)out.push('Ranger Journal (unlocks Fern at home)');
  if(w?.campState==='restored'&&!META.camps.lanternrest)out.push('Restored Lanternrest camp');
  if(w?.errands.tools.done&&!s.woods_tools)out.push("Rowan's restored toolkit");
  if(w?.errands.lanterns.done&&!s.woods_lanterns)out.push('Mirror Spring lanterns');
  return out;
}
// What this expedition won for good: story milestones that were not there when it set out (G.storyStart, run.js).
const WON_LABELS={morrel:'Morrel home; a tonic is packed',violet:'Violet joins as a hero',emberLantern:'The Ember Lantern (Q)',wardenOath:"The Warden's Oath (riposte)",
  ember_trail:'Fallen Oak trail burned open',gatewayPowered:'Southeast arch sealed',gatewayReward:'The Duplicator unlocked',fern:'Fern joins as a hero',bookRecovered:'The lost book recovered'};   // one line each: five fit above the buttons
function expeditionWon(){const base=G.storyStart||{};return Object.keys(WON_LABELS).filter(k=>META.story[k]&&!base[k]).map(k=>WON_LABELS[k]);}
function performanceOutcomeRect(){return {x:680,y:484,w:248,h:38};}
function renderExpeditionOutcome(mode) {
  menuReady=true;menuHitRegions=[];
  const g=menuCtx,choice=mode==='choice',home=mode==='home',lost=!!G.lost;
  g.clearRect(0,0,960,540);g.fillStyle='#131626';g.fillRect(0,0,960,540);
  uiSurface(12,12,936,516,false,true);
  uiSprite(G.hero.sheet,mode==='death'?'hurt':'idle',80,52,48);
  uiText(choice?'THE WAY HOME OPENS':home?'HOME SAFE!':'EXPEDITION ENDED',480,32,home||choice?'#fee761':'#e43b44',22,'center');
  uiText(SLICE?`${G.hero.name}   /   ${fmtTime(G.time)}   /   ${G.kills} KILLS`:`${G.hero.name}   /   ${fmtTime(G.time)}   /   LEVEL ${G.level}   /   ${G.kills} KILLS`,480,66,'#bbcbdc',12,'center');
  const row=(s,x,y,color=MENU_INK.body)=>uiParagraph(s,x,y,404,color,UI_TYPE.body,20);
  uiText(choice?'BANK WHEN THIS EXPEDITION ENDS':lost?'LEGACY RISK RESULT':'BANKED PROGRESS',40,104,'#fee761',12);
  let y=row(`${choice?runStake().total:G.earned} acorns${choice?' so far':''}`,40,132,'#ffffff')+10;
  if(G.cleared.length){
    y=row((choice?'Cleared regions: ':'Charted regions: ')+G.cleared.map(k=>REGION_DEFS[k].name).join(', '),40,y)+8;
    const rank=new Set([...Object.keys(META.heroClears[G.heroKey]||{}),...G.cleared]).size;
    const lands=new Set([...REGION_ORDER.filter(k=>regionClears(k)),...G.cleared]).size;
    y=row(`${G.hero.name} mastery ${rank}/4 / Shrine cap ${Math.min(5,1+lands)}`,40,y)+8;
    if(G.cleared.includes('woods'))y=row('Woods clear: Lanternrest next start.',40,y,'#a2e89a')+8;
  }else y=row('No region clears this expedition.',40,y,'#bbcbdc')+8;
  if(!choice)row(lost?'This legacy risk run lost its acorns and clears.':progressUnsaved()?'These rewards are in memory only. Keep this page open while saving retries.':'Acorns, clears and mastery remain for future expeditions.',40,y,'#bbcbdc');
  uiText(choice?'CARRY HOME TO SECURE':home?'DISCOVERIES SECURED':'DISCOVERIES NOT SECURED',500,104,home?'#a2e89a':'#2ce8f5',12);
  // A Woods clear banks a second route to this camp even on death/title abandonment.
  const discoveries=(choice?carriedDiscoveries():G.outcomeDiscoveries||[])
    .filter(label=>label!=='Restored Lanternrest camp'||!G.cleared.includes('woods')||lost);
  y=132;
  const won=expeditionWon();
  if(!discoveries.length)y=row(won.length?'Nothing waits on a safe return.':'No carried discoveries.',500,y,'#bbcbdc')+8;
  for(const label of discoveries)y=row(label,500,y)+6;
  if(discoveries.length&&!home)y=row(choice?'Only a safe return secures these discoveries.':'Find these again next expedition. Accepted quests remain.',500,y,'#bbcbdc')+8;
  if(won.length){y=Math.max(y+6,196);uiText('WON FOR GOOD',500,y,'#a2e89a',12);y+=24;for(const label of won.length>5?[...won.slice(0,4),'and '+(won.length-4)+' more']:won)y=row(label,500,y,'#ffffff');}
  if(choice){
    // Same logical rectangles as input.js: existing pointer and keyboard controls stay aligned.
    for(let i=0;i<2;i++){
      const b=choiceBtnRect(i),selected=G.choice.sel===i,x=b.x*2,by=b.y*2;
      uiSurface(x,by,b.w*2,b.h*2,selected);
      uiText(i?'KEEP EXPLORING':'GO HOME',x+b.w,by+16,'#fee761',18,'center');
      uiText(i?(SLICE?'The expedition goes on':'Keep this expedition build'):'Secure carried discoveries',x+b.w,by+50,'#a2e89a',12,'center');
    }
  }else{
    uiText(SLICE?'WHAT RESETS':'TEMPORARY EXPEDITION POWER',40,356,'#2ce8f5',12);
    row(SLICE?'Arena levels, crypt keys and opened rooms, and field pickups reset. Used supplies are spent.':'Levels, selected powers and field pickups reset. Used supplies are spent.',40,382);
    if(!won.length)row('Previously unlocked heroes, routes, quest milestones and power pools remain unlocked.',500,356,'#a2e89a');
  }
  if(choice){
    uiText('HOME / DEATH / T: BANK ACORNS, CLEARS AND MASTERY. RELOAD DOES NOT BANK.',480,430,'#bbcbdc',11,'center');
    uiText('Unlocked milestones remain. Carry discoveries home.',480,452,'#a2e89a',11,'center');
    if(!SLICE)uiText('Levels and selected powers last this expedition.',480,474,'#bbcbdc',10,'center');
  }else if(G.carriedBook||(META.story.bookRecovered&&!META.story.bookHandedIn))uiText('Book recovery and giving the book to Elwin are separate steps.',480,452,'#bbcbdc',11,'center');
  if(choice)uiText('ARROWS / ENTER: CHOOSE   ESC: CONTINUE',40,496,MENU_INK.muted,12);
  else uiButton('Return to Maple Garden [Enter]',40,484,620,38,()=>onPress('Enter'));
  const b=performanceOutcomeRect();uiButton('Performance [K]',b.x,b.y,b.w,b.h,openPerformance);
}
