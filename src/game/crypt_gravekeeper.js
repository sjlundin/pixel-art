// ------------------------------------------------------------ the Gravekeeper: the pit's mini-boss
// The crypt's sexton (trial.boss 'gravekeeper'; spawns.list has his spot, wake 'trial'). A pattern boss in the slice
// (boss_patterns.js runs the phases, the roar and the hazards): every attack is shown before it lands and a hit is a full heart.
//   SHOVEL SLAM  when you stand close: a red circle fills on the ground in front of him, then the shovel comes down. From his
//                last third the slam also throws a ring out of the crater. The answer: step out of the circle or roll through.
//   SKULL TOSS   from range: a spread of skulls lobbed across where you stand, each landing circle shown the moment it leaves
//                his hand and each skull visible in the air above its shadow. They land in sequence: walk out along the row.
//   THE BURIED   once, when his health falls below half, three skeletons climb out round him.
// The mausoleum in the middle of the pit is the cover: he walks round it, the skulls fly over it.
// A build without his sheet falls back to the Bone Knight (cryptBossType, crypt.js). In ?classic=1 he walks and calls skeletons.
const GRAVEKEEPER = { slamR: 34, slamReach: 26, skullR: 15, skullGap: 30, lob: 40 };
function gravekeeperToss(e, P) {
  const M = G.map, p = G.player, ph = P.phase, n = [3, 4, 5][ph - 1], a = aimAt(e, p.x, p.y + 4), first = [1.0, 0.9, 0.8][ph - 1];
  for (let i = 0; i < n; i++) {
    const k = i - (n - 1) / 2, tx = p.x - a.y * k * GRAVEKEEPER.skullGap + a.x * Math.abs(k) * 6, ty = p.y + 4 + a.x * k * GRAVEKEEPER.skullGap + a.y * Math.abs(k) * 6;
    const delay = first + Math.abs(k) * 0.16;   // the middle one, aimed at you, lands first; the row closes outward
    addHazard({ kind: 'circle', x: tx, y: ty, r: GRAVEKEEPER.skullR, delay });
    (M.skulls || (M.skulls = [])).push({ x0: e.x + 10, y0: e.y - 12, x1: tx, y1: ty, t: 0, d: delay, spin: i * 60 });
  }
  addText('SKULLS!', e.x, e.y - 26, '#c0cbdc'); e.flash = 0.2; beep(300, 0.12, 'square', 0.04, 260);
  return first;
}
const GRAVEKEEPER_MOVES = {
  roar: ['THE GRAVEKEEPER DIGS FASTER', 'HE MEANS TO BURY YOU'],
  step(e, P, dt, dx, dy, dd) {
    const p = G.player, ph = P.phase;
    if (!P.called && e.hp < e.maxHp / 2) { P.called = true; bossSummon(e, 'skeleton', 3); addText('RISE, MY BURIED!', e.x, e.y - 30, '#c0cbdc'); SFX.boss(); }
    if (P.t > 0) return;
    if (P.state === 'slam') {   // the shovel is down
      G.shake = Math.max(G.shake, 0.3); SFX.slam();
      for (let i = 0; i < 8; i++) addBit(P.slam.x + rnd(-14, 14), P.slam.y + rnd(-8, 8), rnd(-50, 50), rnd(-90, -30), i % 2 ? '#3a4466' : '#5a6988', rnd(0.3, 0.6), i % 3 ? 1 : 2, 260);
      if (ph === 3) addHazard({ kind: 'wave', x: P.slam.x, y: P.slam.y, delay: 0.3, speed: 85, maxR: 120, width: 7, color: '#3e8948' });
      return hold(e, P, 'recover', [0.9, 0.75, 0.6][ph - 1]);
    }
    if (P.state === 'walk') {
      if (dd < 60) {
        const a = aimAt(e, p.x, p.y + 4), wind = [0.8, 0.68, 0.56][ph - 1];
        P.slam = { x: e.x + a.x * GRAVEKEEPER.slamReach, y: e.y + 6 + a.y * GRAVEKEEPER.slamReach };
        addHazard({ kind: 'circle', x: P.slam.x, y: P.slam.y, r: GRAVEKEEPER.slamR, delay: wind });
        e.flash = 0.2; addText('!', e.x, e.y - 26, '#e43b44');   // a blink: the filling circle is the tell, and he stays readable while it fills
        return hold(e, P, 'slam', wind);
      }
      return hold(e, P, 'recover', gravekeeperToss(e, P) * 0.6 + 0.5);
    }
    P.state = 'walk'; P.t = [1.3, 1.0, 0.7][ph - 1];
  },
};
function drawGravekeeperSkull(s) {
  const u = clamp(s.t / s.d, 0, 1), x = s.x0 + (s.x1 - s.x0) * u, y = s.y0 + (s.y1 - s.y0) * u, lift = Math.sin(u * Math.PI) * GRAVEKEEPER.lob;
  ctx.fillStyle = 'rgba(24,20,37,0.45)'; ctx.fillRect(Math.round(x) - 3, Math.round(y) + 3, 7, 2);
  if (sheets.crypt_skull) sheets.crypt_skull.draw('spin', s.t * 1000 + s.spin, x, y - lift - 3);
  else { ctx.fillStyle = '#181425'; ctx.fillRect(Math.round(x) - 4, Math.round(y - lift) - 7, 8, 8); ctx.fillStyle = '#c0cbdc'; ctx.fillRect(Math.round(x) - 3, Math.round(y - lift) - 6, 6, 6); }
}
CRYPT_MECH.push({ id: 'gravekeeper',
  setup(M) {   // boss_patterns.js loads after this fragment, so the moves are registered when a crypt is built
    M.skulls = [];
    BOSS_MOVES.gravekeeper = GRAVEKEEPER_MOVES; BOSS_PAT.hp.gravekeeper = 0.45;
  },
  update(dt) {
    const M = G.map; if (!M.skulls.length) return;
    for (const s of M.skulls) {
      s.t += dt;
      if (s.t >= s.d && !s.done) { s.done = true; for (let i = 0; i < 5; i++) addBit(s.x1 + rnd(-4, 4), s.y1 + rnd(-3, 3), rnd(-50, 50), rnd(-70, -20), i % 2 ? '#c0cbdc' : '#8b9bb4', rnd(0.3, 0.5), 1, 240); SFX.shatter(); }
    }
    M.skulls = M.skulls.filter(s => !s.done);
  },
  leave(r) { if (r.id === 'pit') { G.map.skulls = []; G.hazards = []; } },
  sortables() { return G.map.skulls.map(s => ({ sy: Math.max(s.y0, s.y1) + 40, crypt: { draw: () => drawGravekeeperSkull(s) } })); } });
