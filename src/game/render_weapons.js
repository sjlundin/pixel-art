function drawSword(pr) {
  const angle = swordAngle(pr, pr.t), scale = pr.scale;
  const tip = SWORD.reach * scale;
  // Rasterize the tapered trail on the world pixel grid, like the sprite art.
  // It follows the leading blade instead of flashing a complete crescent.
  if (pr.t > SWORD.windup && pr.t < SWORD.end + 0.065) {
    const head = swordAngle(pr, Math.min(pr.t, SWORD.end));
    const tail = swordAngle(pr, Math.max(SWORD.windup, pr.t - (pr.rank >= 3 ? 0.065 : 0.045)));
    const span = Math.abs(head - tail), mid = (head + tail) / 2, bound = Math.ceil(tip);
    for (let y = -bound; y <= bound; y++) for (let x = -bound; x <= bound; x++) {
      const r = Math.hypot(x, y);
      if (r > tip || r < tip * 0.65) continue;
      const a = Math.atan2(y, x), offset = Math.atan2(Math.sin(a - mid), Math.cos(a - mid));
      if (Math.abs(offset) > span / 2) continue;
      const lead = span > 0 ? clamp(0.5 + offset * pr.swingDir / span, 0, 1) : 1;
      if (r < tip - (1 + lead * 4) * scale) continue;
      ctx.fillStyle = r > tip - scale && lead > 0.35 ? '#ffffff' : pr.rank >= 6 ? (lead > 0.2 ? '#fee761' : '#feae34') : pr.rank === 2 ? '#c0cbdc' : lead > 0.2 ? '#2ce8f5' : '#0099db';
      ctx.fillRect(Math.round(pr.x) + x, Math.round(pr.y) + y, 1, 1);
    }
  }
  sheets.slash.draw('blade', 0, pr.x + Math.cos(angle) * 8 * scale, pr.y + Math.sin(angle) * 8 * scale, { rot: angle, scale });
  if (pr.rank >= 5 && pr.t > 0.12 && pr.t < 0.27) {
    for (let i = 0; i < 3; i++) {
      const a = angle - pr.swingDir * (0.25 + i * 0.25), r = tip + 2 + i * 2;
      ctx.fillStyle = i === 0 ? '#ffffff' : '#fee761';
      ctx.fillRect(Math.round(pr.x + Math.cos(a) * r), Math.round(pr.y + Math.sin(a) * r), i === 0 ? 2 : 1, 1);
    }
  }
  // The gripping hand sits over the hilt, tying the weapon to the hero.
  ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(pr.x) - 2, Math.round(pr.y) - 2, 4, 4);
  ctx.fillStyle = '#f5cba0'; ctx.fillRect(Math.round(pr.x) - 1, Math.round(pr.y) - 1, 2, 2);
}
// All accents use integer world pixels and the existing sprite palette.
// No full-screen flashes or extra combat particles: dense loadouts stay legible.
function weaponPixel(x, y, color, size = 1) {
  ctx.fillStyle = color; ctx.fillRect(Math.round(x), Math.round(y), size, size);
}
function weaponRing(x, y, radius, color, phase = 0, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count + phase;
    weaponPixel(x + Math.cos(a) * radius, y + Math.sin(a) * radius, color);
  }
}
function drawWeaponTrail(pr) {
  if(motionPreference?.matches)return;
  if (!pr.trail || pr.trail.length < 2) return;
  const colors = pr.type === 'boomerang' && pr.ret ? ['#124e89', '#0099db', '#2ce8f5'] : WEAPON_TRAILS[pr.type];
  for (let i = 1; i < pr.trail.length; i++) {
    const a = pr.trail[i - 1], b = pr.trail[i], dx = b.x - a.x, dy = b.y - a.y;
    const steps = Math.ceil(Math.hypot(dx, dy));
    if (steps > 32) continue; // Never streak across a debug warp or a long frame.
    const color = colors[i < 2 ? 0 : i < 4 ? 1 : 2];
    for (let j = 0; j <= steps; j++) {
      const u = steps ? j / steps : 0;
      if (i === 1 && j % 2) continue;
      weaponPixel(a.x + dx * u, a.y + dy * u, color, i > 3 ? 2 : 1);
    }
  }
}
function drawWeaponAccent(pr) {
  if (pr.type === 'boomerang') {
    // Gold outbound, cyan return: read the catch path even in a crowd.
    const color = pr.ret ? '#2ce8f5' : '#fee761';
    for (let i = 0; i < 5; i++) {
      const a = pr.t * 24 - i * 0.3;
      weaponPixel(pr.x + Math.cos(a) * 10, pr.y + Math.sin(a) * 10, i === 0 ? '#ffffff' : color);
    }
  } else if (pr.type === 'bomb') {
    // The fuse ring shows the actual blast radius, with a shrinking countdown.
    const progress = clamp(pr.t / (pr.t + Math.max(0, pr.life)), 0, 1);
    weaponRing(pr.x, pr.y, pr.aoe, '#b86f50', 0, 24);
    for (let i = 0; i < Math.ceil(24 * (1 - progress)); i++) {
      const a = -Math.PI / 2 + i * Math.PI / 12;
      weaponPixel(pr.x + Math.cos(a) * pr.aoe, pr.y + Math.sin(a) * pr.aoe, '#fee761');
    }
    const flicker = Math.floor(pr.t * 24) % 3;
    weaponPixel(pr.x + 3 + flicker, pr.y - 10 - flicker, '#fee761');
    weaponPixel(pr.x + 6 - flicker, pr.y - 12, '#f77622');
  } else if (pr.type === 'lightning') {
    const radius = pr.aoe * clamp(pr.t / 0.12, 0, 1);
    weaponRing(pr.x, pr.y + 10, radius, pr.t < 0.09 ? '#ffffff' : '#fee761', 0, 20);
    // Two small forked branches make a strike feel connected to its impact.
    if (pr.t < 0.14) for (const dir of [-1, 1]) for (let i = 0; i < 9; i++)
      weaponPixel(pr.x + dir * (4 + Math.floor(i / 2)), pr.y - 8 + i, i < 4 ? '#ffffff' : '#fee761');
  } else if (pr.type === 'orb') {
    for (let i = 0; i < 2; i++) {
      const a = pr.t * 6 + i * Math.PI;
      weaponPixel(pr.x + Math.cos(a) * 6, pr.y + Math.sin(a) * 6, '#c98ee6');
    }
  }
}
function drawOrbitWeapons(key, positions, radius, speed, anim) {
  if (!positions) return;
  const ev = wEvo(key), rr = radius * G.mods.area * (ev && ev.radius || 1), sp = speed * (ev && ev.spin || 1);
  for (let i = 0; i < positions.length; i++) {
    const a = G.orbitA * sp + i * Math.PI * 2 / positions.length;
    for (let j = 5; j > 0; j--) {
      const tail = a - j * 0.085;
      weaponPixel(G.player.x + Math.cos(tail) * rr, G.player.y + Math.sin(tail) * rr,
        j > 3 ? '#8b9bb4' : key === 'star' ? '#fee761' : '#2ce8f5', j < 3 ? 2 : 1);
    }
    sheets[key].draw(anim, G.orbitA * 1000 + i * 100, positions[i].x, positions[i].y);
  }
}
