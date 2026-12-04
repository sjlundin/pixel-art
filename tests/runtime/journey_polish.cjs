// Fixes from the 2026-11-24 fresh-save playthrough (docs/log/2026-11-24-fresh-save-playthrough.md), default game:
// a guardian already beaten is never walked into (its ring wakes only when asked), the objective never sends the hero to
// burn thorns before the gate behind them can open, the shrine says what a rank really gives here, the result screen lists
// what an expedition won for good, and the Warden has one name.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load({ search: '?dbg=1' }), g = () => ms.G, S = ms.META.story;
  assert(ms.SLICE);

  // ---- the shrine's words match its halved steps
  assert.equal(ms.shrineDesc('might'), '+4% weapon damage'); assert.equal(ms.shrineDesc('armor'), '+1 half heart at the start');
  assert.equal(ms.shrineDesc('luck'), ms.STATS ? ms.STATS.luck.desc : ms.shrineDesc('luck'), 'the whole blessings keep their text');
  ms.menu('shrine');
  const might = ms.menuItems(ms.HUB.menu).find(i => i.key === 'might'); assert.equal(might.desc, '+4% weapon damage', 'and the menu shows them');
  const dmg0 = g().mods.dmg; ms.META.acorns = 50; ms.press('Enter'); assert(Math.abs(g().mods.dmg / dmg0 - 1.04) < 1e-9, 'one rank of Might is 4%, as written');
  ms.press('Escape');

  // ---- the Warden has one name
  assert.equal(ms.ETYPES.bone_knight.title, 'THE WARDEN');

  // ---- the objective: with the lantern but no Woods lead, Violet comes before the thorns
  Object.assign(S, { gateLead: true, morrel: true, beacons: true, errand: true, bossLead: true, rescue: true, violet: true, emberLantern: true });
  ms.META.journey.owned = true;
  assert(!/BURN THE THORNS/.test(ms.worldObjective()), 'no thorns while the gate behind them stays shut: ' + ms.worldObjective());
  assert(/VIOLET/.test(ms.worldObjective()), 'Violet is the next step');
  Object.assign(S, { gatewayLead: true, gatewayAccepted: true, gatewayPowered: true, gatewayReward: true, woodsLead: true, alderGrimoire: true });
  assert(/BURN THE THORNS/.test(ms.worldObjective()), 'once the Woods lead is held, the thorns are the objective');

  // ---- what an expedition won for good
  g().storyStart = { gateLead: true, morrel: true, beacons: true, errand: true, bossLead: true };
  const won = ms.expeditionWon(); assert(won.some(l => /Violet/.test(l)) && won.some(l => /Ember Lantern/.test(l)) && won.some(l => /Duplicator/.test(l)));
  assert(!won.some(l => /Morrel/.test(l)), 'not what was already held when it set out');
  g().storyStart = Object.assign({}, S); assert.equal(ms.expeditionWon().length, 0, 'an expedition that won nothing lists nothing');

  // ---- a beaten King is asked for, never walked into
  ms.META.regions.meadow = { clears: 1, best: 200 }; assert(ms.regionClears('meadow') > 0);
  ms.toStone(); ms.tick(5);
  assert(!g().arena, 'standing at the stone does not seal the ring'); assert.equal(g().reg.meadow.state, 'sleep'); assert(g().ringAsk, 'it offers the fight instead');
  if (ms.HUB.near) { g().player.y += 40; ms.tick(2); }
  g().banner = null; g().bannerQ = []; g().questShow = 0;   // the row is free once the opening objective has been read
  assert.equal(ms.HUB.near, null); assert.match(ms.hudMessage().msg, /RING IS QUIET.*CALL KING SHROOMP OUT AGAIN/);
  ms.tick(120); assert(!g().arena, 'however long the hero stands there');
  ms.press('e'); ms.tick(2); assert.equal(g().arena?.kind, 'ring', 'E calls him out'); assert(!g().ringAsk);
  ms.render();
  console.log('PASS: journey polish: shrine text, Warden name, objective order, expedition winnings, the quiet ring');
})().catch(e => { console.error(e); process.exitCode = 1; });
