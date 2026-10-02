// ------------------------------------------------------------ roll: the Pegasus tumble
// Shift (or Space with nothing to talk to, or a double tap) throws the hero into a short tumble along the
// held direction. The first part of it cannot be hurt; running into a wall mid-roll is a bonk (a short stun
// and a shake), as in the old games. The roll cuts grass on its way (cuttables.js) and is the one active
// movement verb every hero shares: the tell of a charge or a bolt is something to roll through, not just away from.
const ROLL = { dur: 0.32, speed: 230, cd: 0.95, iframes: 0.26, bonk: 0.38 };
function rollReady() { const p = G?.player; return !!p && !p.roll && !p.bonk && !(p.rollCd > 0); }
function tryRoll() {
  if (!G || screen !== 'run' || G.state !== 'play' || G.bossIntro || G.landing || G.openingThought || G.waypointTutorial || HUB.menu) return false;
  const p = G.player;
  if (!rollReady()) return false;
  let { mx, my } = moveDir(), l = Math.hypot(mx, my);
  if (l < 0.1) { mx = p.face.x; my = p.face.y; l = Math.hypot(mx, my) || 1; }
  p.roll = { t: 0, dx: mx / l, dy: my / l, dodged: false, dust: 0 };
  p.rollCd = ROLL.cd; p.rollReadyFx = true;
  if (Math.abs(mx) > 0.05) p.flip = mx < 0;
  p.face = { x: mx / l, y: my / l };
  SFX.roll();
  for (let i = 0; i < 4; i++) addBit(p.x - p.roll.dx * 4 + rnd(-3, 3), p.y + 7, -p.roll.dx * rnd(20, 50) + rnd(-15, 15), rnd(-30, -8), '#c0cbdc', 0.35, 1);
  return true;
}
// true while the roll (or the bonk after it) owns the hero's movement this frame
function updateRoll(dt) {
  const p = G.player;
  if (p.rollCd > 0) {
    p.rollCd = Math.max(0, p.rollCd - dt);
    if (p.rollCd === 0 && p.rollReadyFx && !p.roll) { p.rollReadyFx = false; addBit(p.x, p.y + 6, 0, -26, '#ffffff', 0.3, 1); addBit(p.x - 3, p.y + 7, -18, -12, '#ffffff', 0.25, 1); addBit(p.x + 3, p.y + 7, 18, -12, '#ffffff', 0.25, 1); }
  }
  if (p.bonk) { p.bonk.t -= dt; if (p.bonk.t <= 0) p.bonk = null; return true; }
  const r = p.roll; if (!r) return false;
  r.t += dt;
  const u = r.t / ROLL.dur, sp = ROLL.speed * (u < 0.65 ? 1 : 1 - (u - 0.65) / 0.35 * 0.75);
  const nx = p.x + r.dx * sp * dt, ny = p.y + r.dy * sp * dt;
  const blocked = (x, y) => (inWard(p.x, p.y) && !inWard(x, y) && !canAdventure()) || footBlocked(x, y);
  const ox = p.x, oy = p.y;
  if (!blocked(nx, p.y)) p.x = nx; if (!blocked(p.x, ny)) p.y = ny;
  const want = sp * dt, got = Math.hypot(p.x - ox, p.y - oy);
  cutAt(p.x + r.dx * 6, p.y + 5 + r.dy * 4, 9, 'roll');
  r.dust -= dt;
  if (r.dust <= 0) { r.dust = 0.045; addBit(p.x - r.dx * 6 + rnd(-2, 2), p.y + 8, rnd(-12, 12), rnd(-22, -6), '#8b9bb4', 0.3, 1); }
  if (u < 0.75 && want > 0.5 && got < want * 0.25) {   // head first into a wall: bonk
    p.roll = null; p.bonk = { t: ROLL.bonk };
    const bx = p.x - r.dx * 6, by = p.y - r.dy * 6; if (!footBlocked(bx, by)) { p.x = bx; p.y = by; }
    G.shake = Math.max(G.shake, 0.18); SFX.bonk();
    for (let i = 0; i < 5; i++) addBit(p.x + r.dx * 8, p.y - 6, rnd(-50, 50), rnd(-60, -20), i % 2 ? '#fee761' : '#ffffff', 0.45, 1);
    addText('BONK', p.x, p.y - 18, '#fee761');
    return true;
  }
  if (r.t >= ROLL.dur) p.roll = null;
  return true;
}
// hurtPlayer asks this first: the opening of a roll slips through contact, bolts and charges
function rollDodges() {
  const r = G.player.roll;
  if (!r || r.t >= ROLL.iframes) return false;
  if (!r.dodged) { r.dodged = true; addText('DODGE', G.player.x, G.player.y - 18, '#2ce8f5'); }
  return true;
}
// drawn instead of the ordinary pose: a forward tumble (a quarter turn per frame of the walk cycle) with two
// fading after-images trailing behind; a bonked hero sits dazed with stars circling
function drawRollingHero(p, s, y) {
  const r = p.roll;
  if (r) {
    const dir = (r.dx < -0.05 || (Math.abs(r.dx) <= 0.05 && p.flip)) ? -1 : 1, turn = clamp(r.t / ROLL.dur, 0, 1) * Math.PI * 2 * dir;
    for (const k of [2, 1]) s.draw('walk', p.at, p.x - r.dx * k * 7, y - r.dy * k * 7 + 3, { flip: p.flip, rot: turn - dir * k * 0.6, alpha: 0.18 * (3 - k), scale: 0.86 });
    s.draw('walk', p.at, p.x, y + 3, { flip: p.flip, rot: turn, scale: 0.86 });
    return true;
  }
  if (p.bonk) {
    s.draw('hurt', 0, p.x, y, { flip: p.flip });
    for (let i = 0; i < 3; i++) { const a = G.frame * 0.18 + i * 2.094; ctx.fillStyle = i % 2 ? '#fee761' : '#ffffff'; ctx.fillRect(Math.round(p.x + Math.cos(a) * 8) - 1, Math.round(y - 12 + Math.sin(a) * 3), 2, 2); }
    return true;
  }
  return false;
}
