// The simulation goldens (tests/golden/sim.json): seeded autopilot runs through both fields, every arena kind,
// a boss kill and both ways to lose must play out exactly as recorded. A difference means behaviour changed.
// Meant to change it? `node tests/golden/record.cjs sim` and say why in the commit (tests/README.md).
const G = require('../golden/lib.cjs'), load = require('../harness.cjs');
(async () => {
  const golden = G.readJson('sim.json'), problems = [];
  for (const name of new Set([...Object.keys(G.SCENARIOS), ...Object.keys(golden)])) {
    if (!golden[name]) problems.push(name + ': not in the golden (a new scenario: record it)');
    else if (!G.SCENARIOS[name]) problems.push(name + ': in the golden, but the scenario is gone');
    else problems.push(...G.compareTrace(name, golden[name], await G.runScenario(name, load)));
  }
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log(`golden sim ok: ${Object.keys(golden).length} scenarios replayed tick for tick`);
})().catch(e => { console.error(e.stack || e.message); process.exit(1); });
