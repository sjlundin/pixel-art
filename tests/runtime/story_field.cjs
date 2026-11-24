// The story spine in the default field-and-arena game (field.js; docs/features/FIELD_SLICE.md): Morrel's beacons
// lit in a calm field, the town lead, Violet's rescue in the King's ring (an arena from the clean kit), Violet
// recruited, the crypt opening once the King has fallen, and the Covenant Candle as an arena whose fall costs only
// the attempt. farm_story and gateway_ritual keep the same journey under ?classic=1.
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load(), g = () => ms.G;
  const talk = role => { const k = g().map.keepers.find(k => k.role === role); ms.warp((k.x - 8) / 16, (k.y - 8) / 16); g().enemies = g().enemies.filter(e => e.pack); ms.tick(1); assert.equal(ms.HUB.near.role, role); ms.press('Enter'); ms.press('Enter'); };
  assert(ms.SLICE, 'field and arena is the default game');

  // ---- Morrel's beacons in the field: no waves, no clock, no XP while you light them
  ms.toStone(); ms.tick(1); assert.equal(g().reg.meadow.state, 'sleep');
  talk('morrel'); assert(!ms.META.story.morrel);
  const lv = g().level;
  for (const b of g().map.beacons) { ms.warp(b.tx, b.ty); g().player.inv = 9; ms.tick(1); }
  assert.equal(g().reg.meadow.beacons, 3); assert(ms.META.story.beacons);
  assert(g().enemies.every(e => e.pack), 'only field packs'); assert.equal(g().level, lv, 'no levels in the field');
  talk('morrel'); assert(ms.META.story.morrel); if (g().state === 'choice') ms.press('Escape'); assert.equal(g().state, 'play');

  // ---- the town lead, then Violet's rescue: waking the King seals his ring as an arena
  ms.ward(); talk('morrelTown'); assert(ms.META.story.bossLead);
  ms.toStone(); ms.tick(1); talk('violetRescue'); assert(ms.META.story.rescue);
  ms.tick(2); assert.equal(g().arena?.kind, 'ring', 'the rescue opens the King\'s ring');
  assert(!ms.kingFallen()); assert(!g().map.gates.find(q => q.to === 'crypt').open, 'the crypt waits on the King');
  g().arena.left = 0; ms.tick(1);
  for (let i = 0; i < 600 && g().bossIntro; i++) ms.tick(1);
  const king = g().enemies.find(e => e.boss); assert.equal(king?.type, 'king_shroomp');
  g().player.inv = 1000; ms.killEnemy(king); ms.tick(2); g().choiceAt = 0;
  assert.equal(g().arena, null, 'the ring opens'); assert.equal(g().reg.meadow.state, 'cleared');
  assert(ms.META.story.violet && ms.HEROES.violet.unlock.test(), 'Violet is rescued and can be chosen');
  assert(ms.kingFallen(), 'the crypt can open now');

  // ---- Violet in town, Alder's ritual: an arena from her clean kit, a fall costs the attempt only
  ms.ward(); ms.META.gatewayLegacy = false; ms.META.story.gatewayLead = true; ms.META.hero = 'violet'; ms.ward();
  assert.equal(g().heroKey, 'violet');
  ms.warp(88, 60); ms.tick(1); assert(g().begun, 'out of town, the expedition begins and its kit is taken');
  const kitLevel = g().level; ms.gainXp(400); while (g().state === 'levelup') ms.press('1');
  const fieldLevel = g().level; assert(fieldLevel > kitLevel);
  talk('grandWizard'); assert(ms.gatewayActive()); assert.equal(g().arena?.kind, 'ritual', 'the candle is an arena');
  assert.equal(g().level, kitLevel, 'the ritual starts from the kit');
  const p = g().player; p.inv = 0; p.roll = null; g().mods.revives = 0; g().mods.guardCd = 0; ms.hurtPlayer(999, null);
  assert.equal(g().state, 'play', 'a fall in the ritual is not the end of the expedition'); assert(!g().ended);
  assert.equal(g().arena, null); assert.equal(g().map.ritual.state, 'failed'); assert(!ms.META.story.gatewayPowered);
  assert.equal(g().level, fieldLevel, 'and the field build comes back');

  // ---- and again, to the end: the candle powers the gate and the Woods lead opens
  g().enemies = []; talk('grandWizard'); assert(ms.gatewayActive()); assert.equal(g().arena?.kind, 'ritual');
  g().player.inv = 1e9; g().weapons = { fireball: 5, holy_book: 5 };
  for (let i = 0; i < 60 * 150 && g().map.ritual.state === 'active'; i++) { ms.tick(1); while (g().state === 'levelup') ms.press('1'); }
  assert.equal(g().map.ritual.state, 'complete'); if (g().state === 'choice') ms.press('Escape');
  assert(ms.META.story.gatewayPowered, 'the ritual powers the gate');
  assert.equal(g().arena, null, 'the arena ends with the ritual'); assert.equal(g().level, fieldLevel);
  const vault = g().map.props.find(q => q.name === 'vault');
  for (let i = 0; i < 6 && !ms.META.story.woodsLead; i++) { p.x = vault.x; p.y = vault.y + 10 + i * 2; ms.tick(2); while (g().state === 'levelup') ms.press('1'); }
  assert(ms.META.story.gatewayReward && ms.META.story.woodsLead, 'Alder\'s chest opens the Woods lead');
  assert.equal(g().passives.amount, 1, 'the gift rank lands in the field build');
  console.log('story field ok: beacons in the field, King\'s ring rescue, Violet, crypt gate, the candle as an arena');
})().catch(e => { console.error(e); process.exitCode = 1; });
