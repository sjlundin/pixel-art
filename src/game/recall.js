// ------------------------------------------------------------ recall
// Recall is a spell, not a chore. H asks a plain question; saying yes spends it at once and the
// hero spins up out of the field, leaves the top of the screen and drops back into the Maple
// Garden once the summary is dismissed. The flight is a cutscene: the world holds still and
// nothing can interrupt it. Everything recall-shaped lives here; the rest of the game only calls
// startRecall, the two update hooks, and the two draw hooks in render.js.
const RECALL_GATHER = 0.3, RECALL_RISE = 1.15, RECALL_FALL = 0.7, RECALL_SETTLE = 0.22;
const RECALL_TOP = 320;            // how far above the ground the takeoff reaches: well past the top of the screen
const RECALL_DROP = 155;           // the hero falls back in from just above the top edge, so the drop is watched, not missed
let recallLandingPending = false;  // set when the flight ends, spent by the next arrival in town

function recallReady() {
  return !!G && !G.ended && !G.bossIntro && !G.recall && !G.landing && ['play', 'pause', 'map'].includes(G.state);
}
function startRecall() {
  if (!recallReady()) return;
  if (!G.begun) { returnToWard(); return; }                          // never left town: nothing to fly home from
  if (inWard(G.player.x, G.player.y)) { goHome(); return; }          // already home: just end the expedition
  G.recallAsk = { sel: 0, from: G.state === 'map' ? 'map' : G.state === 'pause' ? 'pause' : 'play' };
  G.state = 'recallAsk'; HUB.menu = null; touch = null; resetHeldInput(); SFX.select();
}
function answerRecall(yes) {
  if (G.state !== 'recallAsk') return;
  const from = G.recallAsk.from;
  G.recallAsk = null;
  if (!yes) { G.state = from; SFX.select(); return; }
  G.state = 'recall';
  G.recall = { t: 0, x: G.player.x, y: G.player.y };
  G.projectiles = []; G.bolts = [];               // nothing hangs frozen in the air behind the hero
  G.player.anim = 'idle'; G.player.inv = Math.max(G.player.inv, 9);
  SFX.warp();
}
function recallAskPress(k) {
  const key = k.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'a', 'd', 'w', 's', 'tab'].includes(key)) { G.recallAsk.sel = 1 - G.recallAsk.sel; SFX.select(); return; }
  if (key === 'y') answerRecall(true);
  else if (key === 'n' || key === 'h' || key === 'p' || k === 'Escape') answerRecall(false);
  else if (k === 'Enter' || k === ' ') answerRecall(G.recallAsk.sel === 0);
}
// The takeoff. Held entities stay exactly as they were: only the flight clock runs.
function updateRecallFlight(dt) {
  const r = G.recall;
  if (!r) { G.state = 'play'; return; }
  r.t += dt;
  if (r.t < RECALL_GATHER + RECALL_RISE) return;
  recallLandingPending = true;
  goHome();
}
// The landing, run by the fresh town game returnToWard builds after the summary.
function startRecallLanding() {
  if (!recallLandingPending) return;
  recallLandingPending = false;
  G.landing = { t: 0 }; G.player.anim = 'idle';
}
function updateRecallLanding(dt) {
  const l = G.landing;
  l.t += dt;
  if (!l.hit && l.t >= RECALL_FALL) {
    l.hit = true; addFx('poof', 'poof', G.player.x, G.player.y); G.shake = 0.16; SFX.land();
  }
  G.shake = Math.max(0, G.shake - dt);              // the main loop's decay is skipped while landing
  for (const f of G.fx) f.t += dt * 1000;
  G.fx = G.fx.filter(f => !sheets[f.sheet].done(f.anim, f.t));
  if (l.t >= RECALL_FALL + RECALL_SETTLE) G.landing = null;
}
// Where the hero is in the air right now, or null on the ground. `lift` is pixels above the feet,
// `spin` counts half turns, `scale` shrinks with distance.
function recallWarp() {
  if (G.recall) {
    const t = G.recall.t;
    if (t < RECALL_GATHER) return { lift: -3 * clamp((t - RECALL_GATHER * .4) / (RECALL_GATHER * .6), 0, 1), spin: t * 4, scale: 1, gather: t / RECALL_GATHER, clock: t };
    const u = clamp((t - RECALL_GATHER) / RECALL_RISE, 0, 1);
    return { lift: 44 * u + 300 * u * u, spin: 4 * u + 26 * u * u, scale: 1 - .5 * u, rise: u, clock: t };
  }
  if (G.landing) {
    const u = clamp(G.landing.t / RECALL_FALL, 0, 1);
    return { lift: RECALL_DROP * (1 - u * u), spin: 26 * u * (2 - u), scale: .5 + .5 * u, fall: u, clock: G.landing.t };
  }
  return null;
}
// A flat shadow that shrinks and fades as the hero leaves the ground, or nothing while grounded.
function recallShadow() {
  const w = recallWarp();
  if (!w) return undefined;
  const away = clamp(w.lift / (w.fall !== undefined ? RECALL_DROP : RECALL_TOP), 0, 1);
  return { scale: clamp(1 - away * 1.8, .2, 1), alpha: clamp(1 - away * 2.4, 0, 1) };
}
// The spin itself: pixel art turns by flipping, so the hero snaps left and right ever faster on
// the way up and settles facing forward on the way down. Reduced motion keeps the arc, not the flicker.
function drawWarpHero(p, w) {
  drawRecallMotes(p, w);
  const s = sheets[G.hero.sheet];
  const flip = motionPreference?.matches ? p.flip : (Math.floor(w.spin) % 2 === 1) !== p.flip;
  s.draw('idle', w.clock * 1000, p.x, p.y - w.lift - (s.h - 16) / 2, { flip, scale: w.scale });
}
function drawRecallMotes(p, w) {
  const climb = w.rise || w.fall !== undefined ? 1 - w.fall : 0;
  const ring = w.gather !== undefined ? 30 * (1 - w.gather) + 9 : 13 + 22 * climb;
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * 6.283 + w.spin * .9, size = i % 3 ? 2 : 3;
    const x = p.x + Math.cos(a) * ring, y = p.y - w.lift - 5 + Math.sin(a) * ring * .45;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : '#2ce8f5';
    ctx.globalAlpha = clamp(w.gather !== undefined ? .35 + w.gather * .65 : w.fall !== undefined ? 1 - w.fall : 1, 0, 1);
    ctx.fillRect(Math.round(x) - (size >> 1), Math.round(y) - (size >> 1), size, size);
  }
  // The pillar of light standing where the spell was cast, thinning as the hero climbs out of it.
  if (w.rise) {
    const r = G.recall;
    for (let y = 2; y < w.lift; y += 4) {
      const up = y / Math.max(1, w.lift);
      ctx.globalAlpha = clamp((1 - up * .8) * (1 - w.rise * .7), 0, 1);
      ctx.fillStyle = Math.floor(y / 4) % 3 ? '#2ce8f5' : '#ffffff';
      ctx.fillRect(Math.round(r.x) - (y % 8 ? 1 : 2), Math.round(r.y) - 6 - y, y % 8 ? 2 : 3, 3);
    }
  }
  ctx.globalAlpha = 1;
}
// The question itself, on the menu layer over the held world.
function renderRecallAsk() {
  menuReady = true; menuHitRegions = [];
  menuCtx.clearRect(0, 0, MENU_W, MENU_H);
  menuCtx.fillStyle = 'rgba(24,20,37,.55)'; menuCtx.fillRect(0, 0, MENU_W, MENU_H);
  uiPanel(160, 128, 640, 284, false, true);
  uiSprite(G.hero.sheet, 'idle', 212, 166, 44);
  uiText('RECALL HOME?', 480, 158, MENU_INK.gold, 22, 'center');
  uiParagraph('The spell takes you out of the field at once and ends this expedition.', 250, 196, 500, MENU_INK.body, 12, 20);
  const stake = runStake(), lands = G.cleared.length;
  uiText(`HOME BANKS ${stake.total} ACORN${stake.total === 1 ? '' : 'S'} AND ${lands} CLEAR${lands === 1 ? '' : 'S'}`, 480, 250, MENU_INK.good, 12, 'center');
  uiText('LEVELS AND FIELD POWERS END WITH IT.', 480, 274, MENU_INK.muted, 12, 'center');
  const sel = G.recallAsk.sel;
  uiChoice('YES, RECALL', 200, 306, 268, 46, sel === 0, () => answerRecall(true));
  uiChoice('NO, KEEP GOING', 492, 306, 268, 46, sel === 1, () => answerRecall(false));
  uiText('LEFT/RIGHT: CHOOSE   ENTER: CONFIRM   ESC: STAY', 480, 372, MENU_INK.body, 12, 'center');
}
