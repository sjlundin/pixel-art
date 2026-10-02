// ------------------------------------------------------------ render (run)
function drawMap(camx, camy) {
  const M = G.map;
  const x0 = Math.max(0, Math.floor(camx / TS)), y0 = Math.max(0, Math.floor(camy / TS));
  const x1 = Math.min(M.tw - 1, Math.ceil((camx + W) / TS)), y1 = Math.min(M.th - 1, Math.ceil((camy + H) / TS));
  const wf = sheets.water.frame('flow', G.time * 1000);
  const imgs = TSHEETS.map(n => sheets[n]?.img);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * M.tw + tx, px = tx * TS - camx, py = ty * TS - camy, s = M.gs[i];
    const ch=M.get(tx,ty);
    const f=s===13?M.gf[i]+Math.floor(G.time*2)%2:s===TS_WATER?wf:s===9&&'w~'.includes(ch)?sheets.mw_ground.frame(ch==='w'?'deep':'shallow',G.time*1000):M.gf[i];
    ctx.drawImage(imgs[s], f * 16, 0, 16, 16, px, py, 16, 16);
    if (M.deco[i] >= 0) ctx.drawImage(imgs[0], M.deco[i] * 16, 0, 16, 16, px, py, 16, 16);
    if (M.grass[i] >= 0) ctx.drawImage(sheets.long_grass.img, LONG_GRASS_FRAMES()[M.grass[i]] * 16, 0, 16, 16, px, py, 16, 16);
    for(const layer of M.landscape.get(i)||[]) {
      ctx.globalAlpha=layer.alpha;
      ctx.drawImage(sheets[layer.s].img,layer.f*16,0,16,16,px,py,16,16);
    }
    ctx.globalAlpha=1;
  }
}
function propShadow(p) {
  const k = p.d.shadow;
  if (!k) return;
  sheets.shadow.draw('idle', 0, p.x, (p.ty + 1) * TS - 4, { scale: k, alpha: 0.85 });
}
