const fontReady = (document.fonts && document.fonts.load) ? document.fonts.load('8px "Press Start 2P"').catch(() => 0) : Promise.resolve();
Promise.all([loadAll(), Promise.race([fontReady, new Promise(r => setTimeout(r, 2500))])]).then(() => {
  document.getElementById('loading').hidden = true; canvas.focus(); if (!HEADLESS) requestAnimationFrame(loop);
});
