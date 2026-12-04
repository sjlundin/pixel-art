// Visible controls share their rectangles with pointer/touch input.
function fieldControls() {
  const list=[{icon:'pause',x:450,y:48,w:24,h:24,key:'Escape'}];
  if(HUB.near&&keeperVisible(HUB.near)){
    const k=HUB.near;
    // A single local cue and a generous 24px target share the same camera transform.
    list.push({bubble:true,marker:keeperQuestMarker(k),x:Math.round(k.x-aimCamera.x)-12,
      y:Math.round(k.y-aimCamera.y-(k.npc?Math.max(24,sheets[k.npc].h+4):k.role==='sign'?20:28))-12,w:24,h:24,key:'e'});
    // the cue never sits on the hero's own head: beside the keeper when the hero stands right above them
    const b=list[list.length-1],hx=G.player.x-aimCamera.x,hy=G.player.y-aimCamera.y;
    if(Math.abs(b.x+12-hx)<15&&b.y+24>hy-26&&b.y<hy+4)b.x+=k.x>=G.player.x?22:-22;
  }else if(G.ringAsk)list.push({label:'Challenge [E]',x:182,y:242,w:116,h:24,key:'e'});
  else if(G.nearHome||G.nearGate?.open)list.push({label:G.nearHome?'Home [E]':REGION_DEFS[G.nearGate.to]?.interior?'Enter [E]':G.map.rooms?'Stair [E]':'Trail [E]',x:182,y:242,w:116,h:24,key:'e'});
  return list;
}
function minimapRect(){return {x:5,y:31,w:Math.round(G.map.tw/3)+2,h:Math.round(G.map.th/3)+2};}
function fieldControlAt(p){
  if(META.journey.owned&&inRect(p,minimapRect()))return 'm';
  return fieldControls().find(b=>inRect(p,b))?.key;
}
function drawFieldControls(){
  if(G.state!=='play'||HUB.menu||G.bossIntro)return;
  for(const b of fieldControls()){
    if(b.bubble){
      const x=b.x+4,y=b.y+3,color=b.marker==='?'?'#a2e89a':'#fee761';
      ctx.fillStyle='#181425';ctx.fillRect(x-1,y-1,18,16);ctx.fillRect(x+3,y+14,5,4);
      ctx.fillStyle=color;ctx.fillRect(x,y,16,14);ctx.fillRect(x+4,y+14,3,3);
      ctx.fillStyle='#20263b';ctx.fillRect(x+1,y+1,14,12);
      if(b.marker)text(b.marker,x+8,y+2,color,9,'center',false);
      else{ctx.fillStyle=color;for(let i=0;i<3;i++)ctx.fillRect(x+3+i*4,y+6,2,2);}
      continue;
    }
    if(b.icon==='pause'){
      ctx.fillStyle='rgba(32,38,59,.8)';ctx.fillRect(b.x,b.y,b.w,b.h);
      ctx.fillStyle='#c0cbdc';ctx.fillRect(b.x+7,b.y+7,3,10);ctx.fillRect(b.x+14,b.y+7,3,10);
      continue;
    }
    ctx.fillStyle='#20263b';ctx.fillRect(b.x,b.y,b.w,b.h);
    ctx.strokeStyle='#8b6f47';ctx.strokeRect(b.x+.5,b.y+.5,b.w-1,b.h-1);
    text(b.label,b.x+b.w/2,b.y+8,'#fee761',6,'center');
  }
}
function pausePage(page='main'){
  G.pausePage=page;G.pauseSel=0;resetHeldInput();
}
function pauseActions(){
  if(G.pausePage==='controls')return [{label:'Back',run:()=>pausePage()}];
  if(G.pausePage==='settings')return [
    {label:'Sword aim: '+(manualSwordAim?'Manual':'Auto'),run:toggleSwordAim},
    {label:document.fullscreenElement?'Leave fullscreen':'Enter fullscreen',run:toggleFullscreen},
    {label:'Back',run:()=>pausePage()}
  ];
  return [
    {label:'Resume',run:()=>onPress('Escape')},
    {label:'Map',run:()=>onPress('m')},
    {label:'Journal',run:()=>onPress('j')},
    {label:'Recall home',run:()=>onPress('h')},
    {label:'Title',run:()=>onPress('t')},
    {label:'Settings',run:()=>pausePage('settings')},
    {label:'Controls',run:()=>pausePage('controls')},
    {label:'Clocks',run:()=>onPress('?')},
    {label:'Performance [K]',run:openPerformance}
  ];
}
function pausePress(k){
  if(k==='Escape'){
    if(G.pausePage&&G.pausePage!=='main')pausePage();else G.state='play';
    return true;
  }
  const actions=pauseActions(),sel=G.pauseSel||0;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k)){
    const delta=k==='ArrowUp'?-2:k==='ArrowDown'?2:k==='ArrowLeft'?-1:1;
    G.pauseSel=(sel+delta+actions.length)%actions.length;SFX.select();return true;
  }
  if(k==='Enter'||k===' '){actions[sel].run();return true;}
  return false;
}
function pauseButton(action,i,x,y,w=412,h=48){
  uiButton(action.label,x,y,w,h,action.run);
  if(i===(G.pauseSel||0)){
    menuCtx.strokeStyle=MENU_INK.gold;menuCtx.lineWidth=2;menuCtx.strokeRect(x+4,y+4,w-8,h-8);
  }
}
function renderPause(){
  menuReady=true;menuHitRegions=[];
  menuCtx.clearRect(0,0,960,540);menuCtx.fillStyle='#131626';menuCtx.fillRect(0,0,960,540);
  uiPanel(24,20,912,500);
  const page=G.pausePage||'main',actions=pauseActions();
  uiText(page==='settings'?'Settings':page==='controls'?'Controls':'Paused',480,40,MENU_INK.gold,22,'center');
  uiText(G.focusPaused?'Focus lost. Resume when ready.':'Combat and clocks paused.',56,82,MENU_INK.muted,14);
  if(page==='controls'){
    pauseButton(actions[0],0,724,70,180,34);
    const bindings=[['WASD / Arrow keys','Move'],['Shift / Space','Roll (double-tap on touch)'],['E / Enter / Space','Talk or interact'],['M / Tab','Map'],['J','Quest journal'],['C','Codex (once unlocked)'],['H','Recall home'],['Esc / P','Pause or resume'],['V','Toggle sword aim'],['?','Pressure and clocks'],['F','Fullscreen'],['K','Performance']];
    bindings.forEach(([key,label],i)=>{uiText(key,56,124+i*24,MENU_INK.gold,14);uiText(label,420,124+i*24,MENU_INK.body,14);});
    uiParagraph('Attacks fire automatically. Manual sword aim follows the mouse. Space talks when someone is near, otherwise it rolls. On touch screens, drag to move and tap buttons to interact.',56,426,848,MENU_INK.body,14,22);
  }else{
    actions.forEach((action,i)=>pauseButton(action,i,i===8?568:56+(i%2)*436,i===8?360:118+Math.floor(i/2)*62,i===8?336:412,i===8?34:48));
    if(page==='settings'){
      uiParagraph('Auto sword aim targets the nearest enemy. Manual aim follows the mouse pointer. V also toggles this setting during play.',56,272,848,MENU_INK.body,14,22);
      uiParagraph('Fullscreen fits the game to your display. Reduced motion follows your system preference.',56,366,848,MENU_INK.muted,14,22);
    }else{
      uiParagraph('Recall asks first, then flies you home at once. Nothing can interrupt it.',56,366,484,MENU_INK.body,14,22);
      uiParagraph('Home, death and Title bank acorns, clears and mastery. Only home secures discoveries. Expedition powers reset.',56,414,848,MENU_INK.body,14,22);
      uiText('RELOAD: KEEP UNLOCKS; LOSE THIS UNBANKED EXPEDITION.',480,470,MENU_INK.muted,14,'center');
    }
  }
  uiText('ARROWS / TAB: SELECT   ENTER: OPEN   ESC: '+(page==='main'?'RESUME':'BACK'),480,496,MENU_INK.muted,12,'center');
}
