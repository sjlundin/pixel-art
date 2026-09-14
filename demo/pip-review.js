const BASE = '../art/prototypes/';
const artState = { pose: 'walk', t: 0, paused: false, flip: false, silhouette: false };
const variants = {}, panels = [];
let combat, previous = 0, report = '';

window.pipFrame = function(anims, name, t) {
  const a = anims.find(a => a.name === name) || anims[0];
  const total = a.durations.reduce((x, y) => x + y, 0);
  let at = a.loop === false ? Math.min(t, total - 1) : t % total;
  for (let i = 0; i < a.frames.length; i++) {
    if (at < a.durations[i]) return a.frames[i];
    at -= a.durations[i];
  }
  return a.frames[0];
};
function imageFile(src) {
  return new Promise((resolve, reject) => {
    const im = new Image(); im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Could not load ' + src)); im.src = src;
  });
}
async function jsonFile(src) { const r = await fetch(src); if (!r.ok) throw new Error('Could not load ' + src); return r.json(); }

function drawArt() {
  if (!variants.refined) return;
  for (const {canvas, key, small} of panels) {
    const v = variants[key], g = canvas.getContext('2d');
    const f = pipFrame(v.anims, artState.pose, artState.t), size = small ? 48 : 192;
    g.clearRect(0, 0, canvas.width, canvas.height); g.imageSmoothingEnabled = false;
    g.save(); g.translate(canvas.width / 2, canvas.height - 4);
    if (artState.flip) g.scale(-1, 1);
    g.drawImage(v.img, f * v.size, 0, v.size, v.size, -size / 2, -size, size, size);
    if (artState.silhouette) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#e4b77d'; g.fillRect(-size / 2, -size, size, size); }
    g.restore();
  }
  if (artState.pose === 'walk') {
    const n = pipFrame(variants.refined.anims, 'walk', artState.t) - 4;
    document.getElementById('frame').value = n;
    document.getElementById('frame-label').textContent = (n + 1) + ' / 8';
  }
}
function artPaused(value) {
  artState.paused = value;
  const b = document.getElementById('art-pause');
  b.textContent = value ? 'Resume poses' : 'Pause poses'; b.setAttribute('aria-pressed', value);
}
function updateCombat() {
  if (!combat?.ms) return;
  const G = combat.ms.G, b = document.getElementById('run');
  b.textContent = combat.paused ? 'Run encounter' : 'Pause encounter';
  b.setAttribute('aria-pressed', !combat.paused);
  const text = `${combat.spawned} spawned · ${G.enemies.filter(e => !e.dead).length} remaining · ${G.kills} defeated · HP ${G.player.hp}/${G.player.maxHp} · ${G.time.toFixed(1)}s · ${combat.paused ? 'paused' : 'running'}${G.state === 'over' ? ' · reset to retry' : ''}`;
  if (text !== report) { report = text; document.getElementById('combat-status').textContent = text; }
}
function loop(t) {
  const dt = previous ? Math.min((t - previous) / 1000, .05) : 0; previous = t;
  if (!document.hidden) {
    if (!artState.paused) artState.t += dt * 1000;
    drawArt(); combat?.advance(dt);
  }
  requestAnimationFrame(loop);
}

document.getElementById('pose').onchange = e => { artState.pose = e.target.value; artState.t = 0; drawArt(); };
document.getElementById('art-pause').onclick = () => artPaused(!artState.paused);
document.getElementById('flip').onclick = e => { artState.flip = !artState.flip; e.target.setAttribute('aria-pressed', artState.flip); e.target.textContent = artState.flip ? 'Face right' : 'Face left'; drawArt(); };
document.getElementById('silhouette').onclick = e => { artState.silhouette = !artState.silhouette; e.target.setAttribute('aria-pressed', artState.silhouette); drawArt(); };
document.getElementById('frame').oninput = e => { artState.pose = 'walk'; document.getElementById('pose').value = 'walk'; artPaused(true); artState.t = +e.target.value * 85; drawArt(); };
document.getElementById('run').onclick = () => {
  if (!combat?.ms) return;
  if (combat.ms.G.state === 'over') combat.reset();
  combat.paused = !combat.paused; updateCombat();
  if (!combat.auto) combat.frame.contentDocument.getElementById('game').focus();
};
document.getElementById('reset').onclick = () => combat?.reset();
document.getElementById('crowd').onchange = e => combat?.reset(+e.target.value);
document.getElementById('auto').onchange = e => combat?.setAuto(e.target.checked);
document.querySelectorAll('[data-art]').forEach(b => b.onclick = () => {
  combat?.setVariant(b.dataset.art);
  document.querySelectorAll('[data-art]').forEach(q => q.setAttribute('aria-pressed', q === b));
});

async function start() {
  // Read the baseline from the same bundled snapshot as the live comparison.
  // Standalone export JSON may be in the middle of an unrelated asset rebuild.
  const frame = document.getElementById('combat'), deadline = performance.now() + 20000;
  while (!frame.contentWindow?.__ASSETS) {
    if (performance.now() > deadline) throw new Error('Build the private game preview, then reload this page.');
    await new Promise(resolve => setTimeout(resolve, 80));
  }
  const snapshot = frame.contentWindow.__ASSETS;
  const originalData = snapshot.manifest.find(m => m.name === 'garden_pip');
  const [originalImg, firstImg, firstData, refinedImg, refinedData] = await Promise.all([
    imageFile(snapshot.images.garden_pip),
    imageFile(BASE + 'character-density/pip-48.png'), jsonFile(BASE + 'character-density/manifest.json'),
    imageFile(BASE + 'pip-refinement/pip-48-v2.png'), jsonFile(BASE + 'pip-refinement/manifest.json'),
  ]);
  variants.original = { img: originalImg, size: 24, anims: originalData.anims.map(tag => {
    const frames = Array.from({length: tag.to - tag.from + 1}, (_, i) => tag.from + i);
    return {name: tag.name, frames, durations: frames.map(() => tag.dur), loop: tag.loop};
  })};
  variants.first = {img: firstImg, size: 48, anims: firstData.find(p => p.name === 'pip').anims};
  variants.refined = {img: refinedImg, size: 48, anims: refinedData.anims};
  for (const [key, title, subtitle] of [['original', 'Original', '24 × 24 · current game'], ['first', 'First study', '48 × 48 · initial translation'], ['refined', 'Refined Pip', '48 × 48 · shape & movement']]) {
    const card = document.createElement('article'); card.className = 'card';
    card.innerHTML = `<h2>${title}</h2><p>${subtitle}</p>`;
    for (const small of [false, true]) {
      if (small) { const label = document.createElement('span'); label.className = 'small-label'; label.textContent = 'Combat display size'; card.append(label); }
      const canvas = document.createElement('canvas'); canvas.width = 192; canvas.height = small ? 56 : 200;
      canvas.setAttribute('aria-label', title + (small ? ' at combat size' : ' enlarged'));
      panels.push({canvas, key, small}); card.append(canvas);
    }
    document.getElementById('cards').append(card);
  }
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) artPaused(true);
  drawArt(); requestAnimationFrame(loop);
  combat = new PipCombat(document.getElementById('combat'), variants, updateCombat);
  await combat.attach();
  document.getElementById('run').disabled = false; document.getElementById('reset').disabled = false;
  window.__PIP_REVIEW = { combat, artState, variants, drawArt };
  document.body.dataset.ready = 'true'; updateCombat();
}
start().catch(e => document.getElementById('error').textContent = e.message);
