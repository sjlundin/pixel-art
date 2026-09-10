// Portal: pick where to set out. The meadow is always open; a region you have cleared and carried home is charted and
// can be started from directly (its difficulty from minute one). The right half shows the realm at a glance.
function drawPortalMenu(m) {
  const hd = HEROES[META.hero], k = REGION_ORDER[m.sel], S = REGIONS[k], open = regionOpen(k), st = META.regions[k];
  const bx = 250, by = 42, bw = 60, bh = 34;
  text('THE REALM', bx + (bw * 3 + 8) / 2, by - 12, '#8b9bb4', 6, 'center');
  const box = (key, col, row) => {
    const R = REGIONS[key], x = bx + col * (bw + 4), y = by + row * (bh + 4), o = regionOpen(key), seen = regionSeen(key), fut = !!R.future, sel = key === k;
    ctx.fillStyle = fut ? '#1a1c2c' : o ? R.minimap.grass : '#262b44';
    if (o && !fut) ctx.globalAlpha = 0.45; ctx.fillRect(x, y, bw, bh); ctx.globalAlpha = 1;
    ctx.strokeStyle = sel ? '#fee761' : fut ? '#3a4466' : o ? '#63c74d' : '#5a6988'; if (fut) ctx.setLineDash([2, 2]); ctx.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1); ctx.setLineDash([]);
    const nm = fut || o || seen ? R.name : '? ? ?';
    wrap(nm, 11).slice(0, 2).forEach((l, i) => text(l, x + bw / 2, y + 4 + i * 7, sel ? '#fee761' : fut ? '#5a6988' : o ? '#ffffff' : '#8b9bb4', 5, 'center'));
    if (fut) text('SOMEDAY', x + bw / 2, y + bh - 9, '#5a6988', 5, 'center');
    else if (o) text(regionClears(key) ? `CLEARED x${regionClears(key)}` : 'START HERE', x + bw / 2, y + bh - 9, '#63c74d', 5, 'center');
    else sheets.ui_lock.draw('locked', 0, x + bw / 2, y + bh - 7);
  };
  box('hollow', 0, 0); box('frost', 1, 0); box('sky', 2, 0); box('meadow', 0, 1); box('dunes', 1, 1); box('volcano', 2, 1);
  for (const g of GATES) if (!g.sealed) {   // gates between the boxes: red until the far side is charted
    const A = REGIONS[g.a], B = REGIONS[g.b], ax = bx + (A.at[0] / 5) * (bw + 4) + bw / 2, ay = by + (A.at[1] / 4) * (bh + 4) + bh / 2, cx2 = bx + (B.at[0] / 5) * (bw + 4) + bw / 2, cy2 = by + (B.at[1] / 4) * (bh + 4) + bh / 2;
    ctx.fillStyle = regionOpen(g.a) && regionOpen(g.b) ? '#63c74d' : regionOpen(g.a) || regionOpen(g.b) ? '#feae34' : '#e43b44';
    ctx.fillRect(Math.round((ax + cx2) / 2) - 2, Math.round((ay + cy2) / 2) - 2, 4, 4);
  }
  text('GREEN: CHARTED   LOCK: REACH IT THROUGH THE REALM', bx + (bw * 3 + 8) / 2, by + 2 * (bh + 4) + 2, '#5a6988', 5, 'center');
  // left: the selected start point
  const lx = 136;
  text(`${m.sel + 1} / ${REGION_ORDER.length}`, lx, 30, '#8b9bb4', 6, 'center');
  sheets.ui_glyph.draw(m.sel > 0 ? 'arrow_sel' : 'arrow', 0, 48, 60, { flip: true, scale: 2 }); sheets.ui_glyph.draw(m.sel < REGION_ORDER.length - 1 ? 'arrow_sel' : 'arrow', 0, 224, 60, { scale: 2 });
  text(open || regionSeen(k) ? S.name : '? ? ?', lx, 42, open ? '#fee761' : '#8b9bb4', 10, 'center');
  text(`TIER ${S.tier}`, lx, 56, '#c0cbdc', 6, 'center');
  if (open) {
    wrap(S.quest.toUpperCase(), 26).forEach((l, i) => text(l, lx, 66 + i * 8, '#c0cbdc', 6, 'center'));
    S.bosses.forEach((b, i) => { const x = lx + (i - (S.bosses.length - 1) / 2) * 40; sheets.shadow.draw('idle', 0, x, 108, { scale: 2 }); sheets[b].draw('walk', HUB.t * 1000, x, 94); });
    text(`${fmtTime(S.limit)} UNTIL NIGHTFALL THERE`, lx, 124, '#c0cbdc', 6, 'center');
    text(`FIRST CLEAR +${S.bonus[0]} ACORNS   AGAIN +${S.bonus[1]}`, lx, 134, '#c0cbdc', 6, 'center');
    text(st ? `CLEARED x${st.clears}   BEST ${fmtTime(st.best)}` : 'NEVER CLEARED', lx, 146, st ? '#63c74d' : '#e43b44', 6, 'center');
  } else {
    sheets.ui_lock.draw('locked', 0, lx, 92, { scale: 2 });
    wrap(regionSeen(k) ? `CLEAR ${REGIONS[S.req].name}, PRESS ON THROUGH ITS GATE, CLEAR THIS REGION AND BRING IT HOME` : 'NOBODY FROM THE VILLAGE HAS SEEN THIS PLACE', 30).forEach((l, i) => text(l, lx, 116 + i * 9, '#e43b44', 6, 'center'));
  }
  const packed = [];
  for (const shop in SHOPS) for (const it of SHOPS[shop]) if (META.boosts[it.key]) packed.push(it.name.toUpperCase());
  sheets.shadow.draw('idle', 0, 56, 178, { scale: 2 }); sheets[hd.sheet].draw('walk', HUB.t * 1000, 56, 162, { scale: 2 }); text(hd.name.toUpperCase(), 56, 186, '#fee761', 5, 'center');
  text(packed.length ? 'PACKED: ' + packed.join(', ') : 'NOTHING PACKED. BRANN AND MORREL SELL RUN BOOSTS.', 250, 162, '#c0cbdc', 6, 'center');
  const blessed = STAT_ORDER.filter(k => statLv(k) > 0);
  let x = 250 - blessed.length * 10;
  for (const k of blessed) { sheets[STATS[k].sheet || 'ui_stat'].draw(k, 0, x + 4, 180); text(String(statLv(k)), x + 10, 176, '#63c74d', 6); x += 20; }
  if (!blessed.length) text('NO BLESSINGS YET. SERA AT THE SHRINE HAS SOME.', 250, 176, '#8b9bb4', 6, 'center');
  text(`WEAPON SLOTS ${maxWeapons()}   REROLLS ${statLv('reroll')}`, 250, 190, '#8b9bb4', 6, 'center');
}

