// Saved acceptance, live objectives and completed discoveries in one paused journal.
const journal={tab:'current',sel:0,back:'play',buttons:[]};
function journalLifetime(id,done) {
  if(done)return 'UNLOCKED PERMANENTLY';
  if(id==='book'&&META.story.bookRecovered)return 'BOOK SECURED / GIVE IT TO ELWIN TO UNLOCK ITS POWERS';
  if(id==='lanternrest'&&G.cleared.includes('woods'))return 'WOODS CLEAR UNLOCKS THIS START WHEN THE EXPEDITION ENDS';
  if(['book','fern','lanternrest','errand:tools','errand:lanterns'].includes(id))return 'CARRY HOME TO SECURE / ACCEPTED QUESTS REMAIN';
  if(id==='beacons'&&META.story.beacons)return 'BEACON QUEST MILESTONE IS PERMANENT / SPEAK TO MORREL';
  return 'COMPLETED MILESTONES UNLOCK PERMANENTLY';
}
function journalEntries() {
  const s=META.story,out=[],woods=G.maps.woods;
  const add=(id,label,region,known,done,accepted,detail)=>{
    if(!known&&!done)return;
    const live=G.maps[region]&&atlasEntriesFor(G.maps[region],'quests').find(e=>e.id===id);
    const ready=id==='grimoire'?s.gatewayReward:id==='beacons'?s.beacons:id==='gateway'?s.gatewayPowered:id==='book'?s.bookRecovered:id==='lanternrest'?woods?.campState==='cleared':id==='fern'?woods?.lodgeState==='cleared':id.startsWith('errand:')?woods?.errands[id.slice(7)]?.found.length===3&&!woods?.errands[id.slice(7)]?.done:false;
    out.push({id,label,region,done:!!done,status:done?'COMPLETED':ready?'READY':accepted?'ACTIVE':'AVAILABLE',
      lifetime:journalLifetime(id,done),detail:done?detail:live?.detail||detail});
  };
  add('morrel','Find Morrel','meadow',true,s.errand||s.beacons||s.morrel,s.gateLead,s.errand||s.beacons||s.morrel?'You found Morrel at Windmill Farm.':'Speak to Tam by the south gate, then find Morrel at Windmill Farm.');
  add('beacons','The Meadow Beacons','meadow',s.errand||s.beacons||s.morrel,s.morrel,s.errand,s.beacons&&!s.morrel?'Beacon milestone complete. Return to Morrel at Windmill Farm.':s.morrel?'Morrel is safely home. The meadow beacon quest is complete.':`Light all three beacons (${G.maps.meadow.beacons.filter(b=>b.lit).length}/3), then return to Morrel.`);
  add('violet','Bring Violet Home','meadow',s.morrel,s.morrel&&heroOpen('violet'),s.bossLead,'Violet is safe and can join your adventures.');
  add('gateway','The Covenant Candle','meadow',gatewayAvailable(),s.gatewayReward,s.gatewayLead,gatewayDetail());
  add('grimoire','Alder\'s Grimoire','meadow',s.gatewayReward,s.alderGrimoire,s.gatewayReward,s.alderGrimoire?'Alder has joined Maple Garden and gifted you seven special weapon recipes. C opens your permanent Codex.':gatewayDetail());
  add('woods','Beyond the Fallen Oak','meadow',s.woodsLead||s.gatewayReward,s.woodsLead&&META.waypoints.woods,s.woodsLead,META.waypoints.woods?'You followed Violet\'s trail into Whispering Woods.':'Follow the western trail into Whispering Woods.');
  add('lanternrest','Restore Lanternrest','woods',s.woodsLead||META.waypoints.woods,META.camps.lanternrest,s.campAccepted,META.camps.lanternrest?'Lanternrest is secured as a starting point and a way home.':'Examine the overgrown waystone. Return home after restoring it to secure the route.');
  add('fern','The Ranger Journal','woods',META.camps.lanternrest||s.lodgeAccepted||s.fern,heroOpen('fern'),s.lodgeAccepted,heroOpen('fern')?'Fern is available as your guide.':'Recover the Ranger Journal at the Old Ranger Lodge and bring it safely home to unlock Fern.');
  add('book','The Lost Book','woods',G.carriedBook||s.bookLead||s.bookRecovered||s.bookHandedIn||regionClears('woods'),s.bookHandedIn,s.bookLead||G.carriedBook,s.bookHandedIn?'The book power pool and its formulas are unlocked permanently. Selected powers last one expedition. C opens the Codex.':s.bookRecovered?'Return the recovered book to Elwin in Maple Garden.':G.carriedBook?'Bring the book safely home, then give it to Elwin.':'Speak to Elwin, then search the Root Archive. Bring the book safely home.');
  for(const [id,label] of [['tools','The Scattered Toolkit'],['lanterns','Lanterns on the Water']]) {
    const done=s['woods_'+id],e=woods?.errands[id],accepted=s['woods_'+id+'_accepted'];
    add('errand:'+id,label,'woods',META.waypoints.woods||accepted,done,accepted||e?.started,
      done?'This discovery is safely recorded at home.':e?.done?'Return home at Lanternrest to preserve this discovery.':`${e?.found.length||0}/3 ${id==='tools'?'tools recovered. Return them to Rowan.':'lanterns lit. Return to Mirror Spring.'}`);
  }
  return out.filter(e=>journal.tab==='completed'?e.done:!e.done);
}
function openJournal() {
  journal.back=G.state;journal.sel=0;G.state='journal';touch=null;SFX.select();
}
function closeJournal(){G.state=journal.back;SFX.select();}
function journalTab(tab){journal.tab=tab;journal.sel=0;}
function journalMap() {
  const e=journalEntries()[journal.sel];if(!e||e.done||!META.journey.owned)return;
  const region=e.id==='book'&&META.story.bookRecovered?'meadow':e.region;
  if(!META.waypoints[region])return;
  openWorldMap();worldAtlas.mode='local';worldAtlas.tab='quests';atlas.region=region;worldAtlas.selected=region;atlasRestore();
  const target=atlasEntries().find(q=>q.id===(e.id==='beacons'?'morrel':e.id));
  if(target)atlasSelect(target);SFX.select();
}
function journalPress(k) {
  const key=k.toLowerCase(),list=journalEntries();
  if(['j','escape','p'].includes(key))return closeJournal();
  if(['arrowleft','arrowright','a','d','tab'].includes(key))return journalTab(journal.tab==='current'?'completed':'current');
  if(['arrowup','w','arrowdown','s'].includes(key)&&list.length){journal.sel=(journal.sel+(['arrowup','w'].includes(key)?-1:1)+list.length)%list.length;SFX.select();}
  if(['enter','m',' '].includes(key))journalMap();
}
function journalClick(p){for(const b of journal.buttons)if(inRect({x:p.x*2,y:p.y*2},b)){b.fn();return;}}
function renderJournal() {
  menuReady=true;menuHitRegions=[];journal.buttons=[];
  const g=menuCtx;g.clearRect(0,0,960,540);g.fillStyle='#131626';g.fillRect(0,0,960,540);
  g.strokeStyle='#8b6f47';g.strokeRect(12.5,12.5,935,515);
  const button=(label,x,y,w,fn,selected=false)=>{
    uiSurface(x,y,w,34,selected);
    uiText(label,x+12,y+10,selected?MENU_INK.gold:MENU_INK.body,12);journal.buttons.push({x,y,w,h:34,fn});
  };
  uiText('QUEST JOURNAL',32,33,'#fee761',18);uiText('PAUSED',688,39,'#8b9bb4',9);
  button('Close [J]',792,26,136,closeJournal);
  button('Current',32,80,164,()=>journalTab('current'),journal.tab==='current');
  button('Completed',206,80,164,()=>journalTab('completed'),journal.tab==='completed');
  uiText('Accepted quests stay with you.',402,91,'#bbcbdc',11);
  const list=journalEntries();journal.sel=clamp(journal.sel,0,Math.max(0,list.length-1));
  const page=Math.floor(journal.sel/6),selected=list[journal.sel];
  list.slice(page*6,page*6+6).forEach((e,i)=>{
    const y=132+i*55,index=page*6+i;
    button(e.label,32,y,366,()=>{journal.sel=index;},index===journal.sel);
    uiText(e.status,44,y+37,e.done?'#a2e89a':'#8b9bb4',8);
  });
  g.strokeStyle='#5a6988';g.beginPath();g.moveTo(420,132);g.lineTo(420,464);g.stroke();
  if(selected){
    uiText(selected.status,448,142,selected.done?'#a2e89a':'#fee761',10);
    let y=uiParagraph(selected.label,448,170,450,'#ffffff',16,24);
    uiText(REGION_DEFS[selected.region].name,448,y+12,'#8b9bb4',10);
    uiParagraph(selected.detail,448,y+46,448,MENU_INK.body,14,20);
    uiParagraph(selected.lifetime,448,370,448,MENU_INK.good,12,18);
    if(!selected.done&&META.journey.owned&&META.waypoints[selected.region])button('Show on map [M]',448,418,260,journalMap);
    uiText(`${journal.sel+1} / ${list.length}`,32,476,'#8b9bb4',10);
    if(list.length>6){
      button('Prev',160,462,100,()=>{journal.sel=(journal.sel+list.length-1)%list.length;});
      button('Next',270,462,100,()=>{journal.sel=(journal.sel+1)%list.length;});
    }
  }else uiParagraph(journal.tab==='completed'?'Your completed quests will be recorded here.':'No current quests. Explore and speak to the people you meet.',448,170,448,'#bbcbdc',14,24);
  uiText('UP/DOWN: QUEST   LEFT/RIGHT: TAB   J / ESC: CLOSE',32,502,'#bbcbdc',10);
}
