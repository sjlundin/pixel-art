#!/usr/bin/env node
// tests/run.cjs - run the check suites and summarise.
//
//   node tests/run.cjs                 every tests/runtime/*.cjs (headless Node, a few seconds)
//   node tests/run.cjs --browser       every tests/browser/*.cjs (real Chrome through Playwright)
//   node tests/run.cjs --all           both
//   node tests/run.cjs rerolls sword   only files whose name contains one of the words
//   node tests/run.cjs --jobs 2        parallelism (default 4 runtime, 2 browser)
//   node tests/run.cjs --seed hunt-42  reproduce the same random choices
//
// A suite passes when its process exits 0. Output of failing suites is printed; passing output is kept
// short unless --verbose. Exit code 1 if anything failed, so `npm test` gates commits.
const fs = require('node:fs'), path = require('node:path'), { spawn } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const { runDir, gamePath, writeReport } = require('./session.cjs');

const args = process.argv.slice(2);
const usageError = message => { console.error(message); process.exit(2); };
let browser = false, all = false, verbose = false, jobs;
let seed = process.env.MS_TEST_SEED || 'meadow';
const filters = [];
for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--browser') browser = true;
  else if (arg === '--all') all = true;
  else if (arg === '--verbose') verbose = true;
  else if (arg === '--jobs' || arg === '--seed') {
    const value = args[++i];
    if (!value || value.startsWith('--')) usageError(arg + ' requires a value');
    if (arg === '--seed') seed = value;
    else {
      jobs = Number(value);
      if (!Number.isSafeInteger(jobs) || jobs < 1) usageError('--jobs must be a positive integer');
    }
  } else if (arg.startsWith('-')) usageError('Unknown option: ' + arg);
  else filters.push(arg);
}
jobs = jobs === undefined ? (browser && !all ? 2 : 4) : jobs;

const dirs = all ? ['runtime', 'browser'] : browser ? ['browser'] : ['runtime'];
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
if (suites.some(s => s.kind === 'browser')) {
  try { require.resolve('playwright', { paths: [root] }); } catch (e) {
    usageError('Browser suites need Playwright: run `npm install` (Chrome must be installed).');
  }
}

function runSuite(s, env) {
  return new Promise(resolve => {
    const t0 = Date.now(), timeoutMs = s.kind === 'browser' ? 300000 : 120000;
    const p = spawn(process.execPath, [s.file], { cwd: root, env });
    let out = '', timedOut = false;
    p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
    const timer = setTimeout(() => { timedOut = true; out += `\n[timeout after ${timeoutMs / 1000}s]`; p.kill(); }, timeoutMs);
    p.on('error', e => { out += '\n' + e.message; });
    p.on('close', code => { clearTimeout(timer); resolve({ ...s, code: timedOut ? 1 : code, out, ms: Date.now() - t0 }); });
  });
}

(async () => {
  const directory = runDir();
  const env = { ...process.env, MS_TEST_RUN_DIR: directory, MS_TEST_SEED: seed };
  // Every suite in this run uses the same freshly built game. Never write demo/index.html here.
  if (suites.some(s => s.kind === 'browser')) env.MS_TEST_GAME = gamePath();
  fs.mkdirSync(path.join(directory, 'logs'), { recursive: true });
  console.log(`Seed: ${seed}\nArtifacts: ${directory}`);
  const results = [], queue = suites.slice();
  await Promise.all(Array.from({ length: Math.min(jobs, suites.length) }, async () => {
    while (queue.length) {
      const r = await runSuite(queue.shift(), env);
      const log = 'logs/' + r.name.replace('/', '-') + '.log';
      fs.writeFileSync(path.join(directory, log), r.out);
      results.push({ name: r.name, code: r.code, ms: r.ms, log });
      const tag = r.code === 0 ? 'PASS' : 'FAIL';
      console.log(`${tag}  ${(r.ms / 1000).toFixed(1).padStart(5)}s  ${r.name}`);
      if (r.code !== 0 || verbose) console.log(r.out.trim().split('\n').map(l => '      ' + l).join('\n'));
    }
  }));
  const failed = results.filter(r => r.code !== 0);
  if (results.length !== suites.length) throw new Error('Not every selected suite completed');
  results.sort((a, b) => a.name.localeCompare(b.name));
  const report = writeReport(results, seed);
  console.log(`\n${results.length - failed.length}/${results.length} suites passed` +
    (failed.length ? ': FAILED ' + failed.map(f => f.name).join(', ') : ''));
  console.log('Report: ' + report);
  process.exitCode = failed.length ? 1 : 0;
})().catch(e => { console.error(e.message); process.exitCode = 1; });
