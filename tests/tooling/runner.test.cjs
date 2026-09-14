const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const { spawn, spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '../..');
const env = { ...process.env };
for (const key of ['MS_TEST_GAME', 'MS_TEST_RUN_DIR', 'MS_TEST_SEED']) delete env[key];

test('invalid worker counts, missing arguments, unknown flags and empty selections fail', () => {
  for (const args of [['--jobs', 'invalid'], ['--jobs', '0'], ['--jobs', '-1'],
    ['--jobs', '1.5'], ['--jobs', 'Infinity'], ['--jobs'], ['--seed'], ['--typo'], ['no-such-suite']]) {
    const run = spawnSync(process.execPath, ['tests/run.cjs', ...args], { cwd: root, env, encoding: 'utf8' });
    assert.equal(run.status, 2, args.join(' ') + '\n' + run.stdout + run.stderr);
    assert(!run.stdout.includes('suites passed'));
  }
});

function fixture(t) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'meadow-tools-'));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(project)), path.resolve(os.tmpdir()));
    assert(path.basename(project).startsWith('meadow-tools-'));
    fs.rmSync(project, { recursive: true, force: true });
  });
  const put = (file, text) => {
    const target = path.join(project, file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, text);
  };
  for (const file of ['tests/run.cjs', 'tests/session.cjs', 'tools/build_demo.py'])
    put(file, fs.readFileSync(path.join(root, file)));
  put('node_modules/playwright/index.js', '// Runner checks availability; fixture suite needs no browser.');
  put('src/game/ORDER.txt', 'main.js\n');
  put('src/game/main.js', 'globalThis.version = 2;');
  put('src/page.html', '<!--ASSETS--><!--GAME-->');
  put('export/manifest.json', '[]');
  put('art/maps/realm-atlas.png', 'atlas fixture bytes');
  put('demo/index.html', 'old shared page');
  put('tests/browser/current.cjs', `
    const fs = require('node:fs'), assert = require('node:assert/strict');
    const { gamePath, shotDir } = require('../session.cjs');
    assert(fs.readFileSync(gamePath(), 'utf8').includes('version = 2'));
    fs.writeFileSync(require('node:path').join(shotDir('scenario'), 'result.txt'), process.env.MS_TEST_SEED);
    console.log('verified current source');
  `);
  return { project, put };
}

function run(project, ...args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, ['tests/run.cjs', ...args], { cwd: project, env });
    let out = '';
    child.stdout.on('data', chunk => { out += chunk; });
    child.stderr.on('data', chunk => { out += chunk; });
    child.on('error', reject);
    child.on('close', code => resolve({ code, out }));
  });
}

test('concurrent browser runs build fresh private pages and retain separate logs and reports', async t => {
  const { project } = fixture(t);
  const runs = await Promise.all([run(project, '--browser', '--seed', 'a'), run(project, '--browser', '--seed', 'b')]);
  for (const result of runs) assert.equal(result.code, 0, result.out);
  assert.equal(fs.readFileSync(path.join(project, 'demo/index.html'), 'utf8'), 'old shared page');
  const outputs = path.join(project, 'scratch/tests');
  const dirs = fs.readdirSync(outputs);
  assert.equal(dirs.length, 2);
  const seeds = new Set();
  for (const dir of dirs) {
    const output = path.join(outputs, dir);
    const report = JSON.parse(fs.readFileSync(path.join(output, 'results.json')));
    assert.equal(report.results.length, 1);
    assert.equal(report.results[0].code, 0);
    assert.match(report.gameSha256, /^[a-f0-9]{64}$/);
    assert.equal(fs.readFileSync(path.join(output, 'scenario/result.txt'), 'utf8'), report.seed);
    assert(fs.readFileSync(path.join(output, report.results[0].log), 'utf8').includes('verified current source'));
    assert(fs.readFileSync(path.join(output, 'index.html'), 'utf8').includes('Open tested game'));
    seeds.add(report.seed);
  }
  assert.deepEqual(seeds, new Set(['a', 'b']));
});

test('a browser build failure stops the run instead of testing the existing page', async t => {
  const { project, put } = fixture(t);
  put('src/game/main.js', 'globalThis.version = ;');
  const result = await run(project, '--browser');
  assert.equal(result.code, 1, result.out);
  assert(result.out.includes('Browser game build failed'));
  assert(!result.out.includes('suites passed'));
  assert.equal(fs.readFileSync(path.join(project, 'demo/index.html'), 'utf8'), 'old shared page');
});

test('the harness repeats gameplay with a seed without changing host randomness', async () => {
  const load = require('../harness.cjs');
  const hostRandom = Math.random;
  const scenario = async seed => {
    const ms = await load({ seed });
    ms.warp(88, 60);
    ms.G.player.inv = 1000;
    ms.tick(180);
    assert(ms.G.enemies.length > 0);
    return JSON.stringify(ms.G.enemies.map(e => [e.type, e.x, e.y, e.hp]));
  };
  assert.equal(await scenario('repeat'), await scenario('repeat'));
  assert.notEqual(await scenario('repeat'), await scenario('different'));
  assert.equal(Math.random, hostRandom);
});
