// Meadow Survivors 1.0 - a Vampire Survivors-style run with Zelda-style stage maps.
// Sections: assets / audio / helpers / game data / stages & map generation / meta progression /
// run state / input / level-ups / spawning / combat / update / render / village hub / main loop.
const A = window.__ASSETS;
const W = 480, H = 270;
const canvas = document.getElementById('game');
const back = document.createElement('canvas'); back.width = W; back.height = H;   // the game draws here at 1x ...
const ctx = back.getContext('2d');
const cctx = canvas.getContext('2d');   // ... and present() blits it to the visible canvas at an integer scale
const DBG = /[?&]dbg/.test(location.search);   // ?dbg=1 -> F = fast forward, B = autopilot, window.__MS

