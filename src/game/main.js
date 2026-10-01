// ------------------------------------------------------------ main loop
let last = 0;
function loop(ts) {
  serviceStorage(ts);
  const dt = Math.min(0.05, (ts - last) / 1000 || 0.016); last = ts;
  ctx.imageSmoothingEnabled = false;
  if (screen === 'title') renderTitle(dt);
  else if (screen === 'files') renderFiles(dt);
  else { if (G.fast && !G.bossIntro) { for (let i = 0; i < 4 && G && screen === 'run'; i++) { update(dt); if (G.bossIntro) break; } } else update(dt); if (G && screen === 'run') render(); }
  present();
  requestAnimationFrame(loop);
}
// Fullscreen fit: the visible canvas fills the viewport (letterboxed only for aspect), CSS-scaled from an integer
// upscale of the 960x540 backbuffer (480x270 logical coordinates). Integer fit -> pixelated; fractional fit -> smooth-scale the integer upscale
// ("sharp bilinear"), which keeps pixels crisp without the shimmer of pixelated fractional scaling.
let scaleK = 1;
function fit() {
  const noticeHeight=saveNotice&&!saveNotice.hidden?saveNotice.getBoundingClientRect().height||64:0;
  document.body.style.paddingBottom=noticeHeight+'px';
  const s = Math.min(innerWidth / W, Math.max(1,innerHeight-noticeHeight) / H) || 1;
  const k = Math.min(8, Math.max(2, 2 * Math.ceil((s * (devicePixelRatio || 1) - 0.02) / 2))); // integer upscale for both world and 2x menu layer
  if (k !== scaleK || canvas.width !== W * k) { scaleK = k; canvas.width = W * k; canvas.height = H * k; }
  const integer = Math.abs(s - Math.round(s)) < 0.02;
  canvas.style.imageRendering = integer ? 'pixelated' : 'auto';
  canvas.style.width = Math.floor(W * s) + 'px'; canvas.style.height = Math.floor(H * s) + 'px';
  present();
}
function present() {
  // The browser fullscreen button must not cover menu close controls at compact sizes.
  const fullscreenControl=document.getElementById('fs');if(fullscreenControl)fullscreenControl.hidden=menuReady;
  cctx.imageSmoothingEnabled = false; cctx.drawImage(back, 0, 0, W * scaleK, H * scaleK);
  if (menuReady && (screen === 'files' || HUB.menu || ['performance','pressure','pause','levelup','map','journal','choice','recallAsk','over','clear'].includes(G?.state))) cctx.drawImage(menuCanvas, 0, 0, W * scaleK, H * scaleK);
}
addEventListener("resize", fit); fit();
// fullscreen: [ ] button (top right, hides when the mouse is idle) or the F key; ESC / F leaves again
const fsBtn = document.getElementById('fs');
function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  canvas.focus();
}
if (fsBtn) fsBtn.addEventListener('click', toggleFullscreen);
document.addEventListener('fullscreenchange', () => { if (fsBtn) fsBtn.textContent = document.fullscreenElement ? '><' : '[ ]'; fit(); });
let idleT = 0;
function wake() { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => document.body.classList.add('idle'), 2500); }
addEventListener('pointermove', wake); addEventListener('pointerdown', wake); wake();
