// The 2026-09-14 HUD and treasure pass: Tam stands clear of the gate sprite, the meadow chest is a
// per-run roll over two spots (at most one, sometimes none), the quest line only announces changes,
// and gold is gone: acorns are the one currency.
const assert=require('node:assert/strict'),load=require('../harness.cjs');
(async()=>{
  const ms=await load(),g=ms.G,M=g.map;
  // Tam is drawn in front of, not behind, the 144x112 town gate sprite anchored at its base tile.
  const tam=M.keepers.find(k=>k.role==='gateLead'),gate=M.props.find(p=>p.name==='town_gate');
  assert(tam&&gate);
  const underArch=Math.abs(tam.x-gate.x)<72+8&&tam.y>gate.y+8-112&&tam.y<gate.y+8;
  assert(!underArch,'Tam must not stand inside the gate sprite footprint');
  assert(tam.y<=M.objects.ward.y1*16+8,'Tam stays inside the safe Ward so his menu opens');
  // The chest roll: every build holds at most one chest, on an authored spot; over many builds all outcomes occur.
  const spots=M.objects.treasure.spots.map(s=>s.join());assert.equal(spots.length,2);
  const seen=new Set();
  for(let i=0;i<80;i++){
    const chests=ms.buildWorld('meadow').props.filter(p=>p.name==='chest');
    assert(chests.length<=1,'Never two chests in one run');
    for(const c of chests)assert(spots.includes([c.tx,c.ty].join()),'Chests only on authored spots');
    seen.add(chests.length?[chests[0].tx,chests[0].ty].join():'none');
  }
  assert.deepEqual([...seen].sort(),['none',...spots].sort(),'Both spots and the empty roll all happen');
  // No chest tile is blocked by a solid prop, so walking into it opens the lid.
  for(const [x,y] of M.objects.treasure.spots)assert.equal(M.solid[y*M.tw+x],0,`Chest spot ${x},${y} must be walkable`);
  // The quest line announces a change for a few seconds, then leaves the screen. It waits while a banner holds
  // the one message row, so allow the arrival banner its turn first.
  ms.tick(1);assert(g.questShow>0,'The first objective is announced');
  ms.tick(60*12);assert.equal(g.questShow,0,'The announcement fades out');
  ms.warp(93,41);ms.tick(1);ms.press('Enter');assert.equal(ms.HUB.menu.t.role,'gateLead');ms.press('Enter');
  assert.match(ms.worldObjective(),/FIND MORREL/);ms.tick(1);assert(g.questShow>5,'A new objective is announced again');
  // Gold is gone: nothing tracks coins, and the stake is acorns, time, kills and bonuses.
  assert(!('coins' in g));
  g.acorns=5;assert.equal(ms.runStake().total,Math.max(1,Math.round(5*g.mods.greed)));
  console.log('PASS: Tam visible beside the gate, one-or-none chest roll on authored walkable spots, quest line announces changes only, no coin currency.');
})().catch(e=>{console.error(e);process.exitCode=1;});
