// ------------------------------------------------------------ helpers
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(rnd(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const fmtTime = s => { s = Math.max(0, Math.floor(s)); const m = Math.floor(s / 60), r = s % 60; return `${m}:${r < 10 ? '0' : ''}${r}`; };
function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function text(str, x, y, color = '#fff', size = 8, align = 'left', shadow = true) {
  str=progressText(str);
  ctx.font = `${size}px "Press Start 2P", monospace`; ctx.textAlign = align; ctx.textBaseline = 'top';
  if (shadow) { ctx.fillStyle = '#181425'; ctx.fillText(str, x + 1, y + 1); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
function drawPanel(x, y, w, h, sel) { drawPanel9('ui_panel', sel ? 'selected' : 'normal', x, y, w, h); }
function drawPanel9(sheet, anim, x, y, w, h) {
  const s = sheets[sheet], sx = s.anim(anim).from * 24, b = 4, img = s.img, mid = 24 - 2 * b;
  const cols = [[0, b, x, b], [b, mid, x + b, w - 2 * b], [24 - b, b, x + w - b, b]];
  const rows = [[0, b, y, b], [b, mid, y + b, h - 2 * b], [24 - b, b, y + h - b, b]];
  for (const r of rows) for (const c of cols) ctx.drawImage(img, sx + c[0], r[0], c[1], r[1], c[2], r[2], c[3], r[3]);
}
function wrap(str, maxChars) {
  const out = [], words = str.split(' '); let line = '';
  for (const w of words) { if ((line + ' ' + w).trim().length > maxChars) { out.push(line.trim()); line = w; } else line += ' ' + w; }
  if (line.trim()) out.push(line.trim()); return out;
}
function dim(a = 0.72) { ctx.fillStyle = `rgba(24,20,37,${a})`; ctx.fillRect(0, 0, W, H); }
