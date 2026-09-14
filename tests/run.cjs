#!/usr/bin/env node
// tests/run.cjs - run the check suites and summarise.
//
//   node tests/run.cjs                 every tests/runtime/*.cjs (headless Node, a few seconds)
//   node tests/run.cjs --browser       every tests/browser/*.cjs (real Chrome through Playwright)
//   node tests/run.cjs --all           both
//   node tests/run.cjs rerolls sword   only files whose name contains one of the words
//   node tests/run.cjs --jobs 2        parallelism (default 4 runtime, 2 browser)
//
// A suite passes when its process exits 0. Output of failing suites is printed; passing output is kept
// short unless --verbose. Exit code 1 if anything failed, so `npm test` gates commits.
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
const flag = name => { const i = args.indexOf(name); if (i < 0) return false; args.splice(i, 1); return true; };
const opt = (name, def) => { const i = args.indexOf(name); if (i < 0) return def; const v = args[i + 1]; args.splice(i, 2); return v; };
const browser = flag('--browser'), all = flag('--all'), verbose = flag('--verbose');
const jobs = +opt('--jobs', browser && !all ? 2 : 4);
const filters = args.filter(a => !a.startsWith('--'));

const dirs = all ? ['runtime', 'browser'] : browser ? ['browser'] : ['runtime'];
if (dirs.includes('browser')) {
  try { require.resolve('playwright', { paths: [root] }); } catch (e) {
    console.error('Browser suites need Playwright: run `npm install` in the repository root (Chrome must be installed).');
    process.exit(2);
  }
  if (!fs.existsSync(path.join(root, 'demo', 'index.html'))) {
    console.error('demo/index.html is missing: run `npm run build` first.');
    process.exit(2);
  }
}
const suites = [];
for (const d of dirs) {
  const dir = path.join(__dirname, d);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir).sort()) {
    if (!f.endsWith('.cjs')) continue;
    if (filters.length && !filters.some(w => f.includes(w))) continue;
    suites.push({ kind: d, file: path.join(dir, f), name: d + '/' + f.replace(/\.cjs$/, '') });
  }
}
if (!suites.length) { console.error('no suites matched'); process.exit(2); }

function runSuite(s) {
  return new Promise(resolve => {
    const t0 = Date.now(), timeoutMs = s.kind === 'browser' ? 300000 : 120000;
    const p = spawn(process.execPath, [s.file], { cwd: root, env: process.env });
    let out = '';
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    const timer = setTimeout(() => { out += `\n[timeout after ${timeoutMs / 1000}s]`; p.kill(); }, timeoutMs);
    p.on('close', code => { clearTimeout(timer); resolve({ ...s, code, out, ms: Date.now() - t0 }); });
  });
}

(async () => {
  const results = [], queue = suites.slice();
  await Promise.all(Array.from({ length: Math.max(1, jobs) }, async () => {
    while (queue.length) {
      const r = await runSuite(queue.shift());
      results.push(r);
      const tag = r.code === 0 ? 'PASS' : 'FAIL';
      console.log(`${tag}  ${(r.ms / 1000).toFixed(1).padStart(5)}s  ${r.name}`);
      if (r.code !== 0 || verbose) console.log(r.out.trim().split('\n').map(l => '      ' + l).join('\n'));
    }
  }));
  const failed = results.filter(r => r.code !== 0);
  console.log(`\n${results.length - failed.length}/${results.length} suites passed` +
    (failed.length ? ': FAILED ' + failed.map(f => f.name).join(', ') : ''));
  process.exit(failed.length ? 1 : 0);
})();
