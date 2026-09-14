// ------------------------------------------------------------ assets
const sheets = {};
function whiten(img) {
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
  const g = c.getContext('2d'); g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
  return c;
}
class Sheet {
  constructor(m, img) {
    this.m = m; this.img = img; this.sourceW = m.w; this.sourceH = m.h;
    this.w = m.w / (m.pixelDensity || 1); this.h = m.h / (m.pixelDensity || 1); this.anims = {};
    for (const a of m.anims) this.anims[a.name] = a;
    this.first = m.anims[0]; this.white = whiten(img);
  }
  anim(n) { return this.anims[n] || this.first; }
  frame(n, t) {
    const a = this.anim(n), len = a.to - a.from + 1;
    if (a.durations) {
      const total = a.durations.reduce((sum, d) => sum + d, 0);
      let elapsed = a.loop ? t % total : Math.min(t, total);
      for (let i = 0; i < len - 1; i++) {
        if (elapsed < a.durations[i]) return a.from + i;
        elapsed -= a.durations[i];
      }
      return a.to;
    }
    let i = Math.floor(t / a.dur); i = a.loop ? i % len : Math.min(i, len - 1); return a.from + i;
  }
  done(n, t) {
    const a = this.anim(n);
    const total = a.durations ? a.durations.reduce((sum, d) => sum + d, 0) : (a.to - a.from + 1) * a.dur;
    return !a.loop && t >= total;
  }
  draw(n, t, x, y, o) { this.drawFrame(this.frame(n, t), x, y, o); }
  drawFrame(f, x, y, o = {}) {
    const img = o.white ? this.white : this.img, w = this.w, h = this.h, sw = this.sourceW, sh = this.sourceH;
    if (o.flip || o.rot || o.alpha != null || o.scale) {
      ctx.save();
      if (o.alpha != null) ctx.globalAlpha = o.alpha;
      ctx.translate(Math.round(x), Math.round(y));
      if (o.rot) ctx.rotate(o.rot);
      if (o.flip) ctx.scale(-1, 1);
      if (o.scale) ctx.scale(o.scale, o.scale);
      ctx.drawImage(img, f * sw, 0, sw, sh, -w / 2, -h / 2, w, h);
      ctx.restore();
    } else ctx.drawImage(img, f * sw, 0, sw, sh, Math.round(x - w / 2), Math.round(y - h / 2), w, h);
  }
}
function loadAll() {
  return Promise.all([loadAtlasArt(), ...A.manifest.map(m => new Promise(res => {
    const img = new Image(); img.onload = () => { sheets[m.name] = new Sheet(m, img); res(); }; img.src = A.images[m.name];
  }))]);
}
