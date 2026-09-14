// The first map is a saved possession; departing town also requires Tam's accepted lead.
function canAdventure() {
  const s=META.story;
  return META.journey.owned && (META.journey.legacy || !!(s.gateLead||s.errand||s.beacons||s.morrel));
}
function journeyReminder() {
  return META.journey.owned?'I SHOULD TALK TO TAM BEFORE I LEAVE.':'I NEED TO FETCH MY MAP FROM TAM FIRST.';
}
function dismissOpeningThought() {
  G.openingThought=false;META.journey.thoughtSeen=true;touch=null;saveMeta();
}
function drawOpeningThought() {
  dim(.65);drawPanel(32,76,416,132,true);
  text(G.hero.name.toUpperCase()+' THINKS...',W/2,90,'#fee761',10,'center');
  text('I NEED TO FETCH MY MAP BEFORE I SET OFF.',W/2,117,'#ffffff',8,'center');
  text('TAM HAS IT BY THE SOUTH GATE.',W/2,137,'#c0cbdc',8,'center');
  text('I SHOULD ASK HIM ABOUT THE ROAD AHEAD.',W/2,153,'#c0cbdc',8,'center');
  text('ENTER / TAP: FIND TAM',W/2,184,'#fee761',8,'center');
}
function acceptMapLead() {
  const first=!META.journey.owned;
  META.story.gateLead=true;META.journey.owned=true;
  if(first){META.waypointTutorialSeen=true;G.waypointTutorial=false;}
  saveMeta();finishDialogue('LEAD ACCEPTED: FIND MORREL AT WINDMILL FARM.');
  if(first)openWorldMap();
}
function mapGuideAction(action) {
  const j=META.journey;
  if(!j.owned||j.legacy||!META.story.gateLead)return;
  if(['quests','waypoints','local','quests'][j.step]===action){j.step++;saveMeta();}
}
function prepareMapGuide() {
  const j=META.journey;
  if(j.legacy||j.step>=4||!META.story.gateLead)return;
  worldAtlas.selected=G.regionKey;atlas.region=G.regionKey;
  worldAtlas.mode=j.step===3?'local':'world';
  worldAtlas.tab=j.step===1?'quests':'waypoints';atlasRestore();
}
function drawMapGuide() {
  const j=META.journey;
  if(j.legacy||j.step>=4||!META.story.gateLead)return;
  const lessons=[
    ['YOUR MAP / 1 OF 4','Tam marked Morrel at Windmill Farm.','Press Q or click Quests to see your objective.'],
    ['SWITCH MENUS / 2 OF 4','Quests follows the people who need your help.','Press E or click Waypoints for travel destinations.'],
    ['LOOK CLOSER / 3 OF 4','Entering a region unlocks its waypoint. Travel from town.','Press R or click Local to see the nearby paths.'],
    ['FIND THE FARM / 4 OF 4','Press Q or click Quests to find Morrel on the local map.','Then Enter sets a destination. M / Tab closes your map.'],
  ];
  const [title,line,hint]=lessons[j.step],g=menuCtx;
  g.fillStyle='#131626';g.fillRect(24,372,654,94);
  g.strokeStyle=ATLAS_COL.gold;g.strokeRect(24.5,372.5,653,93);
  uiText(title,38,383,ATLAS_COL.gold,10);
  uiText(line,38,410,ATLAS_COL.pale,9);
  uiText(hint,38,439,ATLAS_COL.gold,9);
}
