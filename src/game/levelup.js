// ------------------------------------------------------------ level-up choices
function evoReady(k) { return formulaKnown(k) && G.weapons[k] === 5 && EVOS[k] && (G.passives[EVOS[k].with] || 0) > 0; }
function rollChoices(vault) {
  const opts = [], owned = Object.keys(G.weapons), ownedP = Object.keys(G.passives), out = [];
  for (const k in G.weapons) if (evoReady(k) && !out.length) out.push({ type: 'evo', key: k, lv: 5 });
  for (const k in WEAPONS) {
    const lv = G.weapons[k] || 0;
    if (lv >= 5) continue;
    if (lv === 0 && (owned.length >= maxWeapons() || !weaponOpen(k, G.heroKey))) continue;
    opts.push({ type: 'weapon', key: k, lv, w: vault && lv === 0 ? 3 : 1 });
  }
  for (const k in PASSIVES) {
    if(k==='amount'&&!META.unlocks.amount&&!(vault&&META.gatewayLegacy))continue;
    const d = PASSIVES[k], lv = G.passives[k] || 0;
    if (k === 'potion') { if (G.player.hp >= G.player.maxHp) continue; }
    else { if (lv >= (d.max || MAX_PASSIVE_LV)) continue; if (lv === 0 && ownedP.length >= MAX_PASSIVES) continue; }
    if (d.vault && !META.unlocks[k]) { if (vault && out.length < 3) out.push({ type: 'passive', key: k, lv }); continue; }
    opts.push({ type: 'passive', key: k, lv, w: 1 });
  }
  while (out.length < 3 && opts.length) {
    let tot = 0; for (const o of opts) tot += o.w;
    let r = Math.random() * tot, i = 0; while (i < opts.length - 1 && (r -= opts[i].w) > 0) i++;
    out.push(opts.splice(i, 1)[0]);
  }
  while (out.length < 3) out.push({ type: 'passive', key: 'potion', lv: 0 });
  return out;
}
function applyChoice() {
  const c = G.choices[G.sel]; if (!c) return;
  const p = G.player;
  if(c.type==='evo'&&!evoReady(c.key)){G.choices=rollChoices(G.vaultRoll);G.sel=0;return;}
  if (c.type === 'evo') { G.weapons[c.key] = 6; banner(`${EVOS[c.key].name.toUpperCase()}!`, '#f77622'); G.shake = 0.3; SFX.clear(); }
  else if (c.type === 'weapon') G.weapons[c.key] = (G.weapons[c.key] || 0) + 1;
  else if (c.key === 'potion') p.hp = p.maxHp; // Consumed healing never occupies a passive slot.
  else {
    G.passives[c.key] = (G.passives[c.key] || 0) + 1;
    if (c.key === 'heart') { p.maxHp += 2; p.hp = Math.min(p.maxHp, p.hp + 1); }
    if (c.key === 'magnet') p.magnet += 22;
    if (c.key === 'coin') p.xpMul += 0.2;
    if (c.key === 'might') G.mods.dmg *= 1.12;
    if (c.key === 'area') G.mods.area *= 1.12;
    if (c.key === 'cooldown') G.mods.cd *= 0.92;
    if (c.key === 'amount') G.mods.amount += 1;
    if (c.key === 'haste') p.speed *= 1.08;
    if (c.key === 'luck') G.mods.luck += 0.01;
  }
  recomputeRes();
  G.choices = null; G.vaultRoll = false; G.state = 'play'; SFX.select();
  addFx('levelup', 'burst', p.x, p.y, { follow: true });
  showNextChoice();
}
function reroll() { if (G.state !== 'levelup' || G.rerolls <= 0) return; G.rerolls--; G.choices = rollChoices(G.vaultRoll); G.sel = 0; SFX.select(); }
function recomputeRes() {
  const n = {}; for (const k in G.weapons) { const e = WEAPONS[k].elem || 'steel'; n[e] = (n[e] || 0) + 1; }
  const was = G.res; G.res = {};
  for (const e in n) if (n[e] >= 2) { G.res[e] = true; if (!was[e]) banner(`${RESONANCE[e].name} RESONANCE: ${RESONANCE[e].desc.toUpperCase()}`, ELEMENTS[e].color); }
  combatCheckpoint('build');
}
function levelUp() { G.level++; G.xpNext = Math.floor(8 + G.level * 5 + G.level * G.level * 0.9); openChest(false); }
// Store reward eligibility, not pre-rolled cards: later offers must reflect earlier picks.
// The active offer lives in G.choices; queued booleans retain each reward's vault rules.
function showNextChoice() {
  if (G.state === 'levelup' || !G.pendingChoices.length) return;
  G.vaultRoll = G.pendingChoices.shift(); G.choices = rollChoices(G.vaultRoll);
  G.sel = 0; G.state = 'levelup'; SFX.levelup();
}
function openChest(vault) { G.pendingChoices.push(!!vault); showNextChoice(); }
