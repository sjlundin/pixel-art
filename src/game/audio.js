// ------------------------------------------------------------ audio (NES-style blips)
let AC = null;
function audioInit() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); }
function beep(freq, dur, type = 'square', vol = 0.06, slide = 0) {
  if (!AC) return;
  const o = AC.createOscillator(), g = AC.createGain(); o.type = type;
  const t = AC.currentTime; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + dur);
}
const SFX = {
  pickup: () => beep(880, 0.08, 'square', 0.04, 400),
  hit: () => beep(220, 0.06, 'square', 0.05, -120),
  kill: () => beep(160, 0.15, 'triangle', 0.06, -100),
  shoot: () => beep(520, 0.05, 'square', 0.025, 200),
  hurt: () => beep(110, 0.25, 'sawtooth', 0.07, -60),
  boom: () => beep(80, 0.4, 'sawtooth', 0.08, -50),
  levelup: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, 0.12, 'square', 0.05), i * 90)); },
  select: () => beep(660, 0.06, 'square', 0.04),
  boss: () => { [110, 98, 87, 65].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'sawtooth', 0.07), i * 250)); },
  clear: () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'square', 0.05), i * 120)); },
  night: () => { [220, 196, 174, 146, 110].forEach((f, i) => setTimeout(() => beep(f, 0.35, 'triangle', 0.07), i * 200)); },
  guard: () => beep(1400, 0.1, 'square', 0.05, -600),
  warp: () => { [330, 494, 659, 988].forEach((f, i) => setTimeout(() => beep(f, 0.3, 'triangle', 0.05, 900), i * 130)); },
  land: () => { beep(140, 0.22, 'triangle', 0.07, -70); setTimeout(() => beep(880, 0.1, 'square', 0.035, 300), 60); },
  freeze: () => beep(1800, 0.3, 'triangle', 0.05, -1200),
  roll: () => { beep(300, 0.08, 'triangle', 0.05, 260); setTimeout(() => beep(420, 0.06, 'triangle', 0.03, 200), 70); },
  bonk: () => { beep(150, 0.12, 'square', 0.07, -60); setTimeout(() => beep(1200, 0.05, 'square', 0.03), 40); },
  cut: () => beep(1900 + Math.random() * 500, 0.04, 'sawtooth', 0.018, -1200),
  slam: () => { beep(90, 0.3, 'sawtooth', 0.09, -40); setTimeout(() => beep(70, 0.25, 'square', 0.06, -30), 120); },
  solved: () => { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => beep(f, 0.11, 'triangle', 0.05), i * 75)); },
  locked: () => beep(196, 0.12, 'square', 0.05, -40),
  unlock: () => { beep(660, 0.06, 'square', 0.05); setTimeout(() => beep(990, 0.12, 'square', 0.05), 70); },
  chest: () => beep(330, 0.25, 'triangle', 0.06, 330),
  key: () => { [988, 1318, 1760].forEach((f, i) => setTimeout(() => beep(f, 0.08, 'square', 0.04), i * 60)); },
  shatter: () => { beep(1500, 0.06, 'sawtooth', 0.03, -900); setTimeout(() => beep(900, 0.05, 'square', 0.02, -500), 40); },
  fanfare: () => { [[392, 0], [523, 140], [659, 280], [784, 420], [1046, 640]].forEach(([f, t], i) => setTimeout(() => beep(f, i === 4 ? 0.7 : 0.16, 'square', 0.05), t)); setTimeout(() => beep(523, 0.7, 'triangle', 0.05), 640); },
};

