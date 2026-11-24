// ------------------------------------------------------------ cracked walls, the Map, the Compass, tablets, the secrets count
// A secret door's footprint is cracked wall ('C'): a roll into it or the ember breaks the whole doorway (the crack tile
// shows a hairline, the rest looks like plain wall). A break is heard before it is seen: a low rumble and a shake, the
// wall comes down in dust, then a chime and A SECRET!; the room behind it joins the corner map and the clear banner counts
// it. The Map and the Compass are chest rewards (crypt.js hands them here); what they show is cryptRoomShown (the Map's
// dim rooms) and cryptCompassMarks (the Compass's dots), read by the corner map. A tablet is read with E from beside it,
// through the same note path as the meadow's signs (a keeper with menu 'note', hub.js). The Forgotten Spring heals fully,
// once an expedition: step into its pool hurt and the water takes every wound and goes still; step in whole and it waits.
const SECRET_DUST = ['#8b9bb4', '#5a6988', '#c0cbdc', '#3a4466'];
const cryptSecretTotal = () => G.map.doors.filter(d => d.crack).length;
const cryptSecretsLine = () => 'SECRETS ' + G.map.secretsFound + '/' + cryptSecretTotal();
function cryptRumble() {
  [58, 49, 62, 44].forEach((f, i) => setTimeout(() => beep(f, 0.28, 'sawtooth', 0.075, -14), i * 85));
  setTimeout(() => beep(130, 0.4, 'triangle', 0.04, -80), 40);
}
function cryptBreakSecret(d) {
  if (d.state !== 'secret') return false;
  const M = G.map, tiles = doorTiles(d);
  d.state = 'open'; d.found = true; M.secretsFound++;
  for (const [x, y] of tiles) cryptSetTile(M, x, y, 'D');
  doorSolid(M, d);
  for (const id of d.rooms) { const r = cryptRoomById(id); if (r.secret) r.found = true; }
  const [cx, cy] = [(d.x + 1) * TS, (d.y + (d.dir === 'v' ? 1.5 : 1)) * TS];
  // dust: grit thrown out of every tile of the doorway, then a slow cloud that hangs and drifts
  for (const [tx, ty] of tiles) {
    for (let i = 0; i < 7; i++) addBit(tx * TS + 8 + rnd(-7, 7), ty * TS + 8 + rnd(-7, 7), rnd(-80, 80), rnd(-100, -20), SECRET_DUST[i % 4], rnd(0.4, 0.9), i % 3 ? 2 : 1, 280);
    for (let i = 0; i < 2; i++) addBit(tx * TS + 8 + rnd(-6, 6), ty * TS + 8 + rnd(-6, 6), rnd(-14, 14), rnd(-22, -6), i ? '#8b9bb4' : '#c0cbdc', rnd(1.0, 1.7), 3, 0);
  }
  addFx('poof', 'poof', cx, cy); for (const [tx, ty] of tiles.filter((t, i) => i % 2 === 0)) addFx('poof', 'poof', tx * TS + 8, ty * TS + 8);
  G.shake = Math.max(G.shake, 0.55); cryptRumble();
  setTimeout(() => SFX.solved(), 260);   // the rumble first, then the chime
  banner('A SECRET!', '#fee761');
  return true;
}
// ---- the Map and the Compass: chest rewards (cryptOpenChest, crypt.js), shown by the corner map (drawCryptMini)
function cryptGiveMap() {
  G.map.hasMap = true;
  itemGet({ sheet: 'crypt_map', anim: 'idle', scale: 1.4, gold: true, title: 'THE CRYPT MAP!', lines: ['EVERY ROOM OF BOTH FLOORS SHOWS ON THE CORNER MAP.', 'SECRETS STAY HIDDEN UNTIL YOU FIND THEM.'], life: 'THIS EXPEDITION' });
}
function cryptGiveCompass() {
  G.map.hasCompass = true;
  itemGet({ sheet: 'crypt_compass', anim: 'idle', scale: 1.4, gold: true, title: 'THE COMPASS!', lines: ['UNOPENED CHESTS AND THE WARDEN SHOW ON THE CORNER MAP.', 'A CHEST THAT HAS NOT YET RISEN STAYS HIDDEN.'], life: 'THIS EXPEDITION' });
}
// what the Compass marks: every chest that is shut and in plain sight (never one still waiting for its puzzle or its boss),
// and the Warden, on rooms the corner map already shows. { floor, kind: 'chest'|'boss', tx, ty } in tiles
function cryptCompassMarks() {
  const M = G.map, out = [];
  if (!M.hasCompass) return out;
  for (const f of M.furniture) {
    if ((f.kind !== 'chest' && f.kind !== 'bigchest') || f.open || f.hidden) continue;
    const r = cryptRoomById(f.room); if (!r || !cryptRoomShown(r)) continue;
    out.push({ floor: r.floor, kind: 'chest', tx: f.x + (f.kind === 'bigchest' ? 1 : 0.5), ty: f.y + (f.kind === 'bigchest' ? 1.5 : 0.5), room: r.id });
  }
  const w = cryptRoomById('warden');
  if (w && cryptRoomShown(w) && w.trial?.state !== 'done') out.push({ floor: w.floor, kind: 'boss', tx: w.tx + w.tw / 2, ty: w.ty + w.th / 2, room: w.id });
  return out;
}
function cryptSpring(dt) {
  const M = G.map, p = G.player, f = M.spring; if (!f || M.room?.id !== f.room) return;
  M.springHint = Math.max(0, (M.springHint || 0) - dt);
  const cx = (f.x + 1) * TS, cy = (f.y + 1) * TS;
  if (f.used || Math.hypot(p.x - cx, (p.y + 4 - cy) * 1.12) > 11) return;
  if (p.hp >= p.maxHp) { if (M.springHint <= 0) { M.springHint = 8; banner('THE WATER IS WARM AND BRIGHT. IT WILL KEEP UNTIL YOU ARE HURT.', '#2ce8f5'); } return; }
  p.hp = p.maxHp; f.used = true; M.springUsed = true;
  addFx('levelup', 'burst', p.x, p.y, { follow: true }); SFX.levelup();
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; addBit(cx + Math.cos(a) * 9, cy + Math.sin(a) * 8, Math.cos(a) * 26, -30 - Math.random() * 40, i % 2 ? '#2ce8f5' : '#ffffff', rnd(0.6, 1.1), 1, 40); }
  banner('THE SPRING TAKES EVERY WOUND. ITS LIGHT SINKS AWAY.', '#2ce8f5');
}
CRYPT_MECH.push({ id: 'secrets',
  setup(M) {
    M.spring = M.furniture.find(f => f.kind === 'spring') || null; M.springUsed = false;
    for (const f of M.furniture) if (f.kind === 'tablet') M.keepers.push({ x: f.x * TS + 8, y: f.y * TS + 8, at: 0, field: true, menu: 'note', role: 'tablet', who: 'A CARVED TABLET', title: 'THE CRYPT\'S LEGEND', line: f.text || '' });
  },
  update(dt) { cryptSpring(dt); },
  light(pool) {   // the pool lights its cave from below until it has given its blessing; the crystals keep a small glow of their own
    const M = G.map, f = M.spring;
    if (f) pool((f.x + 1) * TS, (f.y + 1) * TS, f.used ? 44 : 104 + Math.sin(HUB.t * 2.2) * 5, f.used ? 0.45 : 0.9);
    for (const c of M.furniture) if (c.kind === 'crystal') pool(c.x * TS + 8, c.y * TS + 6, 30 + Math.sin(HUB.t * 3 + c.id) * 2, 0.6);
  },
  hit(x, y, r, by) {
    if (by !== 'roll' && by !== 'fire') return;
    for (const d of G.map.doors) if (d.state === 'secret' && doorTiles(d).some(([tx, ty]) => cryptNear(x, y, r, tx, ty))) cryptBreakSecret(d);
  } });
