// A paused, read-only view of one detached collector snapshot.
const performancePanel = { records: null, game: null, back: 'play', tab: 'current',
  scope: 'all', view: 'sources', sel: 0, section: 0, detail: 'damage', detailPage: 0 };
const PERFORMANCE_PAGE_SIZE = 5;
function canOpenPerformance() {
  return screen === 'run' && G && !HUB.menu && !G.bossIntro && !G.openingThought &&
    !G.waypointTutorial && ['play','pause','choice','over','clear'].includes(G.state);
}
function openPerformance() {
  if (!canOpenPerformance()) return;
  Object.assign(performancePanel, { records: freezeCombatStats(combatStatsSnapshot()), game: G,
    back: G.state, focusPaused: G.focusPaused, tab: G.ended ? 'last' : 'current',
    scope: 'all', view: 'sources', sel: 0, section: 0, detail: 'damage', detailPage: 0 });
  G.state = 'performance'; resetHeldInput(); SFX.select();
}
function closePerformance() {
  if (G !== performancePanel.game || G.state !== 'performance') return;
  G.state = performancePanel.back; G.focusPaused = performancePanel.focusPaused;
  performancePanel.records = null; performancePanel.game = null;
  resetHeldInput(); SFX.select();
}
function performanceRecord() { return performancePanel.records?.[performancePanel.tab] || null; }
function performanceScopes() {
  const r = performanceRecord();
  return r ? ['all', ...new Set([r.region, ...Object.keys(r.regions)])] : ['all'];
}
function performanceTab(tab) {
  performancePanel.tab = tab; performancePanel.scope = 'all'; performancePanel.sel = 0;
  performancePanel.detailPage = 0;
}
function performanceScope() {
  const list = performanceScopes();
  performancePanel.scope = list[(list.indexOf(performancePanel.scope) + 1) % list.length];
  performancePanel.detailPage = 0;
}
function performanceView() {
  const record = performanceRecord(); if (!record) return { record: null, rows: [] };
  const scoped = performancePanel.scope === 'all' ? record : record.regions[performancePanel.scope];
  const keys = [...new Set([...Object.keys(record.build.weapons).map(k=>'weapon:'+k), ...Object.keys(record.sources)])];
  const rows = keys.map(key=>{
    const source = record.sources[key], metrics = scoped?.sources[key] || combatMetrics();
    return { ...source, ...metrics, owner: key,
      share: scoped?.damage > 0 ? metrics.damage / scoped.damage * 100 : null,
      rate: metrics.ownedSeconds > 0 ? metrics.damage / metrics.ownedSeconds : null };
  });
  return { record, rows, seconds: scoped?.seconds || 0, damage: scoped?.damage || 0,
    kills: scoped?.kills || 0, selected: rows[performancePanel.sel] };
}
function performanceSelect(delta) {
  const n = performanceView().rows.length;
  if (n) performancePanel.sel = (performancePanel.sel + delta + n) % n;
  performancePanel.detailPage = 0;
}
function performancePage(delta) {
  if (performancePanel.view === 'build') { performancePanel.section = (performancePanel.section + delta + 4) % 4; return; }
  const n = performanceView().rows.length, pages = Math.ceil(n / PERFORMANCE_PAGE_SIZE);
  if (pages) performancePanel.sel = ((Math.floor(performancePanel.sel / PERFORMANCE_PAGE_SIZE) + delta + pages) % pages) * PERFORMANCE_PAGE_SIZE;
  performancePanel.detailPage = 0;
}
function performanceDetail() {
  if (performanceView().selected) performancePanel.view = performancePanel.view === 'detail' ? 'sources' : 'detail';
}
function performanceBuild() {
  if (performanceRecord()) performancePanel.view = performancePanel.view === 'build' ? 'sources' : 'build';
}
function performancePress(k) {
  const key = k.toLowerCase();
  if (['escape','k','p'].includes(key)) return closePerformance();
  if (key === '1' || key === '2') return performanceTab(key === '1' ? 'current' : 'last');
  if (key === 'tab') return performanceTab(performancePanel.tab === 'current' ? 'last' : 'current');
  if (key === 'r') return performanceScope();
  if (key === 'b') return performanceBuild();
  if (['arrowleft','pageup'].includes(key)) return performancePage(-1);
  if (['arrowright','pagedown'].includes(key)) return performancePage(1);
  if (['arrowup','arrowdown'].includes(key) && performancePanel.view !== 'build') return performanceSelect(key === 'arrowup' ? -1 : 1);
  if (['enter',' '].includes(key)) {
    if (performancePanel.view === 'build') performancePanel.view = 'sources';
    else performanceDetail();
  }
  if (key === 'u' && performancePanel.view === 'detail') {
    performancePanel.detail = performancePanel.detail === 'damage' ? 'utility' : 'damage';
    performancePanel.detailPage = 0;
  }
  if (key === 'n' && performancePanel.view === 'detail') performancePanel.detailPage++;
}
function performanceNumber(n) {
  if (n == null || !Number.isFinite(n)) return '-';
  if (n >= 1e6) return (n/1e6).toFixed(1)+'m';
  if (n >= 1e4) return (n/1e3).toFixed(1)+'k';
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}
function performanceTime(n) { return n == null ? '-' : n < 1 ? n.toFixed(2)+'s' : fmtTime(n); }
function performanceOwnedTime(row) { return ['weapon','hero'].includes(row.kind) ? performanceTime(row.ownedSeconds) : '-'; }
function performanceSourceTag(row) {
  if (row.kind === 'weapon') return row.rank >= 6 ? EVOS[row.key].name+' / evolved' : 'Weapon / Lv '+row.rank;
  return row.kind === 'hero' ? 'Hero effect' : row.kind === 'pickup' ? 'Pickup effect' : 'Unknown source';
}
function performanceDetailRows(row) {
  if (performancePanel.detail === 'utility') return [
    ['Interrupts',row.interrupts],['Knockback hits',row.knockbacks],['Enemies slowed',row.enemiesSlowed],
    ['Slow enemy-seconds',row.slowSeconds],['Guards',row.guards],['Quicksteps',row.quicksteps],['Pull applications',row.pulls]
  ];
  const names = { primary:'Primary', explosion:'Explosion', childExplosion:'Child explosions',
    resonanceBurn:'Resonance burn', resonanceArc:'Resonance arc', hex:'Hex', technique:'Technique', wildfire:'Wildfire' };
  return Object.entries(row.channels).map(([key,value])=>[names[key] || key,value]);
}
function performanceBuildRows() {
  const build = performanceRecord().build;
  if (performancePanel.section === 0) return Object.entries(build.weapons).map(([k,v])=>[WEAPONS[k].name,v>=6?'Evolved':'Lv '+v]);
  if (performancePanel.section === 1) return Object.entries(build.passives).map(([k,v])=>[PASSIVES[k]?.name || k,'Lv '+v]);
  if (performancePanel.section === 2) return Object.entries(build.shrine).filter(([,v])=>v>0).map(([k,v])=>[STATS[k]?.name || k,'Lv '+v]);
  return build.preparation.map(k=>[Object.values(SHOPS).flat().find(b=>b.key===k)?.name || k,'Used']);
}
