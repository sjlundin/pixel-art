// Shared by the runner and standalone browser suites. No production files are written.
const fs = require('node:fs'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
let directory, game;

function runDir() {
  if (!directory) {
    const parent = path.join(root, 'scratch', 'tests');
    fs.mkdirSync(parent, { recursive: true });
    directory = process.env.MS_TEST_RUN_DIR || fs.mkdtempSync(path.join(parent,
      new Date().toISOString().replace(/[:.]/g, '-') + '-'));
    fs.mkdirSync(directory, { recursive: true });
  }
  return directory;
}

function gamePath() {
  if (!game) {
    const out = process.env.MS_TEST_GAME || path.join(runDir(), 'game.html');
    if (!process.env.MS_TEST_GAME) {
      const built = spawnSync(process.env.PYTHON || 'python',
        [path.join(root, 'tools', 'build_demo.py'), '--out', out],
        { cwd: root, encoding: 'utf8' });
      if (built.error || built.status !== 0)
        throw new Error('Browser game build failed:\n' + (built.error || built.stderr || built.stdout));
      console.log('Fresh browser game: ' + out);
    }
    if (!fs.existsSync(out)) throw new Error('Browser game snapshot is missing: ' + out);
    game = out;
  }
  return game;
}

function shotDir(name) {
  const dir = path.join(runDir(), name);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function writeReport(results, seed) {
  const dir = runDir();
  const relative = file => path.relative(dir, file).replace(/\\/g, '/');
  const pictures = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const file = path.join(folder, entry.name);
    return entry.isDirectory() ? pictures(file) : /\.png$/i.test(entry.name) ? [relative(file)] : [];
  });
  const info = { seed, game: game ? relative(game) : null,
    gameSha256: game ? createHash('sha256').update(fs.readFileSync(game)).digest('hex') : null,
    results, screenshots: pictures(dir) };
  fs.writeFileSync(path.join(dir, 'results.json'), JSON.stringify(info, null, 2) + '\n');
  const escape = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const link = file => file.split('/').map(encodeURIComponent).join('/');
  const rows = results.map(r => `<li class="${r.code === 0 ? 'pass' : 'fail'}">${r.code === 0 ? 'PASS' : 'FAIL'} <a href="${link(r.log)}">${escape(r.name)}</a> (${(r.ms / 1000).toFixed(1)}s)</li>`).join('\n');
  const shots = info.screenshots.map(file => `<figure><a href="${link(file)}"><img loading="lazy" src="${link(file)}" alt="${escape(file)}"></a><figcaption>${escape(file)}</figcaption></figure>`).join('\n');
  fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Game verification</title>
<style>body{font:16px system-ui;background:#171b22;color:#e6e9ef;margin:32px}a{color:#8ecbff}li{margin:8px 0}.pass{color:#93ddb2}.fail{color:#ff9b9b}.shots{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px}figure{margin:0;background:#252c36;padding:12px}img{width:100%;image-rendering:pixelated}figcaption{margin-top:8px;overflow-wrap:anywhere}code{overflow-wrap:anywhere}</style>
<h1>Game verification</h1><p>Seed: <code>${escape(seed)}</code>. ${game ? '<a href="game.html">Open tested game</a> · ' : ''}<a href="results.json">Results and build fingerprint</a></p>
<ul>${rows}</ul><h2>Screenshots for visual inspection</h2><p>Test results cover assertions. Open these images to check appearance.</p><div class="shots">${shots || '<p>No screenshots from these suites.</p>'}</div>\n`);
  return path.join(dir, 'index.html');
}

module.exports = { runDir, gamePath, shotDir, writeReport };
