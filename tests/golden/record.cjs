#!/usr/bin/env node
// tests/golden/record.cjs - write the goldens from the tree as it is now.
//
//   node tests/golden/record.cjs               all three
//   node tests/golden/record.cjs sim art       only those (sim | art | regions)
//   node tests/golden/record.cjs sim woods     only the scenarios whose name contains a word
//
// Record again only when behaviour or art is MEANT to change (a fix, a new sprite, an edited region), and
// say so in the commit. During the refactor's no-behaviour-change phases a failing golden is a bug in the
// refactor, never a reason to record. See tests/README.md.
const fs = require('node:fs'), path = require('node:path');
const G = require('./lib.cjs'), load = require('../harness.cjs');
const words = process.argv.slice(2), kinds = ['sim', 'art', 'regions'];
const chosen = words.filter(w => kinds.includes(w)), filters = words.filter(w => !kinds.includes(w));
const want = k => !chosen.length || chosen.includes(k);

(async () => {
  if (want('sim')) {
    const file = path.join(G.DIR, 'sim.json'), all = fs.existsSync(file) && filters.length ? G.readJson('sim.json') : {};
    for (const name of Object.keys(G.SCENARIOS)) {
      if (filters.length && !filters.some(w => name.includes(w))) continue;
      const t0 = Date.now(); all[name] = await G.runScenario(name, load);
      const last = all[name].checkpoints.at(-1);
      console.log(`sim  ${name.padEnd(14)} ${String(all[name].ticks).padStart(5)} ticks  ends ${last.state}, level ${last.level}, ${last.kills} kills, ${last.rng} random calls  (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
    }
    fs.writeFileSync(file, G.lines(all));
  }
  if (want('art')) {
    const art = G.artFrames();
    fs.writeFileSync(path.join(G.DIR, 'art.json'), G.lines(art));
    console.log(`art  ${Object.keys(art).length} sprites, ${Object.values(art).reduce((n, s) => n + s.frames.length, 0)} frames`);
  }
  if (want('regions')) {
    fs.mkdirSync(G.goldenRegionDir, { recursive: true });
    for (const k of G.regionKeys(G.goldenRegionDir)) fs.unlinkSync(path.join(G.goldenRegionDir, k + '.json'));
    for (const k of G.regionKeys(G.regionDir)) fs.writeFileSync(path.join(G.goldenRegionDir, k + '.json'), G.readText(path.join(G.regionDir, k + '.json')));
    console.log('regions  ' + G.regionKeys(G.regionDir).join(', '));
  }
})().catch(e => { console.error(e.stack || e.message); process.exitCode = 1; });
