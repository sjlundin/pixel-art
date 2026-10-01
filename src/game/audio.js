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
};

