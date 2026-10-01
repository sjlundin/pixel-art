// Read-only combat observation. No random draws, simulation clocks or saved history.
let combatStatsEnabled = true, lastCombatStats = null;
let combatSlowSeen = new WeakMap();
function combatSource(owner, channel = 'primary', trigger = null) {
  return { owner, channel, trigger };
}
function combatChannel(source, channel) {
  return combatSource(source?.owner || 'unattributed', channel, source?.trigger || null);
}
function combatMetrics() {
  return { damage: 0, kills: 0, interrupts: 0, knockbacks: 0, enemiesSlowed: 0,
    slowSeconds: 0, guards: 0, quicksteps: 0, pulls: 0, ownedSeconds: 0, channels: {}, triggerDamage: {} };
}
function combatBuild() {
  return { hero: G.heroKey, mastery: G.rank, weapons: {...G.weapons}, passives: {...G.passives},
    shrine: {...G.shrineStats}, preparation: G.boosts.slice() };
}
function combatRecord() {
  return combatStatsEnabled && G?.begun && !G.ended ? G.combatStats : null;
}
function combatRegion(record, key = G.regionKey) {
  return record.regions[key] || (record.regions[key] = { seconds: 0, damage: 0, kills: 0,
    enemiesSlowed: 0, slowSeconds: 0, sources: {} });
}
function combatRow(record, owner) {
  if (!record.sources[owner]) {
    const [kind, key] = owner.split(':');
    record.sources[owner] = { ...combatMetrics(), owner, kind, key,
      name: kind === 'weapon' ? WEAPONS[key].name : kind === 'hero' ? HEROES[key].name :
        owner === 'pickup:bomb_crate' ? 'Bomb pickup' : 'Unattributed',
      acquiredAt: record.seconds, rank: kind === 'weapon' ? G.weapons[key] || 0 : null };
  }
  return record.sources[owner];
}
function combatRows(record, owner) {
  const row = combatRow(record, owner), region = combatRegion(record);
  return [row, region.sources[owner] || (region.sources[owner] = combatMetrics())];
}
function combatCheckpoint(reason) {
  const record = combatRecord(); if (!record) return;
  const build = combatBuild();
  record.build = build; record.region = G.regionKey;
  // Bounded history; damage/utility totals are never dropped when this fills.
  if (record.checkpoints.length < 256) record.checkpoints.push({ at: record.seconds,
    region: G.regionKey, reason, build });
  else record.omittedCheckpoints++;
  for (const [key, rank] of Object.entries(G.weapons)) combatRow(record, 'weapon:' + key).rank = rank;
}
function beginCombatStats() {
  G.combatStats = combatStatsEnabled ? { seconds: 0, damage: 0, kills: 0, enemiesSlowed: 0,
    slowSeconds: 0, sources: {}, regions: {},
    region: G.regionKey, build: combatBuild(), checkpoints: [], omittedCheckpoints: 0 } : null;
  combatSlowSeen = new WeakMap();
  combatCheckpoint('departure');
  if (combatRecord()) combatRow(G.combatStats, 'hero:' + G.heroKey);
}
function clearCombatStats() {
  if (G) G.combatStats = null;
  lastCombatStats = null; combatSlowSeen = new WeakMap();
}
function freezeCombatStats(value) {
  if (value && typeof value === 'object') {
    for (const child of Object.values(value)) freezeCombatStats(child);
    Object.freeze(value);
  }
  return value;
}
function endCombatStats(reason) {
  const record = combatRecord(); if (!record) return;
  combatCheckpoint(reason);
  lastCombatStats = freezeCombatStats(JSON.parse(JSON.stringify({...record, outcome: reason})));
  G.combatStats = null;
}
function combatStatsSnapshot() {
  // Detached snapshots keep consumers (including a future panel) from editing the collector.
  return JSON.parse(JSON.stringify({ current: G?.combatStats || null, last: lastCombatStats }));
}
function advanceCombatStats(dt) {
  const record = combatRecord(); if (!record) return;
  record.seconds += dt; combatRegion(record).seconds += dt;
  for (const key of Object.keys(G.weapons)) {
    for (const row of combatRows(record, 'weapon:' + key)) row.ownedSeconds += dt;
  }
  for (const row of combatRows(record, 'hero:' + G.heroKey)) row.ownedSeconds += dt;
}
function recordCombatDamage(e, before, source) {
  const damage = Math.max(0, Math.min(before, before - e.hp));
  // Preserve the first lethal owner before arcs/Hex can re-enter this target.
  if (before > 0 && e.hp <= 0) e.combatLethalSource = source || combatSource('unattributed');
  const record = combatRecord(); if (!record || !damage) return;
  const owner = source?.owner || 'unattributed', channel = source?.channel || 'primary';
  for (const row of combatRows(record, owner)) {
    row.damage += damage; row.channels[channel] = (row.channels[channel] || 0) + damage;
    if (source?.trigger) row.triggerDamage[source.trigger] = (row.triggerDamage[source.trigger] || 0) + damage;
  }
  record.damage += damage; combatRegion(record).damage += damage;
}
function recordCombatUtility(source, key, amount = 1) {
  const record = combatRecord(); if (!record || !amount) return;
  for (const row of combatRows(record, source?.owner || 'unattributed')) row[key] += amount;
}
function recordCombatKill(e) {
  const record = combatRecord(); if (!record) return;
  recordCombatUtility(e.combatLethalSource, 'kills');
  record.kills++; combatRegion(record).kills++;
}
function trackCombatSlow(e, duration, source) {
  // Max-duration slow keeps the existing source on ties; a shorter application cannot steal it.
  if (duration > (e.slow || 0)) e.combatSlowSource = source || combatSource('unattributed');
}
function recordCombatSlow(e, dt) {
  const record = combatRecord(); if (!record || e.slow <= 0 || e.dead) return;
  const owner = e.combatSlowSource?.owner || 'unattributed';
  let seen = combatSlowSeen.get(e);
  if (!seen) { seen = new Set(); combatSlowSeen.set(e, seen); }
  const rows = combatRows(record, owner), keys = [owner, G.regionKey + '/' + owner];
  rows.forEach((row, i) => {
    row.slowSeconds += dt;
    if (!seen.has(keys[i])) { row.enemiesSlowed++; seen.add(keys[i]); }
  });
  [record, combatRegion(record)].forEach((total, i) => {
    const key = i ? 'region:' + G.regionKey : 'all';
    total.slowSeconds += dt;
    if (!seen.has(key)) { total.enemiesSlowed++; seen.add(key); }
  });
}
