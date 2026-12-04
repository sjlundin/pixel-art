// ------------------------------------------------------------ input
const keys = {};
let touch = null, lastTap = 0;
let manualSwordAim = false, aimPointer = null, aimCamera = { x: 0, y: 0 };
manualSwordAim = store.get('meadow-manual-sword-aim') === 'true';
function toggleSwordAim() {
  manualSwordAim = !manualSwordAim; touch = null;
  store.set('meadow-manual-sword-aim', String(manualSwordAim));
}
function readAimPointer(e) {
  if(e.pointerType==='touch')return;
  const p=canvasPos(e);aimPointer=screen==='run'&&G?.state==='play'&&!HUB.menu&&!fieldControlAt(p)?p:null;
}
addEventListener('keydown', e => {
  if(HUB.menu && ['Enter','Escape','Backspace'].includes(e.key))e.preventDefault();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function resetHeldInput(){
  for(const key in keys)delete keys[key];
  if(touch&&canvas.hasPointerCapture?.(touch.id))canvas.releasePointerCapture(touch.id);
  touch=null;aimPointer=null;atlas.drag=null;
}
function loseFocus(){
  resetHeldInput();
  if(screen==='run'&&G?.state==='play'&&!HUB.menu){G.state='pause';pausePage();G.focusPaused=true;}
}
addEventListener('blur',loseFocus);
document.addEventListener('visibilitychange',()=>{if(document.hidden)loseFocus();});
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); resetHeldInput(); const p = canvasPos(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (screen === 'files') { menuClick(p); return; }
  if(G.openingThought&&G.state==='play'){dismissOpeningThought();return;}
  if(G.waypointTutorial&&G.state==='play'){dismissWaypointTutorial();openWorldMap();return;}
  if (HUB.menu) { menuClick(p); return; }
  if (G.state === 'recall') return;
  if (G.state === 'recallAsk') { keeperCanvasClick(p); return; }
  if (G.state === 'performance') { keeperCanvasClick(p); return; }
  if (menuReady && ['choice','over','clear'].includes(G.state) && inRect({x:p.x*2,y:p.y*2},performanceOutcomeRect())) { openPerformance(); return; }
  if (G.state === 'journal') { journalClick(p); return; }
  if (G.state === 'map') { atlasPointerDown(e,p); return; }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } else if (inRect(p, rerollRect())) reroll(); return; }
  if (G.state === 'choice') { const i = choiceBtnAt(p); if (i >= 0) { G.choice.sel = i; onPress('Enter'); } return; }
  if (G.state === 'pause') { keeperCanvasClick(p); return; }
  if (G.state === 'pressure') { keeperCanvasClick(p); return; }
  if (G.state === 'play') { const key=fieldControlAt(p); if(key){onPress(key);return;} }
  if (G.state !== 'play') { onPress('Enter'); return; }
  readAimPointer(e);
  if (e.pointerType === 'touch') { const now = performance.now(); if (now - lastTap < 260 && tryRoll()) { lastTap = 0; } else lastTap = now; }
  if (manualSwordAim && e.pointerType !== 'touch') return;
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { atlasPointerMove(e); readAimPointer(e); if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
canvas.addEventListener('pointerleave', () => { aimPointer = null; });
const endTouch = e => { if (!touch || e.pointerId !== touch.id) return; touch = null; };
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
canvas.addEventListener('lostpointercapture',endTouch);
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

function onPress(k) {
  const before=G?.state,menu=HUB.menu;
  routePress(k);
  if(before!==G?.state||menu!==HUB.menu){resetHeldInput();if(G&&G.state!=='pause')G.focusPaused=false;}
}
function routePress(k) {
  if(screen==='run'&&G?.openingThought&&G.state==='play'){
    if(['enter','escape',' '].includes(k.toLowerCase()))dismissOpeningThought();
    return;
  }
  if(screen==='run'&&G?.waypointTutorial&&G.state==='play') {
    if(['m','tab','enter','escape',' '].includes(k.toLowerCase())){
      dismissWaypointTutorial();
      if(k.toLowerCase()==='m'||k==='Tab')openWorldMap();
    }
    return;
  }
  if (screen === 'title') { if (k === 'Enter' || k === ' ') { SFX.select(); openFiles(); } return; }
  if (screen === 'files') { filesPress(k); return; }
  if (HUB.menu) { hubPress(k); return; }
  if (G.state === 'recall') return;                    // nothing interrupts the flight home
  if (G.state === 'itemget') { if (['Enter', ' ', 'e', 'E', 'Escape'].includes(k)) closeItemGet(); return; }
  if (G.state === 'recallAsk') { recallAskPress(k); return; }
  if (G.state === 'performance') { performancePress(k); return; }
  if (k.toLowerCase() === 'k') { openPerformance(); return; }
  if(G.state==='pause'&&pausePress(k))return;
  if(G.state==='pressure'){if(['Escape','Enter','?','p'].includes(k))closePressure();return;}
  if(k==='?'&&['play','pause','map'].includes(G.state)){openPressure();return;}
  if (G.state === 'over' || G.state === 'clear') { if ((k === 'Enter' || k === ' ') && (G.state === 'clear' ? G.clearT > 1 : true)) { SFX.select(); returnToWard(); } return; }
  if (G.state === 'levelup') {
    if (k === '1' || k === '2' || k === '3') { G.sel = +k - 1; applyChoice(); }
    else if (k === 'ArrowLeft' || k === 'a' || k === 'ArrowUp' || k === 'w') { G.sel = (G.sel + 2) % 3; SFX.select(); }
    else if (k === 'ArrowRight' || k === 'd' || k === 'ArrowDown' || k === 's') { G.sel = (G.sel + 1) % 3; SFX.select(); }
    else if (k === 'r' || k === 'R') reroll();
    else if (k === 'Enter' || k === ' ') applyChoice();
    return;
  }
  if (G.state === 'choice') {
    if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','a','d','w','s'].includes(k)) G.choice.sel = 1 - G.choice.sel;
    else if (k === 'Escape') continueExpedition();
    else if (k === 'Enter' || k === ' ') { if (G.choice.sel === 1) continueExpedition(); else goHome(); }
    return;
  }
  if (G.state === 'journal') { journalPress(k); return; }
  if (k.toLowerCase() === 'j' && ['play','pause','map'].includes(G.state)) { openJournal(); return; }
  if (G.state === 'map' && k.toLowerCase() === 'h') { startRecall(); return; }
  if (G.state === 'map' && atlasPress(k)) return;
  const lk = k.toLowerCase();
  if (lk === 'h' && ['play','pause'].includes(G.state)) { startRecall(); return; }
  if (lk === 'c' && G.state === 'play' && !G.bossIntro) { openCodex(); return; }
  if (lk === 'q' && G.state === 'play' && SLICE) { throwEmber(); return; }   // the Ember Lantern (field.js)
  if (lk === 'v' && (G.state === 'play' || G.state === 'pause')) { toggleSwordAim(); return; }
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play'||G.state==='pause') { openWorldMap(); SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if ((lk === 'e' || k === 'Enter' || k === ' ') && G.state === 'play') {
    if (G.bossIntro) return;
    if (HUB.near) { openKeeper(HUB.near); return; }
    if (G.nearHome) { openChoice(true); return; }
    if (G.ringAsk) { G.ringAsk = false; wakeBosses(false); return; }   // call a beaten guardian out again (spawning.js)
    if (G.nearGate && travelGate(G.nearGate)) return;
  }
  if ((k === 'Shift' || k === ' ') && G.state === 'play') { tryRoll(); return; }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') { G.state = 'pause';pausePage(); } else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') startRecall();
  else if (G.state === 'pause' && lk === 't') { endRun(false); SFX.select(); toTitle(); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) { for (let i = 0; i < 3; i++) if (inRect(p, choiceRect(i))) return i; return -1; }
function choiceRect(i) { return { x: 30, y: 53 + i * 58, w: 420, h: 54 }; }
function rerollRect() { return { x: 155, y: 234, w: 170, h: 19 }; }
function choiceBtnRect(i = 0) { return { x: 40 + i * 210, y: 168, w: 190, h: 40 }; }
function choiceBtnAt(p) { for (let i=0;i<2;i++) if(inRect(p,choiceBtnRect(i))) return i; return -1; }
