// Meadow Survivors 2.0 "The Realm" - a Vampire Survivors-style run through one hand-authored, gated world.
// The game is plain script fragments in src/game/, concatenated in ORDER.txt order into a single IIFE by
// tools/build_demo.py; docs/ARCHITECTURE.md maps every fragment. This one holds the constants they share.
const A = window.__ASSETS;
const W = 480, H = 270;
const canvas = document.getElementById('game');
// Two source pixels per world pixel preserve 48px actors at their 24px footprint.
const back = document.createElement('canvas'); back.width = W * 2; back.height = H * 2;
const ctx = back.getContext('2d'); ctx.scale(2, 2); ctx.imageSmoothingEnabled = false;
const cctx = canvas.getContext('2d');   // ... and present() blits it to the visible canvas at an integer scale
const DBG = /[?&]dbg/.test(location.search);   // ?dbg=1 -> F = fast forward, B = autopilot, window.__MS
const HEADLESS = /[?&]headless/.test(location.search);   // ?headless=1 -> no requestAnimationFrame loop; tests drive __MS.tick()
const TRACE = { text: null };   // set TRACE.text = [] (via __MS.trace) to record every menu text draw for layout checks

