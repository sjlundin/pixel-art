// back to the title (and from there the file select). The pause-screen T action ends the expedition before calling this.
function toTitle() { endCombatStats('abandoned'); touch = null; HUB.menu = null; HUB.near = null; hideKeeperMenu(); G = null; screen = 'title'; }
// file select: three files, pick one to enter the garden; X deletes one after a second question
const FILES = { sel: 0, confirm: -1, yes: false, error: '' };
function openFiles() {
  let n = lastFile(); for (let i = 1; !n && i <= SAVE_FILES; i++) if (fileUsed(i)) n = i;
  FILES.sel = Math.max(0, n - 1); FILES.confirm = -1; FILES.yes = false; FILES.error=''; screen = 'files';
}
function pickFile(n) { useFile(n); hideKeeperMenu(); SFX.levelup(); returnToWard(); }
function askDelete(i) { if (!fileUsed(i + 1)) return; FILES.sel = i; FILES.confirm = i; FILES.yes = false; SFX.select(); }
function answerDelete(yes) { if (yes) { const ok=deleteFile(FILES.confirm + 1); FILES.error=ok?'':'DELETE FAILED. FILE KEPT. TRY AGAIN.'; if(ok)SFX.hit(); } else SFX.select(); FILES.confirm = -1; }
function filesPress(k) {
  if (FILES.confirm >= 0) {
    if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D', 'ArrowUp', 'ArrowDown', 'w', 's', 'W', 'S', 'Tab'].includes(k)) { FILES.yes = !FILES.yes; SFX.select(); }
    else if (k === 'Enter' || k === ' ') answerDelete(FILES.yes);
    else if (k === 'Escape' || k === 'Backspace') answerDelete(false);
    return;
  }
  if (k === 'ArrowUp' || k === 'w' || k === 'W') { FILES.sel = (FILES.sel + SAVE_FILES - 1) % SAVE_FILES; SFX.select(); }
  else if (k === 'ArrowDown' || k === 's' || k === 'S') { FILES.sel = (FILES.sel + 1) % SAVE_FILES; SFX.select(); }
  else if (k === 'Enter' || k === ' ') pickFile(FILES.sel + 1);
  else if (k === 'Delete' || k === 'x' || k === 'X') askDelete(FILES.sel);
  else if (k === 'Escape' || k === 'Backspace') { hideKeeperMenu(); screen = 'title'; SFX.select(); }
}
function renderFiles(dt) { title.t += dt; drawTitleWorld(Math.round(title.t * 20), 0); dim(0.5); renderFileSelect(dt); }
// title screen
const title = { t: 0, parade: [] };
function renderTitle(dt) {
  title.t += dt;
  drawTitleWorld(Math.round(title.t * 20), 0);
  dim();
  if (title.parade.length === 0) { ['shroomp', 'slime', 'bat', 'ghost', 'skeleton', 'spiny', 'crab', 'beetle', 'imp'].forEach((n, i) => title.parade.push({ n, x: 300 + i * 36, at: i * 137 })); }
  for (const e of title.parade) {
    e.x -= dt * 24; e.at += dt * 1000; if (e.x < -20) e.x = W + 60;
    sheets.shadow.draw('idle', 0, e.x, 214);
    sheets[e.n].draw('walk', e.at, e.x, 207 + (ETYPES[e.n].fly ? Math.sin(e.at / 150) * 2 : 0), { flip: true, alpha: ETYPES[e.n].alpha });
  }
  sheets.shadow.draw('idle', 0, 120, 216, { scale: 2 });
  sheets[HEROES[META.hero].sheet].draw('walk', title.t * 1000, 120, 192, { scale: 2 });
  sheets.king_shroomp.draw('walk', title.t * 1000, W - 60, 190, { flip: true });
  sheets.ui_logo.draw('logo', 0, W / 2, 62, { scale: 3 });
  sheets.star.draw('fly', title.t * 1000, W / 2 - 160, 62); sheets.star.draw('fly', title.t * 1000 + 100, W / 2 + 160, 62);
  text('2.0 THE REALM', W / 2 + 128, 92, '#c0cbdc', 8, 'center');
  if ((title.t * 2 | 0) % 2 === 0) text('PRESS ENTER OR TAP TO ENTER THE MAPLE GARDEN', W / 2, 126, '#c0cbdc', 8, 'center');
  text('WASD / ARROWS: MOVE  -  SHIFT: ROLL  -  AUTO ATTACK', W / 2, 144, '#8b9bb4', 6, 'center');
  text('V: SWORD AIM  -  M: MAP  -  E: TALK', W / 2, 153, '#8b9bb4', 6, 'center');
  text(SLICE ? 'EXPLORE THE FIELD. GROW IN THE ARENAS. EARN TOOLS THAT OPEN THE WORLD.'
    : 'CLEAR REGIONS TO GROW. CARRY WOODS DISCOVERIES HOME TO SECURE THEM.', W / 2, 165, '#8b9bb4', 6, 'center');
}


