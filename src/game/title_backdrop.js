// ------------------------------------------------------------ title backdrop (infinite meadow, scrolls forever)
const TS = 16, CH = 8;
function chunkRect(cx, cy) {
  if (hash(cx, cy, 7) > 0.42) return null;
  const w = 3 + Math.floor(hash(cx, cy, 8) * 4), h = 3 + Math.floor(hash(cx, cy, 9) * 3);
  return { x: cx * CH + Math.floor(hash(cx, cy, 10) * (CH - w + 1)), y: cy * CH + Math.floor(hash(cx, cy, 11) * (CH - h + 1)), w, h };
}
function isDirt(tx, ty) {
  const r = chunkRect(Math.floor(tx / CH), Math.floor(ty / CH));
  return !!r && tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h;
}
// autotile name for a "filled" tile given which neighbours are outside the fill
function edgeName(base, prefix, n, e, s, w, ne, se, sw, nw) {
  if (n && e) return prefix + '_ne'; if (e && s) return prefix + '_se'; if (s && w) return prefix + '_sw'; if (w && n) return prefix + '_nw';
  if (n) return prefix + '_n'; if (e) return prefix + '_e'; if (s) return prefix + '_s'; if (w) return prefix + '_w';
  if (ne) return prefix + '_in_ne'; if (se) return prefix + '_in_se'; if (sw) return prefix + '_in_sw'; if (nw) return prefix + '_in_nw';
  return base;
}
const titleCache = new Map();
function titleTile(tx, ty) {
  const key = tx + ',' + ty; let t = titleCache.get(key); if (t) return t;
  if (titleCache.size > 20000) titleCache.clear();
  const T = sheets.tiles, an = n => T.anims[n].from;
  t = { ground: an('grass1'), decal: -1, prop: null };
  if (isDirt(tx, ty)) {
    const D = (x, y) => !isDirt(x, y);
    t.ground = an(edgeName('dirt', 'path', D(tx, ty - 1), D(tx + 1, ty), D(tx, ty + 1), D(tx - 1, ty), D(tx + 1, ty - 1), D(tx + 1, ty + 1), D(tx - 1, ty + 1), D(tx - 1, ty - 1)));
  } else {
    const r = hash(tx, ty, 1);
    if (r < 0.010) t.prop = 'tree'; else if (r < 0.022) t.prop = 'bush'; else if (r < 0.030) t.prop = 'rock';
    else if (r < 0.034) t.prop = 'sign'; else if (r < 0.040) t.prop = 'stump'; else if (r < 0.045) t.prop = 'fence';
    else if (r < 0.075) t.decal = an('tallgrass'); else if (r < 0.095) t.decal = an('mushrooms');
    else if (r < 0.16) t.ground = an('grass3'); else if (r < 0.40) t.ground = an('grass2');
  }
  titleCache.set(key, t); return t;
}
function drawTitleWorld(camx, camy) {
  const T = sheets.tiles, tw = T.w, props = [];
  const x0 = Math.floor(camx / TS) - 1, y0 = Math.floor(camy / TS) - 2, x1 = Math.ceil((camx + W) / TS) + 1, y1 = Math.ceil((camy + H) / TS) + 1;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const t = titleTile(tx, ty), px = tx * TS - camx, py = ty * TS - camy;
    ctx.drawImage(T.img, t.ground * tw, 0, 16, 16, px, py, 16, 16);
    if (t.decal >= 0) ctx.drawImage(T.img, t.decal * tw, 0, 16, 16, px, py, 16, 16);
    if (t.prop) props.push({ prop: t.prop, x: tx * TS + 8 - camx, ty, py });
  }
  for (const it of props) {
    if (it.prop === 'tree') sheets.tree.drawFrame(0, it.x, it.py - 8);
    else ctx.drawImage(T.img, T.anims[it.prop].from * 16, 0, 16, 16, it.x - 8, it.py, 16, 16);
  }
}

