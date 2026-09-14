function menuItems(m) {
  const items = [];
  if(m.kind==='codex')return codexOpen()?Object.keys(EVOS).filter(formulaKnown).map(k=>({key:k,name:EVOS[k].name,weapon:k})):[];
  if(m.kind==='errand') {
    const role=m.t.role, s=META.story;
    if(role==='woodsSide') {
      const e=G.map.errands[m.t.errand],tools=m.t.errand==='tools';
      const name=m.t.node>=0?(tools?'Collect the tool':'Light the lantern'):e.done?(tools?'The toolkit is restored':'Receive a spring blessing'):!e.started?(tools?'Look for the toolkit':'Restore the three lights'):e.found.length===3?(tools?'Return the toolkit':'Wake Mirror Spring'):`${e.found.length}/3 ${tools?'tools found':'lanterns lit'}`;
      const desc=m.t.node>=0?(tools?'Carry this back to Rowan at Lanternrest.':'Kindle this light, then find the others around Mirror Spring.'):e.done?(tools?'Rowan can repair the camp again. Thank you for bringing his tools home.':'The spring restores all hearts once each expedition. Its blessing waits until you need it.'):!e.started?(tools?'Search beside the ranger lodge, south of the Root Archive and on the eastern side of the Spore Garden. Return all three for 12 carried acorns.':'Find the three lanterns around the spring. Return here for a full heal and 8 carried acorns.'):e.found.length===3?'All three are ready. Finish the errand here, then return home to preserve the discovery.':(tools?'The field atlas marks the missing tools. Return to Rowan when you have all three.':'The field atlas marks the unlit lanterns. Each waits on the walkable shore.');
      return [{key:'errand',name,desc,icon:tools?'hammer':'potion',cost:0}];
    }
    if(role==='gateLead')return [{key:'errand',name:'Find Morrel',desc:'Follow the western road to Windmill Farm. Speak to Morrel beside the beacon to learn how to bring him home.',icon:'potion',cost:0}];
    if(role==='woodsLead')return [{key:'errand',name:'Find Lanternrest',desc:'Follow the western Fallen Oak trail into the Woods. Entering unlocks its waypoint; from town, press M to travel there again. Clear Lanternrest to open a way home.',icon:'fireball',cost:0}];
    if(role==='lanternrest') {
      const state=G.map.campState;
      if(state==='restored')return [{key:'errand',name:'Return home or explore',desc:META.camps.lanternrest?'The route is secured. Bank your rewards here, or seek the Hollow Oak. Three beacons open the Root Archive; the Spore Garden holds another chest.':'Return home to secure Lanternrest as a starting point. Continuing puts this discovery and your carried rewards at risk.',icon:'waystone',cost:0}];
      return [{key:'errand',name:state==='idle'?'Clear the roots':state==='fighting'?`Briarlings defeated: ${G.map.campKills}/6`:'Restore the waystone',desc:state==='idle'?'Disturb the roots to draw out six briarlings. Defeat them, then return to this stone.':state==='fighting'?'Defeat the remaining briarlings. Your weapons attack automatically; keep moving through the clearing.':'The roots have loosened. Restore the light to open a way home. The Woods guardian remains undefeated.',icon:'waystone',cost:0}];
    }
    if(role==='rangerLodge') {
      const state=G.map.lodgeState;
      return [{key:'errand',name:state==='idle'?'Defend the lodge':state==='fighting'?`Lodge defenders: ${G.map.lodgeKills}/5`:state==='cleared'?'Recover the trail journal':'Return to Lanternrest',desc:state==='idle'?'Face the Briar Captain and four woodland creatures. Use the open clearing south of the lodge to dodge.':state==='fighting'?'Defeat all five attackers, then speak to Fern. The captain has an amber health bar.':state==='cleared'?'Bring Fern and her journal safely home to unlock her as a playable companion. Defeat loses this discovery.':'Take the road east across the bridge. Use the Lanternrest waystone and choose home to secure the rescue.',icon:'boomerang',cost:0}];
    }
    if(role==='spring') return [{key:'errand',name:'Receive a blessing',desc:'Light the farm beacon for an optional full heal, once per run.',icon:'potion',cost:0}];
    if(role==='morrelTown') return [{key:'errand',name:heroOpen('violet')?'Our growing town':'Someone needs help',desc:heroOpen('violet')?'Violet is safe! Talk to your companions in the square to play as them.':'Violet held the creatures back while I escaped. Find her at Kingshill and help her defeat the King.',icon:'potion',cost:0}];
    if(role==='violetRescue') return [{key:'errand',name:s.rescue?'Defeat the King':'Help Violet',desc:'Help me defeat the King. Then I will move to the town square and you can play as me.',icon:'fireball',cost:0}];
    return [{key:'errand',name:s.beacons?'Return to town together':'Light the meadow beacons',desc:s.beacons?'The beacons are lit! Bring Morrel home. A free tonic awaits, and he has news to share by the fountain.':(s.errand?`Beacons lit: ${curReg().beacons}/${G.map.beacons.length}. `:'')+'Light all three meadow beacons, then return to Morrel at Windmill Farm.',icon:'potion',cost:0}];
  }
  const unlockItem=u=>Object.assign({permanent:true,owned:!!META.unlocks[u.key],gated:(u.req||0)>clearedRegions(),icon:(x,y)=>{const s=sheets[u.weapon];s.drawFrame(iconFrame(u.weapon),x,y,{alpha:META.unlocks[u.key]?1:.5});}},u);
  if (m.kind === 'shrine') for (const k of STAT_ORDER) {
    const d = STATS[k], lv = d.automatic ? rerollLimit() : statLv(k), cap = d.automatic ? rerollLimit() : statCap(k), maxed = lv >= d.max, capped = lv >= cap;
    items.push({ key: k, name: d.name, desc: d.desc, automatic: !!d.automatic, lv, max: d.max, cap, maxed, capped, req: d.req || 0, cost: maxed ? 0 : d.cost * (lv + 1), icon: (x, y) => sheets[d.sheet || 'ui_stat'].draw(k, 0, x, y, { scale: 2 }) });
  } else if (m.kind === 'shop') {
    for (const it of SHOPS[m.t.shop]) items.push(Object.assign({}, it, { owned: META.boosts[it.key] || 0, icon: (x, y) => drawIcon(it.icon, x, y) }));
    for(const u of UNLOCKS.filter(u=>u.vendor===m.t.shop)) items.push(unlockItem(u));
  } else if (m.kind === 'unlocks') {
    const quest=bookQuestItem();if(quest)items.push(quest);
    if(codexOpen())items.push({key:'codex',action:'codex',name:'Open the Codex',desc:'Read the formulas preserved in your book.',iconName:'holy_book'});
    for (const u of UNLOCKS.filter(u=>!u.vendor))items.push(unlockItem(u));
  } else if (m.kind === 'setout') for (const s of spawnPoints()) {
    items.push({ key: s.key, name: s.name, desc: s.desc, open: s.open, cost: 0,
      icon: (x, y) => (s.key === 'ward' ? sheets.town_gate.drawFrame(0, x, y, { scale: 0.35 }) : s.key === 'camp' ? sheets.beacon.draw('lit', HUB.t * 1000, x, y) : sheets.waystone.draw('glow', HUB.t * 1000, x, y)) });
  }
  return items;
}
function menuConfirm() {
  const m = HUB.menu, items = menuItems(m), it = items[m.sel];
  if(!keeperVisible(m.t)){closeMenu();HUB.near=null;return;}
  if(questDialogueState(m,it)?.mode==='close')return closeMenu();
  if(m.kind==='codex'){if(!codexOpen())closeMenu();return;}
  if(it?.action==='codex'){openCodex();return;}
  if(it?.action==='book') {
    if(META.story.bookRecovered&&!META.story.bookHandedIn){
      META.story.bookHandedIn=true;META.unlocks.holy_book=true;
      META.book.formulas=[...new Set([...META.book.formulas,...BOOK_FORMULAS])];
      saveMeta();closeMenu();
      banner('UNHOLY BOOK AND CODEX DISCOVERED! C: CODEX','#2ce8f5');return;
    }
    if(!META.story.bookLead){META.story.bookLead=true;saveMeta();}
    return finishDialogue('QUEST ACCEPTED: FIND THE LOST BOOK IN THE ROOT ARCHIVE.');
  }
  if(m.kind==='errand') {
    const s=META.story;
    if(m.t.role==='woodsSide') {
      const id=m.t.errand,e=G.map.errands[id];
      if(m.t.node>=0){
        if(!e.started||e.done||e.found.includes(m.t.node))return;
        e.found.push(m.t.node);syncWoodsErrands(G.map);addFx('levelup','burst',m.t.x,m.t.y);closeMenu();
        return banner(`${e.found.length}/3 ${id==='tools'?'TOOLS FOUND':'LANTERNS LIT'}`,'#fee761');
      }
      if(!e.started){e.started=true;return finishDialogue(id==='tools'?'QUEST ACCEPTED: THREE LOST TOOLS MARKED ON YOUR MAP.':'QUEST ACCEPTED: THREE SHORE LANTERNS MARKED ON YOUR MAP.');}
      if(!e.done&&e.found.length<3)return closeMenu();
      if(!e.done){e.done=true;G.acorns+=id==='tools'?12:8;syncWoodsErrands(G.map);}
      if(id==='lanterns'&&!e.blessed&&G.player.hp<G.player.maxHp){e.blessed=true;G.player.hp=G.player.maxHp;addFx('levelup','burst',G.player.x,G.player.y);}
      return finishDialogue(id==='tools'?'TOOLKIT RESTORED! RETURN HOME TO KEEP THIS DISCOVERY.':e.blessed?'THE SPRING RESTORES YOUR HEARTS. RETURN HOME TO KEEP ITS LIGHT.':'YOUR HEARTS ARE FULL. THE SPRING WILL WAIT.');
    }
    if(m.t.role==='rangerLodge') {
      const M=G.map;
      if(M.lodgeState==='idle') {
        M.lodgeState='fighting';M.lodgeKills=0;closeMenu();
        for(const [type,x,y,captain] of [['ww_briar_captain',112,52,true],['ww_briarling',105,48],['ww_briarling',119,48],['ww_lantern_moth',106,52],['ww_lantern_moth',118,52]]) {
          const e=spawnEnemy(type,x*TS+8,y*TS+8);e.lodgeGuard=true;
          if(captain){e.lodgeCaptain=true;e.hp=e.maxHp=100;e.speed=40;e.dmg=1;}
        }
        banner('THE BRIAR CAPTAIN - DEFEND THE LODGE','#feae34');return;
      }
      if(M.lodgeState==='fighting')return say('THE CLEARING IS NOT SAFE YET. DEFEAT ALL FIVE ATTACKERS.',true);
      if(M.lodgeState==='cleared'){M.lodgeState='rescued';addFx('levelup','burst',m.t.x,m.t.y);}
      closeMenu();return banner('JOURNAL RECOVERED. BRING FERN HOME FROM LANTERNREST.','#2ce8f5');
    }
    if(m.t.role==='gateLead'){s.gateLead=true;saveMeta();return finishDialogue('LEAD ACCEPTED: FIND MORREL AT WINDMILL FARM.');}
    if(m.t.role==='woodsLead'){s.woodsLead=true;saveMeta();openStoryRoutes();openKeeper({...m.t,menu:'hall',role:'townHero',title:'CHOOSE YOUR COMPANION',line:'Follow the western Fallen Oak trail into the Woods. My fire works well against the woodland roots.'});return;}
    if(m.t.role==='lanternrest') {
      const M=G.map;
      if(M.campState==='idle') {
        M.campState='fighting';M.campKills=0;closeMenu();
        for(let i=0;i<6;i++) {const e=spawnAround('ww_briarling');e.campGuard=true;}
        banner('CLEAR THE ROOTS - DEFEAT SIX BRIARLINGS','#fee761');return;
      }
      if(M.campState==='fighting')return say('THE ROOTS STILL HOLD. DEFEAT THE REMAINING BRIARLINGS.',true);
      if(M.campState==='cleared'){M.campState='restored';addFx('levelup','burst',M.camp.x,M.camp.y);}
      closeMenu();openChoice(true);G.choice.atCamp=true;return;
    }
    if(m.t.role==='spring') {
      if(!farmBeaconLit()) return finishDialogue('LIGHT THE WINDMILL FARM BEACON TO WAKE THE SPRING.',true);
      let healed=false;
      if(!G.map.springUsed&&G.player.hp<G.player.maxHp){G.player.hp=G.player.maxHp;G.map.springUsed=true;healed=true;addFx('levelup','burst',G.player.x,G.player.y);}
      return finishDialogue(healed?'HEARTS RESTORED. THE SPRING WILL BLESS YOU AGAIN NEXT RUN.':G.map.springUsed?'YOU HAVE RECEIVED THIS RUN\'S BLESSING.':'YOUR HEARTS ARE FULL. THE BLESSING WILL WAIT.');
    }
    if(m.t.role==='morrelTown') {
      if(heroOpen('violet')) return closeMenu();
      s.bossLead=true;saveMeta();return finishDialogue('QUEST ACCEPTED: FIND VIOLET AT KINGSHILL. M: MAP');
    }
    if(m.t.role==='violetRescue') {
      s.rescue=true;saveMeta();closeMenu();
      if(curReg().state==='sleep') wakeBosses(false);
      return;
    }
    if(s.beacons&&!s.morrel){s.morrel=true;META.boosts.tonic=(META.boosts.tonic||0)+1;saveMeta();closeMenu();HUB.near=null;G.notes.push('MORREL JOINS TOWN. TALK TO HIM BY THE FOUNTAIN.');goHome();return;}
    s.errand=true;saveMeta();return finishDialogue('QUEST ACCEPTED: LIGHT THREE BEACONS, THEN RETURN TO MORREL.');
  }
  if (m.kind === 'shrine') {
    if (it.automatic) return say(`REROLLS ARE GRANTED BY UNLOCKED ZONES: ${rerollLimit()} PER RUN, UP TO ${STATS.reroll.max}.`);
    if (it.maxed) return say(`${it.name.toUpperCase()} IS ALREADY AT ITS PEAK.`, true);
    if (it.capped) return say(it.cap === 0 ? `CHART ${it.req} REGION${it.req > 1 ? 'S' : ''} BEFORE THE MEADOW GRANTS ${it.name.toUpperCase()}.` : `CHART ANOTHER REGION TO DEEPEN ${it.name.toUpperCase()}.`, true);
    if (!spend(it.cost)) return;
    META.stats[it.key] = it.lv + 1; saveMeta(); say(`THE MEADOW ANSWERS. ${it.name.toUpperCase()} IS NOW LV ${it.lv + 1}.`);
    if (it.key === 'armor') { G.player.maxHp += 2; G.player.hp += 2; }
  } else if (m.kind === 'shop' && !it.permanent) {
    if (it.owned >= 3) return say('YOU CAN ONLY CARRY THREE OF THOSE.', true);
    if (!spend(it.cost)) return;
    META.boosts[it.key] = it.owned + 1; saveMeta(); say(`${it.name.toUpperCase()} PACKED. IT IS SPENT WHEN YOU LEAVE THE WARD.`);
  } else if (m.kind === 'unlocks' || it?.permanent) {
    if (it.owned) return say('YOU HAVE ALREADY LEARNED THIS.', true);
    if (it.gated) return say(`THAT TOME OPENS AFTER ${it.req} REGIONS ARE CHARTED.`, true);
    if (!spend(it.cost)) return;
    META.unlocks[it.key] = true; saveMeta(); say(`${it.name.toUpperCase()} JOINS THE POWER POOL.`);
  } else if (m.kind === 'setout') {
    if (!it.open) return say(it.key==='lanternrest'?'RESTORE LANTERNREST AND RETURN HOME SAFELY.':it.key==='woodsTrail'?'RESCUE VIOLET AND ASK HER ABOUT THE WOODS.':it.key === 'camp' ? 'LIGHT THE FORD CAMP OUT IN THE FIELD FIRST.' : 'CLEAR KINGSHILL AND CARRY IT HOME FIRST.', true);
    HUB.menu = null; startRun(it.key);
  } else if (m.kind === 'hall') {
    const k = hallHeroes(m)[m.sel];
    if (!k) return say(`${FUTURE_HERO.blurb}. ${FUTURE_HERO.hint}.`, true);
    if (!heroOpen(k)) return say(`${HEROES[k].name.toUpperCase()} WILL COME WHEN YOU ${HEROES[k].unlock.text}.`, true);
    META.hero = k; saveMeta(); say(`${HEROES[k].name.toUpperCase()} STEPS FORWARD. GOOD CHOICE.`);
    const keep = { x: G.player.x, y: G.player.y };
    if(G.begun)endRun(true);
    newGame('ward'); G.player.x = keep.x; G.player.y = keep.y;
    HUB.menu = null;
  }
  else closeMenu();
}
function menuMove(d, axis) {
  const m = HUB.menu, n = keeperCount(m);
  if (!n) return;
  if (axis === 'x' && n > MENU_PAGE_SIZE) return keeperPageMove(d);
  m.sel = (m.sel + d + n) % n; m.msg=null; SFX.select();
}
function hubPress(k) {
  const m = HUB.menu;
  if (k === 'Escape' || k === 'Backspace' || k === 'q' || k === 'Q') return closeMenu();
  if (k === 'ArrowUp' || k === 'w' || k === 'W') menuMove(-1, 'y');
  else if (k === 'ArrowDown' || k === 's' || k === 'S') menuMove(1, 'y');
  else if (k === 'ArrowLeft' || k === 'a' || k === 'A') menuMove(-1, 'x');
  else if (k === 'ArrowRight' || k === 'd' || k === 'D') menuMove(1, 'x');
  else if (k === 'Enter' || k === ' ' || k === 'e' || k === 'E') menuConfirm();
}
function menuClick(p) {
  keeperCanvasClick(p);
}
function acornTag(x, y, n, color = '#fee761', align = 'left') {
  const str = String(n), tw = str.length * 8 + 12;
  const x0 = align === 'right' ? x - tw : x;
  sheets.acorn.draw('idle', HUB.t * 1000, x0 + 4, y + 4); text(str, x0 + 12, y, color);
}
function canAffordAt(t) {
  if (t.menu === 'shrine') return STAT_ORDER.some(k => !STATS[k].automatic && statLv(k) < statCap(k) && META.acorns >= STATS[k].cost * (statLv(k) + 1));
  if (t.menu === 'shop') return SHOPS[t.shop].some(it => (META.boosts[it.key] || 0) < 3 && META.acorns >= it.cost) || UNLOCKS.some(u=>u.vendor===t.shop&&!META.unlocks[u.key]&&(u.req||0)<=clearedRegions()&&META.acorns>=u.cost);
  if (t.menu === 'unlocks') return UNLOCKS.some(u => !u.vendor && !META.unlocks[u.key] && (u.req || 0) <= clearedRegions() && META.acorns >= u.cost);
  return false;
}
function drawMenu(m, dt) { renderKeeperMenu(m, dt); }
