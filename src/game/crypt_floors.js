// ------------------------------------------------------------ the crypt's floors: camera, stairs, the fade, the fall
// The two floors share one tile grid and never touch; a stair fades to black, carries the hero to its `arrive` tile and
// fades back in with the floor's name. The camera holds one screen of a room, or follows the hero inside a room bigger
// than a screen (the Warden's Hall), clamped to its walls. A fall wakes the hero at the floor's checkpoint, not at the
// door of the whole crypt (CRYPT_DEPTHS.md, Falls).
function roomCam(r, p) {   // a cell is 30x17 tiles, two pixels taller than the screen: only a room a whole tile bigger scrolls
  const x = r.w > W + TS ? clamp(p.x - W / 2, r.x, r.x + r.w - W) : r.x + (r.w - W) / 2;
  const y = r.h > H + TS ? clamp(p.y - H / 2 + 6, r.y, r.y + r.h - H) : r.y + (r.h - H) / 2;
  return { x: Math.round(x), y: Math.round(y) };
}
function cryptCamera() {
  const M = G.map, s = G.roomShift;
  if (s) { const u = clamp(s.t / CRYPT.shift, 0, 1), e = u * u * (3 - 2 * u); return { x: Math.round(s.from.x + (s.to.x - s.from.x) * e), y: Math.round(s.from.y + (s.to.y - s.from.y) * e) }; }
  const r = M.room || cryptRoomAt(G.player.x, G.player.y);
  return r ? roomCam(r, G.player) : null;
}
// stepping onto an open stair begins the fade; the hero arrives with a short grace so the way back is not taken at once
function cryptStairs() {
  const M = G.map, p = G.player;
  if (G.floorFade || G.roomShift || M.stairCd > 0) return;
  const tx = Math.floor(p.x / TS), ty = Math.floor((p.y + 5) / TS);
  const s = M.furniture.find(f => (f.kind === 'stairs_down' || f.kind === 'stairs_up') && !f.hidden && tx >= f.x && tx < f.x + 2 && ty >= f.y && ty < f.y + 2);
  if (s) cryptTakeStairs(s);
}
function cryptTakeStairs(f) {
  G.floorFade = { t: 0, f, phase: 'out' }; G.player.roll = null; G.player.anim = 'idle'; SFX.select();
}
function updateCryptFade(dt) {
  const F = G.floorFade, M = G.map, p = G.player;
  F.t += dt;
  if (F.phase === 'out' && F.t >= CRYPT.fade) {
    cryptLeaveRoom(M.room);
    p.x = F.f.arrive[0] * TS + 8; p.y = F.f.arrive[1] * TS + 8; p.face = { x: 0, y: 1 };
    G.enemies = []; G.projectiles = []; M.sigils = [];
    const r = cryptSetRoom(cryptRoomAt(p.x, p.y + 4)); M.stairCd = 0.6;
    banner(CRYPT.floorNames[r.floor] || r.name, '#83cec5');
    F.phase = 'in'; F.t = 0;
    enterCryptRoom(r);
  } else if (F.phase === 'in' && F.t >= CRYPT.fade) G.floorFade = null;
  return true;
}
// the room you fell in forgets its fight; everything else you did this expedition stays done
function cryptResetFight(r) {
  const M = G.map, R = curReg(), t = r.trial;
  if (t && t.state !== 'done') { t.state = 'idle'; t.left = 0; t.spawnT = 0; t.t = 0; }
  sealRoom(r, false); cryptLeaveRoom(r);
  R.bossesLeft = 0; if (R.state === 'awake') R.state = 'sleep';
  M.sigils = [];
}
// arenaDefeat (field.js) hands a fall in the crypt here: full health at this floor's arrival with the field build back
function cryptFall() {
  const M = G.map, p = G.player, r = M.room, cp = M.objects.checkpoints?.[(r && r.floor) || M.floor] || M.objects.start;   // the room you fell in says which floor, M.floor only if there is none
  arenaEnd();
  G.enemies = []; G.projectiles = []; G.hazards = []; G.bossIntro = null; G.roomShift = null; G.floorFade = null; G.pitFall = null;
  if (r) cryptResetFight(r);
  p.x = cp.x * TS + 8; p.y = cp.y * TS + 8; p.roll = null;
  cryptSetRoom(cryptRoomAt(p.x, p.y + 4)); M.stairCd = 0.6; M.room.seen = true;
  arenaBegin('crypt');
  banner('YOU WAKE AT ' + M.room.name + '. THE CRYPT REMEMBERS WHAT YOU DID.', '#b55088');
}
// the corner map shows the floor you stand on; a room is drawn once seen, or from the Map (never a secret), or once its secret is found
function cryptRoomShown(r) { const M = G.map; return r.seen || (M.hasMap && !r.secret) || (r.secret && r.found); }
