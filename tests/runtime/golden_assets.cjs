// The art and region goldens (tests/golden/art.json, tests/golden/regions/): every exported frame must have the
// recorded pixels and manifest entry, every composed region the recorded text. However the files come to be
// built, the game must be handed the same pictures and the same maps.
// Meant to change them? `node tests/golden/record.cjs art regions` and say why in the commit (tests/README.md).
const G = require('../golden/lib.cjs');
const problems = [...G.compareArt(G.readJson('art.json'), G.artFrames()), ...G.compareRegions()];
if (problems.length) { console.error(problems.slice(0, 40).join('\n') + (problems.length > 40 ? `\n... and ${problems.length - 40} more` : '')); process.exit(1); }
console.log(`golden assets ok: ${Object.keys(G.readJson('art.json')).length} sprites, ${G.regionKeys(G.goldenRegionDir).length} regions`);
