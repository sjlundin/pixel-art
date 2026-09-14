// ------------------------------------------------------------ input
const keys = {};
let touch = null;
let manualSwordAim = false, aimPointer = null, aimCamera = { x: 0, y: 0 };
try { manualSwordAim = localStorage.getItem('meadow-manual-sword-aim') === 'true'; } catch (_) {}
function toggleSwordAim() {
  manualSwordAim = !manualSwordAim; touch = null;
  try { localStorage.setItem('meadow-manual-sword-aim', String(manualSwordAim)); } catch (_) {}
}
function readAimPointer(e) { if (e.pointerType !== 'touch') aimPointer = canvasPos(e); }
addEventListener('keydown', e => {
  if(HUB.menu && ['Enter','Escape','Backspace'].includes(e.key))e.preventDefault();
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'].includes(e.key)) e.preventDefault();
  keys[e.key.toLowerCase()] = true; audioInit();
  if (!e.repeat && !DBG && e.key.toLowerCase() === 'f') { toggleFullscreen(); return; }
  if (!e.repeat) onPress(e.key);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
function canvasPos(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
canvas.addEventListener('pointerdown', e => {
  audioInit(); canvas.focus(); const p = canvasPos(e);
  readAimPointer(e);
  if (screen === 'title') { onPress('Enter'); return; }
  if (screen === 'files') { menuClick(p); return; }
  if(G.openingThought&&G.state==='play'){dismissOpeningThought();return;}
  if(G.waypointTutorial&&G.state==='play'){dismissWaypointTutorial();openWorldMap();return;}
  if (HUB.menu) { menuClick(p); return; }
  if (G.state === 'map') { atlasPointerDown(e,p); return; }
  if (G.state === 'levelup') { const i = choiceAt(p); if (i >= 0) { G.sel = i; onPress('Enter'); } else if (inRect(p, rerollRect())) reroll(); return; }
  if (G.state === 'choice') { const i = choiceBtnAt(p); if (i >= 0) { G.choice.sel = i; onPress('Enter'); } return; }
  if (G.state === 'pause' && p.y >= H / 2 + 52 && p.y <= H / 2 + 80) { toggleSwordAim(); return; }
  if (G.state === 'play' && p.x > W - 30 && p.y < 30) { onPress('m'); return; }
  if (G.state === 'play' && (G.nearHome || HUB.near || G.nearGate) && p.y > H - 40) { onPress('Enter'); return; }
  if (G.state !== 'play') { onPress('Enter'); return; }
  if (manualSwordAim && e.pointerType !== 'touch') return;
  touch = { ox: p.x, oy: p.y, x: p.x, y: p.y, id: e.pointerId, t: 0 }; canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => { atlasPointerMove(e); readAimPointer(e); if (touch && e.pointerId === touch.id) { const p = canvasPos(e); touch.x = p.x; touch.y = p.y; } });
canvas.addEventListener('pointerleave', () => { aimPointer = null; });
const endTouch = e => { if (!touch || e.pointerId !== touch.id) return; touch = null; };
canvas.addEventListener('pointerup', endTouch); canvas.addEventListener('pointercancel', endTouch);
const inRect = (p, r) => p.x >= r.x && p.x < r.x + r.w && p.y >= r.y && p.y < r.y + r.h;

function onPress(k) {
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
    if (k === 'Enter' || k === ' ') goHome();
    return;
  }
  if (G.state === 'map' && atlasPress(k)) return;
  const lk = k.toLowerCase();
  if (lk === 'c' && G.state === 'play' && !G.bossIntro) { openCodex(); return; }
  if (lk === 'v' && (G.state === 'play' || G.state === 'pause')) { toggleSwordAim(); return; }
  if (lk === 'm' || k === 'Tab') { if (G.state === 'play'||G.state==='pause') { openWorldMap(); SFX.select(); } else if (G.state === 'map') G.state = 'play'; return; }
  if ((lk === 'e' || k === 'Enter' || k === ' ') && G.state === 'play') {
    if (G.bossIntro) return;
    if (HUB.near) { openKeeper(HUB.near); return; }
    if (G.nearHome) { openChoice(true); return; }
    if (G.nearGate && travelGate(G.nearGate)) return;
  }
  if (lk === 'p' || k === 'Escape') { if (G.state === 'play') G.state = 'pause'; else if (G.state === 'pause' || G.state === 'map') G.state = 'play'; }
  else if ((G.state === 'pause' || G.state === 'map') && (k === 'Enter' || k === ' ')) G.state = 'play';
  else if (G.state === 'pause' && lk === 'q') { endRun(false); SFX.select(); returnToWard(); }
  else if (G.state === 'pause' && lk === 't') { endRun(false); SFX.select(); toTitle(); }
  else if (DBG && lk === 'f') G.fast = !G.fast;
  else if (DBG && lk === 'b') G.bot = G.bot ? null : { goAt: 200 };
}
function choiceAt(p) { for (let i = 0; i < 3; i++) if (inRect(p, choiceRect(i))) return i; return -1; }
function choiceRect(i) { return { x: 30, y: 53 + i * 58, w: 420, h: 54 }; }
function rerollRect() { return { x: 155, y: 234, w: 170, h: 19 }; }
function choiceBtnRect() { return { x: W / 2 - 95, y: 168, w: 190, h: 40 }; }
function choiceBtnAt(p) { return inRect(p, choiceBtnRect()) ? 0 : -1; }
