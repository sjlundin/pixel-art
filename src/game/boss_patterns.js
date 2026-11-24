// ------------------------------------------------------------ pattern bosses (the field-and-arena slice)
// In field and arena (not ?classic=1) the three guardians fight in patterns instead of walking at you: each big attack is shown before it
// lands (a lane, an arc, circles on the ground, a ring rolling outward) and is meant to be rolled through, every hit
// costs a full heart, and each boss has three phases that add moves as its health falls. bossBrain (update.js) hands
// the slice's bosses here; movement still runs through the ordinary enemy step (e.wind holds still, e.rush drives).
// The Warden's Oath (META.story.wardenOath, the crypt's boss prize) turns a last-moment roll into a riposte.
const BOSS_PAT = {
  dmg: 2,                                             // a full heart: every telegraphed attack, a charge or a leap
  hp: { bone_knight: 0.45, king_shroomp: 0.9, ww_hollow_oak_boss: 1.1 },   // about 60-120s on a clean kit (probe, no rolls)
  cuts: [0.66, 0.33],                                 // phase 2 below two thirds, phase 3 below one third
};

// ---- hazards: telegraphed ground attacks. circle / lane / arc land once after `delay`; a wave is a ring that rolls
// outward after `delay` and hits whoever its edge crosses. All of them go through hurtPlayer, so a roll dodges them.
function addHazard(h) { (G.hazards || (G.hazards = [])).push(Object.assign({ t: 0, dmg: BOSS_PAT.dmg, delay: 0.8 }, h)); }
function hazardHits(h, x, y) {
  if (h.kind === 'circle') return Math.hypot(x - h.x, y - h.y) < h.r + 4;
  if (h.kind === 'lane') {
    const vx = h.x2 - h.x, vy = h.y2 - h.y, l2 = vx * vx + vy * vy || 1, u = clamp(((x - h.x) * vx + (y - h.y) * vy) / l2, 0, 1);
    return Math.hypot(x - (h.x + vx * u), y - (h.y + vy * u)) < h.w / 2 + 3;
  }
  if (h.kind === 'arc') {
    if (Math.hypot(x - h.x, y - h.y) > h.r + 4) return false;
    let d = Math.atan2(y - h.y, x - h.x) - h.a; d = Math.atan2(Math.sin(d), Math.cos(d));
    return Math.abs(d) < h.span / 2;
  }
  return false;
}
function updateHazards(dt) {
  if (!G.hazards?.length) return;
  const p = G.player, py = p.y + 4;
  for (const h of G.hazards) {
    h.t += dt;
    if (h.kind === 'wave') {
      if (h.t < h.delay) continue;
      h.r = (h.t - h.delay) * h.speed;
      if (!h.hit && Math.abs(Math.hypot(p.x - h.x, py - h.y) - h.r) < h.width) { h.hit = true; hurtPlayer(h.dmg, h.x, h.y); }
      if (h.r > h.maxR) h.done = true;
    } else if (!h.fired && h.t >= h.delay) {
      h.fired = true; h.flash = 0.16;
      if (h.dmg && hazardHits(h, p.x, py)) hurtPlayer(h.dmg, h.x, h.y);
      if (h.kind === 'circle' && h.dmg) { addFx('poof', 'poof', h.x, h.y); G.shake = Math.max(G.shake, 0.12); }
    } else if (h.fired) { h.flash -= dt; if (h.flash <= 0) h.done = true; }
  }
  G.hazards = G.hazards.filter(h => !h.done);
}
function drawHazards() {
  for (const h of G.hazards || []) {
    const u = h.kind === 'wave' ? 1 : clamp(h.t / h.delay, 0, 1), lit = h.fired;
    ctx.save();
    if (h.kind === 'wave') {
      if (h.t < h.delay) { ctx.globalAlpha = 0.5; ctx.strokeStyle = '#e43b44'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(h.x, h.y, 6 + 6 * (h.t / h.delay), 0, Math.PI * 2); ctx.stroke(); }
      else {
        ctx.globalAlpha = 0.85; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r, h.r, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 0.6; ctx.strokeStyle = h.color || '#e43b44'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(h.x, h.y, h.r + 3, h.r + 3, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore(); continue;
    }
    ctx.fillStyle = lit ? '#ffffff' : h.dmg ? '#e43b44' : '#fee761';
    ctx.globalAlpha = lit ? 0.7 : 0.12 + 0.3 * u;
    ctx.beginPath();
    if (h.kind === 'circle') ctx.arc(h.x, h.y, h.r * (lit ? 1 : 0.35 + 0.65 * u), 0, Math.PI * 2);
    else if (h.kind === 'arc') { ctx.moveTo(h.x, h.y); ctx.arc(h.x, h.y, h.r, h.a - h.span / 2, h.a + h.span / 2); ctx.closePath(); }
    else if (h.kind === 'lane') {
      const a = Math.atan2(h.y2 - h.y, h.x2 - h.x), l = Math.hypot(h.x2 - h.x, h.y2 - h.y) * (lit ? 1 : u);
      ctx.translate(h.x, h.y); ctx.rotate(a); ctx.rect(0, -h.w / 2, l, h.w);
    }
    ctx.fill();
    if (!lit && h.kind !== 'lane') { ctx.globalAlpha = 0.8; ctx.strokeStyle = h.dmg ? '#e43b44' : '#fee761'; ctx.lineWidth = 1; ctx.stroke(); }
    ctx.restore();
  }
}

// ---- the brain: phases, then a small state machine per boss
function patternBoss(e, dt, dx, dy, dd) {
  const def = BOSS_MOVES[e.type]; if (!def) return false;
  let P = e.pat;
  if (!P) {
    P = e.pat = { phase: 1, state: 'walk', t: 1.2, chain: 0, sum: 12, px: e.x, py: e.y, alt: 0 };
    e.hp = e.maxHp = Math.ceil(e.maxHp * (BOSS_PAT.hp[e.type] || 1)); P.speed = e.speed;
  }
  const frac = e.hp / e.maxHp, phase = frac > BOSS_PAT.cuts[0] ? 1 : frac > BOSS_PAT.cuts[1] ? 2 : 3;
  if (phase > P.phase) {             // a phase turn: the boss stands, roars and throws a ring out
    P.phase = phase; P.state = 'roar'; P.t = 1.0; e.wind = 1.0; e.rush = 0; e.flash = 0.5;
    addHazard({ kind: 'wave', x: e.x, y: e.y + 6, delay: 0.5, speed: 85, maxR: 200, width: 7 });
    addText(def.roar[phase - 2], e.x, e.y - 28, '#e43b44'); G.shake = Math.max(G.shake, 0.35); SFX.boss();
    if (phase === 3) e.speed = P.speed * 1.3;
  }
  const moved = Math.hypot(e.x - P.px, e.y - P.py); P.px = e.x; P.py = e.y;
  P.t -= dt;
  // between attacks a guardian stalks to striking range and stops there; its body only costs a full heart when it
  // is attacking (a charge, a leap), otherwise half: the patterns are the danger, not being walked into
  if (P.state === 'walk' && dd < 52) e.wind = Math.max(e.wind || 0, dt * 1.5);
  e.dmg = e.rush > 0 ? BOSS_PAT.dmg : 1;
  def.step(e, P, dt, dx, dy, dd, moved);
  return true;
}
const aimAt = (e, x, y) => { const l = Math.hypot(x - e.x, y - e.y) || 1; return { x: (x - e.x) / l, y: (y - e.y) / l }; };
const hold = (e, P, state, t) => { P.state = state; P.t = t; e.wind = t; };
function bossSummon(e, type, n) { for (let i = 0; i < n; i++) { const f = freeSpot(e.x + rnd(-28, 28), e.y + rnd(-18, 18)); const s = spawnEnemy(type, f.x, f.y); s.arena = true; addFx('poof', 'poof', f.x, f.y); } }
const BOSS_MOVES = {
  // THE WARDEN: charge chains along a shown lane (into a wall he staggers: the punish), a wide sword sweep when you
  // crowd him, bone rain from phase 2, and from phase 3 every charge ends in a shockwave.
  bone_knight: {
    roar: ['THE WARDEN RAISES THE DEAD', 'THE LAST OATH BURNS'],
    step(e, P, dt, dx, dy, dd, moved) {
      const p = G.player, ph = P.phase;
      P.sum -= dt; if (ph >= 2 && P.sum <= 0) { P.sum = 15; bossSummon(e, 'skeleton', 2); addText('RISE!', e.x, e.y - 22, '#c0cbdc'); }
      if (P.state !== 'charge') { e.air = false; P.passed = false; }
      if (P.t > 0 && P.state !== 'charge') return;
      if (P.state === 'charge') {
        // rolled through: a roll's opening frames inside his reach mean the charge has passed you for good
        if (p.roll && p.roll.t < ROLL.iframes && dd < e.r + 14) P.passed = true;
        e.air = !!P.passed;
        if (P.t > 0 && P.t < 0.55 && moved < 270 * dt * 0.3) {     // into the wall: stunned, the window to punish
          e.rush = 0; P.chain = 0; hold(e, P, 'stagger', 1.5); G.shake = 0.3; SFX.bonk(); addText('STAGGERED!', e.x, e.y - 24, '#fee761');
          if (ph === 3) addHazard({ kind: 'wave', x: e.x, y: e.y + 6, delay: 0.3, speed: 85, maxR: 150, width: 7 });
          return;
        }
        if (P.t > 0) return;
        if (--P.chain > 0) return windCharge(e, P, 0.42);
        if (ph === 3) { addHazard({ kind: 'wave', x: e.x, y: e.y + 6, delay: 0.3, speed: 85, maxR: 150, width: 7 }); return hold(e, P, 'recover', 1.4); }
        return hold(e, P, 'recover', 0.7);
      }
      if (P.state === 'chargeWind') { e.rush = 0.65; e.vx = P.aim.x * 270; e.vy = P.aim.y * 270; P.state = 'charge'; P.t = 0.65; return; }
      if (P.state === 'walk') {
        if (dd < 64 && Math.random() < 0.7) {
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          addHazard({ kind: 'arc', x: e.x, y: e.y + 4, r: 62, a, span: 3.6, delay: ph === 3 ? 0.42 : 0.55 });
          e.flash = 0.5; return hold(e, P, 'recover', (ph === 3 ? 0.42 : 0.55) + 0.45);
        }
        if (ph >= 2 && (P.alt++ % 3 === 2)) {          // bone rain: one circle where you stand, four around it
          addHazard({ kind: 'circle', x: p.x, y: p.y + 4, r: 16, delay: 0.9 });
          for (let i = 0; i < 4 + ph - 2; i++) { const a = rnd(0, 6.28), r = rnd(28, 64); addHazard({ kind: 'circle', x: p.x + Math.cos(a) * r, y: p.y + 4 + Math.sin(a) * r * 0.7, r: 15, delay: 0.95 + i * 0.12 }); }
          addText('BONES FALL!', e.x, e.y - 24, '#c0cbdc'); return hold(e, P, 'recover', 1.5);
        }
        P.chain = [2, 2, 3][ph - 1]; return windCharge(e, P, [0.75, 0.6, 0.5][ph - 1]);
      }
      P.state = 'walk'; P.t = [1.3, 0.95, 0.65][ph - 1];
    },
  },
  // KING SHROOMP: leaps to where you stand (the landing circle shows where), chains more leaps as he weakens, a spore
  // ring on landing from phase 2, and a spore burst (two rings and a brood) every few leaps.
  king_shroomp: {
    roar: ['THE KING SWELLS WITH SPORES', 'THE CROWN SPLITS - HE IS FRANTIC'],
    step(e, P, dt, dx, dy, dd) {
      const p = G.player, ph = P.phase;
      e.lift = P.state === 'hop' ? Math.round(Math.sin(clamp(1 - P.t / 0.75, 0, 1) * Math.PI) * 34) : 0;   // the leap's arc (render.js)
      e.air = P.state === 'hop';                         // in the air his body cannot touch you; the landing circle is the hit
      if (P.t > 0) return;
      if (P.state === 'hopWind') {
        const tx = clamp(p.x, e.x - 200, e.x + 200), ty = clamp(p.y + 4, e.y - 140, e.y + 140), fly = 0.75;
        P.land = { x: tx, y: ty }; e.rush = fly; e.vx = (tx - e.x) / fly; e.vy = (ty - 4 - e.y) / fly;
        addHazard({ kind: 'circle', x: tx, y: ty, r: 34, delay: fly });
        P.state = 'hop'; P.t = fly; return;
      }
      if (P.state === 'hop') {                           // landed
        G.shake = Math.max(G.shake, 0.25); SFX.slam();
        const d0 = Math.hypot(p.x - e.x, p.y - e.y);   // landed on you: you are shoved clear, the circle was the hit
        if (d0 < e.r + 8) { const a = Math.atan2(p.y - e.y, p.x - e.x) || 1.57, nx = e.x + Math.cos(a) * (e.r + 10), ny = e.y + Math.sin(a) * (e.r + 10); if (!footBlocked(nx, ny)) { p.x = nx; p.y = ny; } }
        if (--P.chain > 0) { hold(e, P, 'hopWind', 0.45); return; }
        if (ph >= 2) { addHazard({ kind: 'wave', x: e.x, y: e.y + 6, delay: 0.7, speed: 85, maxR: 140, width: 7, color: '#b55088' }); return hold(e, P, 'recover', 1.5); }
        return hold(e, P, 'recover', [1.0, 0.8, 0.6][ph - 1]);
      }
      if (P.state === 'walk') {
        if (P.alt++ % 3 === 2) {                         // spore burst
          addHazard({ kind: 'wave', x: e.x, y: e.y + 6, delay: 0.7, speed: 85, maxR: 190, width: 7, color: '#b55088' });
          if (ph >= 2) addHazard({ kind: 'wave', x: e.x, y: e.y + 6, delay: 1.95, speed: 85, maxR: 190, width: 7, color: '#b55088' });
          bossSummon(e, 'shroomp', ph + 1); addText('SPORES!', e.x, e.y - 22, '#b55088'); e.flash = 0.7;
          return hold(e, P, 'recover', ph >= 2 ? 2.6 : 1.6);
        }
        P.chain = ph; e.flash = 0.4; return hold(e, P, 'hopWind', [0.45, 0.35, 0.28][ph - 1]);
      }
      P.state = 'walk'; P.t = [1.5, 1.1, 0.8][ph - 1];
    },
  },
  // THE HOLLOW OAK: roots erupt along shown lanes fanned at you; from phase 2 root rings roll out of it, from phase 3
  // thorns burst under your feet in a quick sequence. It calls briarlings throughout.
  ww_hollow_oak_boss: {
    roar: ['THE ROOTS WAKE BENEATH YOU', 'THE OAK SPLITS AND SCREAMS'],
    step(e, P, dt, dx, dy, dd) {
      const p = G.player, ph = P.phase;
      P.sum -= dt; if (P.sum <= 0) { P.sum = [12, 10, 9][ph - 1]; bossSummon(e, 'ww_briarling', 2 + (ph > 1 ? 1 : 0)); addText('ROOTS AWAKEN!', e.x, e.y - 24, '#c98ee6'); }
      if (P.thorns > 0 && (P.thornT -= dt) <= 0) { P.thorns--; P.thornT = 1.15; addHazard({ kind: 'circle', x: p.x, y: p.y + 4, r: 18, delay: 0.75 }); }
      if (P.t > 0) return;
      if (P.state === 'walk') {
        const pick3 = P.alt++ % 3;
        if (ph >= 2 && pick3 === 1) {
          for (let i = 0; i < 2; i++) addHazard({ kind: 'wave', x: e.x, y: e.y + 8, delay: 0.6 + i * 1.25, speed: 85, maxR: 200, width: 7, color: '#63c74d' });
          e.flash = 0.6; return hold(e, P, 'recover', 2.6);
        }
        if (ph === 3 && pick3 === 2) {
          addHazard({ kind: 'circle', x: p.x, y: p.y + 4, r: 18, delay: 0.75 }); P.thorns = 2; P.thornT = 1.15;   // then two more, chasing you
          addText('THORNS!', e.x, e.y - 24, '#63c74d'); return hold(e, P, 'recover', 3.2);
        }
        const n = ph === 3 ? 5 : 3, base = Math.atan2(p.y + 4 - e.y, p.x - e.x), wind = [0.95, 0.8, 0.7][ph - 1];
        for (let i = 0; i < n; i++) { const a = base + (i - (n - 1) / 2) * 0.32; addHazard({ kind: 'lane', x: e.x, y: e.y + 8, x2: e.x + Math.cos(a) * 260, y2: e.y + 8 + Math.sin(a) * 260, w: 18, delay: wind }); }
        e.flash = wind; return hold(e, P, 'recover', wind + 0.6);
      }
      P.state = 'walk'; P.t = [1.4, 1.1, 0.8][ph - 1];
    },
  },
};
// the Warden's charge: aim now, show the lane, go when the wind-up ends
function windCharge(e, P, wind) {
  const p = G.player; P.aim = aimAt(e, p.x, p.y);
  addHazard({ kind: 'lane', x: e.x, y: e.y, x2: e.x + P.aim.x * 190, y2: e.y + P.aim.y * 190, w: 26, delay: wind, dmg: 0 });
  e.flash = wind; addText('!', e.x, e.y - 24, '#e43b44');
  hold(e, P, 'chargeWind', wind);
}

// ---- the Warden's Oath: a roll that slips an attack in its opening frames answers it
function giveOath() {
  META.story.wardenOath = true; saveMeta();
  itemGet({ sheet: 'warden_oath', anim: 'idle', scale: 1.6, gold: true, title: 'THE WARDEN\'S OATH!', lines: ['ROLL THROUGH AN ATTACK AT THE LAST MOMENT', 'AND STRIKE BACK: A RIPOSTE. EVERY HERO KNOWS IT.'], life: progressUnsaved() ? 'UNLOCKED - NOT YET SAVED' : 'UNLOCKED PERMANENTLY' });
}
// hurtPlayer calls this when a roll's opening dodged a hit; once per roll
function oathRiposte() {
  const p = G.player, r = p.roll;
  if (!SLICE || !META.story.wardenOath || !r || r.riposte) return;
  r.riposte = true;
  const dmg = Math.max(4, Math.round(8 * G.mods.dmg));
  for (const e of G.enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < 48 + e.r) { const a = Math.atan2(e.y - p.y, e.x - p.x); damageEnemy(e, e.boss ? dmg * 2 : dmg, Math.cos(a) * 160, Math.sin(a) * 160, 'steel', false, combatSource('tool:warden_oath')); interruptEnemy(e); }
    if (d < 96) e.slow = Math.max(e.slow, 1.5);
  }
  addFx('levelup', 'burst', p.x, p.y, { follow: true }); addText('RIPOSTE!', p.x, p.y - 26, '#2ce8f5');
  G.shake = Math.max(G.shake, 0.25); SFX.guard();
}
