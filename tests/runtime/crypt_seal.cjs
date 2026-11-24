// The Sunken Crypt's stair is a locked door you can see until the King falls, with a sign beside it to read
// (field.js), and the HUD's words take turns on one message row instead of stacking (hud.js, spawning.js).
const assert = require('node:assert/strict'), load = require('../harness.cjs');
(async () => {
  const ms = await load(), g = () => ms.G;
  Object.assign(ms.META.story, { gateLead: true, morrel: true }); ms.ward();
  const M = g().map, gate = M.gates.find(q => q.to === 'crypt'), ent = M.props.find(p => p.name === 'crypt_entrance');
  ms.warp(gate.tx, gate.ty + 4); ms.tick(1); if (g().waypointTutorial) ms.press('Enter');
  g().enemies = []; g().spawnT = 1e9;

  // at the door: the sealed art, the reason on the row, no Enter button, and walking in goes nowhere
  const p = g().player; p.x = gate.x; p.y = gate.y + 22; g().banner = null; g().bannerQ = []; g().questShow = 0; ms.tick(2);
  assert.equal(gate.open, false, 'sealed until the King falls'); assert.equal(ent.d.a, 'sealed', 'and it looks sealed');
  assert.equal(g().nearGate, gate); assert.match(ms.hudMessage().msg, /SEALED/);
  assert(!ms.fieldControls().some(b => b.key === 'e'), 'no Enter button at a sealed door');
  ms.press('e'); p.y = gate.y + 4; ms.tick(10); assert.equal(g().regionKey, 'meadow', 'the sealed stair takes you nowhere');

  // the sign: Enter reads it as a note (the world holds still while a menu is open), and it names the King
  const sign = M.keepers.find(k => k.role === 'sign'); assert(sign, 'a sign stands by the stair');
  ms.warp((sign.x - 8) / 16, (sign.y - 8) / 16 + 1); ms.tick(1); assert.equal(ms.HUB.near, sign);
  assert.equal(ms.hudMessage()?.kind === 'prompt', false, 'the bubble over the sign is the cue, not a second line');
  ms.press('Enter'); assert.equal(ms.HUB.menu?.kind, 'note'); assert.match(ms.HUB.menu.t.line, /King/);
  ms.render(); ms.press('Escape'); assert.equal(ms.HUB.menu, null);

  // the King falls: the door opens, the art follows, the sign speaks of what lies below
  g().reg.meadow.state = 'cleared'; ms.tick(1);
  assert(gate.open); assert.equal(ent.d.a, 'idle'); assert.match(ms.signText('crypt'), /crumbled/);

  // one row, one line at a time: the newest banner speaks at once, the one it cut short comes back after it
  g().banner = null; g().bannerQ = [];
  ms.banner('FIRST', '#fff'); ms.banner('SECOND', '#fff');
  assert.equal(g().banner.msg, 'SECOND'); assert.equal(ms.hudMessage().msg, 'SECOND');
  ms.banner('SECOND', '#fff'); assert.equal(g().bannerQ.length, 1, 'the same words never queue twice');
  ms.tick(60 * 2); assert.equal(g().banner.msg, 'FIRST', 'the interrupted banner returns');
  // a new objective waits for the row and then gets its full few seconds
  g().questShow = 6; ms.tick(30); assert.equal(g().questShow, 6, 'the objective waits while a banner holds the row');
  for (let i = 0; i < 60 * 5 && g().banner; i++) ms.tick(1);
  assert.equal(ms.hudMessage().kind, 'quest');
  console.log('crypt seal ok: sealed door art + row reason, the sign reads as a note, opens when the King falls; banners take turns');
})().catch(e => { console.error(e); process.exitCode = 1; });
