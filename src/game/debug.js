// debug: __MS.tick(n) advances n frames headless (auto-picks level-ups) so balance can be checked without the pane running
function tick(n, dt = 1 / 60) {
  for (let i = 0; i < n && G && screen === 'run'; i++) {
    if (G.state === 'levelup') { G.sel = Math.floor(Math.random() * 3); applyChoice(); }
    if (G.state === 'over' || G.state === 'clear' || G.state === 'choice' || G.state === 'recallAsk' || HUB.menu) break;
    update(dt);
  }
  if (G && screen === 'run') render();
  return G ? { t: Math.floor(G.time), state: G.state, hp: G.player.hp, maxHp: G.player.maxHp, lv: G.level, kills: G.kills, enemies: G.enemies.length, weapons: G.weapons, passives: G.passives, night: G.night, bosses: G.enemies.filter(e => e.boss).map(e => e.type + ' ' + e.hp + '/' + e.maxHp), acorns: G.acorns, earned: G.earned,
    begun: G.begun, ward: inWard(G.player.x, G.player.y), cleared: G.cleared, risk: G.risk, rerolls: G.rerolls,
    res: Object.keys(G.res), beacons: curReg().beacons, gates: G.map.gates.filter(g => g.open).length, near: HUB.near && HUB.near.who } : null;
}
function dbgRender() { updateSaveNotice(); if (screen === 'run' && G) render(); else if (screen === 'files') renderFiles(0.016); else renderTitle(0.016); present(); }
function dbgMenu(kind, shop) {
  if (!G) returnToWard();
  if(kind==='levelup'){HUB.menu=null;openChest(false);dbgRender();return;}
  const t = G.map.keepers.find(t => t.menu === kind && (!shop || t.shop === shop));
  if (t) openKeeper(t); else HUB.menu = { kind, t: { who: kind.toUpperCase(), title: kind.toUpperCase(), line: '', menu: kind }, sel: 0, msg: null };
  dbgRender();
}
if (DBG) window.__MS = {
  combatStats: combatStatsSnapshot,
  performanceView, get performancePanel(){return performancePanel;},
  get performanceControls(){return menuHitRegions.filter(h=>h.performance).map(({key,x,y,w,h})=>({key,x,y,w,h}));},
  setCombatStatsEnabled: enabled => { combatStatsEnabled = !!enabled; },
  // internals the test suites drive or measure (tests/harness.cjs, tests/browser.cjs); not used by the game itself
  trace: TRACE, persistence, retryStorage, serviceStorage, progressUnsaved, progressText, setAimCamera: (x, y) => { aimCamera = { x, y }; },
  journalEntries, pressureSnapshot, get journal() { return journal; },
  keeperCount, keeperPage, keeperRows, menuClick, PASSIVES, updateWeapons, updateProjectiles, shoot,
  get atlas() { return atlas; }, atlasTransform, atlasMarkers, atlasEntries, atlasEntriesFor, atlasSelected, atlasSelect, atlasMap, atlasSwitchTab, atlasSwitchMode, mapFindRoute, mapWalkSegment, mapSetDestination, mapNavigationTarget, get atlasArtReady(){return realmAtlasReady;}, toggleSwordAim, onPress, SWORD, swingSword,
  swordAngle, swordHits, interruptEnemy, sheets, footBlocked, drawServiceLabel, ctx, back, present,
  drawSnowflake, drawSword, drawWeaponTrail, drawWeaponAccent, drawOrbitWeapons, combatTextLayout,
  questDialogueState, keeperQuestMarker, keeperInteractionPrompt, fieldControls,
  GATEWAY_RITUAL, gatewayActive, startGatewayRitual, updateGatewayRitual, stopGatewayRitual,
  updateEnvironment, animalCanMove,
  codexOpen, formulaKnown, evoReady, rollChoices, parseMeta, worldObjective, runStake, spawnPoints, buildWorld, travelGate, openGate, fastTravel, canFastTravel, waypointPosition, worldAtlas, tick, render: dbgRender, menu: dbgMenu, menuItems, menuItemState, get G() { return G; }, META, REGION_DEFS, HEROES, WEAPONS, ETYPES, EVOS, PROPS,
  start: k => { if (!FILE) useFile(lastFile() || 1); startRun(k || 'ward'); }, ward: () => { if (!FILE) useFile(lastFile() || 1); returnToWard(); }, save: saveMeta,
  reset: () => { store.del(fileKey(FILE || lastFile() || 1)); location.reload(); },
  title: () => toTitle(), files: () => { openFiles(); dbgRender(); }, useFile, deleteFile, fileSummary, fileUsed, get file() { return FILE; }, FILES,
  ENEMY_DROP_BANDS, enemyDropKind,
  SLICE, FIELD, FIELD_PACKS, fieldOn, fieldQuiet, enemyMinutes, throwEmber, giveLantern, startRingArena, arenaDefeat, gainXp, giveOath, oathRiposte, BOSS_PAT, patternBoss, kingFallen, trailOpen, hazardHits, addHazard, signText, hudMessage, banner,
  ROLL, tryRoll, rollReady, cutAt, cutIndex, CRYPT, CRYPT_MECH, cryptRoomAt, cryptCamera, cryptHit, cryptSolve, cryptFall, cryptDrain, shrineDesc, expeditionWon, regionClears, cryptGloom, cryptRoomDark, PIT, DRAIN, GRAVEKEEPER, cryptBreakSecret, cryptSecretsLine, cryptSecretTotal, cryptCompassMarks, cryptGiveMap, cryptGiveCompass, cryptSetRoom, cryptTakeStairs, cryptRoomShown, drawCryptMini, drawCryptFloor, cryptSortables, solveTrial, smashPot, closeItemGet, killEnemy, atlasEntries,
  spawnSpot, relocate, compAt, clearWalk, offScreen, reachSpot, homeComp, walkClear, navDir, navField, solidAt, spawnEnemy, spawnBoss, damageEnemy, hurtPlayer, markSolidDirty,
  choose: c => { if (G && G.state === 'choice' && c === 'home') goHome(); },
  warp: (x, y) => { G.player.x = x * TS + 8; G.player.y = y * TS + 8; if (!G.begun && !inWard(G.player.x, G.player.y)) beginRun(); },
  toStone: () => { const st = G.map.stone; G.player.x = st.x; G.player.y = st.y + TS * 3; if (!G.begun) beginRun(); },
  inspect: (x,y) => { if(!G) returnToWard(); HUB.menu=null; G.state='review'; G.player.x=x*TS+8; G.player.y=y*TS+8; G.enemies=[]; },
  inspectStep: (dx,dy) => { if(!G || G.state!=='review') return; const p=G.player; for(let i=0;i<16;i++){if(!footBlocked(p.x+dx,p.y))p.x+=dx;if(!footBlocked(p.x,p.y+dy))p.y+=dy;} },
  obj: k => G.map.objects[k],
  get screen() { return screen; },
  get HUB() { return HUB; },
  press: k => onPress(k),
};
