const assert = require('node:assert/strict');
const load = require('../harness.cjs');
const source = (key, channel = 'primary') => ({owner: 'weapon:' + key, channel});
const close = (a, b, label) => assert(Math.abs(a - b) < 1e-8, `${label}: ${a} != ${b}`);
const current = m => m.combatStats().current;
const row = (m, key) => current(m).sources['weapon:' + key];
async function field(enabled = true, seed = 'performance') {
  const m = await load({seed}); m.setCombatStatsEnabled(enabled); m.warp(88, 60);
  Object.assign(m.G, {spawnT: 1e6, enemies: [], projectiles: [], pickups: [], weapons: {}, res: {}});
  m.G.mods.hex = 0; m.G.player.inv = 1000;
  return m;
}
function enemy(m, hp = 1000, dx = 70, type = 'shroomp') {
  const p = m.G.player, e = m.spawnEnemy(type, p.x + dx, p.y);
  Object.assign(e, {x:p.x+dx, y:p.y, hp, maxHp:hp, speed:0, kx:0, ky:0});
  return e;
}
function reconcile(r) {
  close(r.damage, Object.values(r.sources).reduce((s, x) => s + x.damage, 0), 'owners reconcile');
  close(r.damage, Object.values(r.regions).reduce((s, x) => s + x.damage, 0), 'regions reconcile');
  assert.equal(r.kills, Object.values(r.sources).reduce((s, x) => s + x.kills, 0));
  for (const group of [r, ...Object.values(r.regions)]) for (const x of Object.values(group.sources)) {
    close(x.damage, Object.values(x.channels).reduce((s, v) => s + v, 0), 'channels reconcile');
  }
}
(async () => {
  // Real resolved damage, overkill, immunity, crits and a lethal owner surviving recursive Hex.
  {
    const m = await field(), e = enemy(m, 3);
    m.damageEnemy(e, 100, 0, 0, 'steel', false, source('slash'));
    assert.equal(row(m,'slash').damage, 3); assert.equal(row(m,'slash').kills, 1);
    m.damageEnemy(e, 100, 0, 0, 'steel', false, source('fireball'));
    const blocked = enemy(m); blocked.entering = true;
    m.damageEnemy(blocked, 10, 0, 0, 'steel', false, source('fireball'));
    blocked.entering = false; m.G.bossIntro = {};
    m.damageEnemy(blocked, 10, 0, 0, 'steel', false, source('fireball'));
    m.G.bossIntro = null; assert(!row(m,'fireball'));
    m.G.res.steel = true; m.sandbox.Math.random = () => 0;
    m.damageEnemy(blocked, 5, 0, 0, 'steel', false, source('slash'));
    assert.equal(row(m,'slash').damage, 13, 'resolved crit');
    m.G.res = {}; m.G.mods.hex = 1;
    const a = enemy(m, 1, 100), b = enemy(m, 40, 110);
    const before = b.hp;
    m.damageEnemy(a, 8, 0, 0, 'fire', false, source('fireball'));
    assert.equal(row(m,'fireball').damage, 1);
    assert.equal(row(m,'fireball').kills, 1);
    const hex = current(m).sources['hero:violet'];
    assert.equal(hex.damage, before-b.hp); assert.equal(hex.channels.hex, hex.damage);
    assert.equal(hex.triggerDamage['weapon:fireball'], hex.damage);
    reconcile(current(m));
  }
  // Resonance chains and burn replacement retain the source that actually created the effect.
  {
    const m = await field(), a = enemy(m, 100, 70), b = enemy(m, 100, 80);
    m.G.res.shock = true; m.sandbox.Math.random = () => 0;
    m.damageEnemy(a, 10, 0, 0, 'shock', false, source('lightning'));
    assert.equal(row(m,'lightning').channels.resonanceArc, 6);
    m.G.enemies = [a]; m.G.res = {fire:true};
    m.damageEnemy(a, 20, 0, 0, 'fire', false, source('fireball'));
    m.damageEnemy(a, 5, 0, 0, 'fire', false, source('bomb'));
    assert.equal(a.burnDmg, 2, 'lower replacement still wins after fire weakness');
    a.burnT = 0; const beforeBurn=a.hp; m.tick(1);
    assert.equal(row(m,'bomb').channels.resonanceBurn, beforeBurn-a.hp);
    assert(!row(m,'fireball').channels.resonanceBurn);
    reconcile(current(m));
  }
  // Every production weapon, including all twelve evolutions, uses explicit ownership.
  for (const rank of [1,6]) for (const key of Object.keys((await load()).WEAPONS)) {
    const m = await field(); m.G.weapons = {[key]:rank};
    for (let radius = 10; radius <= 130; radius += 15) {
      for (let i=0;i<8;i++) {
        const e = enemy(m, 1e6, 0), a = i*Math.PI/4;
        e.x += Math.cos(a)*radius; e.y += Math.sin(a)*radius;
      }
    }
    for (let i=0;i<180;i++) {m.G.time+=1/60; m.updateWeapons(1/60); m.updateProjectiles(1/60);}
    assert(row(m,key)?.damage>0, `${key} rank ${rank} deals credited damage`);
    assert(!current(m).sources.unattributed, `${key} has no unknown effects`);
    assert(Object.keys(current(m).sources).every(k=>['weapon:slash','hero:pip','weapon:'+key].includes(k)));
    if(key==='bomb'&&rank===6)assert(row(m,key).channels.childExplosion>0);
    if(key==='fireball'&&rank===6)assert(row(m,key).channels.explosion>0);
    reconcile(current(m));
  }
  // An arc kills a neighbour whose Hex re-enters the original, not-yet-finalized lethal target.
  {
    const m=await field(); const a=enemy(m,1,70), b=enemy(m,1,80);
    m.G.mods.hex=1;m.G.res.shock=true;m.sandbox.Math.random=()=>0;
    m.damageEnemy(a,10,0,0,'shock',false,source('lightning'));
    assert(a.dead&&b.dead);assert.equal(row(m,'lightning').kills,2);
    assert.equal(row(m,'lightning').damage,2);
    assert.equal(current(m).sources['hero:violet']?.damage||0,0,'no overkill credit for recursive Hex');
    assert.equal(current(m).kills,2);reconcile(current(m));
  }
  // Successful utility, immunity and unique enemy/elapsed slow coverage (not requested duration).
  {
    const m = await field(), e = enemy(m, 1000, 70, 'spiny');
    e.aim = {x:0,y:0};
    assert(m.interruptEnemy(e, source('slash')));
    // The charger now has a stun timer; an ordinary idle target has nothing to interrupt.
    e.charge=0; assert(!m.interruptEnemy(e, source('slash')));
    assert.equal(row(m,'slash').interrupts,1);
    e.boss=true; m.damageEnemy(e,1,30,0,'steel',false,source('hammer'));
    assert.equal(row(m,'hammer').knockbacks,0);
    assert(!m.interruptEnemy(e, source('slash')));
    e.boss=false; m.damageEnemy(e,1,30,0,'steel',false,source('hammer'));
    assert.equal(row(m,'hammer').knockbacks,1);
    m.G.enemies=[]; const slow = enemy(m);
    const bloom = duration => m.shoot('ice_shard',slow.x,slow.y,0,0,1,{life:0, flight:1,
      startX:slow.x,startY:slow.y,endX:slow.x,endY:slow.y,aoe:10,slow:duration});
    bloom(2); m.updateProjectiles(1/60); m.tick(30);
    close(row(m,'ice_shard').slowSeconds,.5,'elapsed slow');
    bloom(2); m.updateProjectiles(1/60); m.tick(30);
    close(row(m,'ice_shard').slowSeconds,1,'refresh does not grant requested duration');
    assert.equal(row(m,'ice_shard').enemiesSlowed,1); assert.equal(current(m).enemiesSlowed,1);
    m.G.res.frost=true;
    m.damageEnemy(slow,1,0,0,'frost',false,source('fireball')); // Shorter resonance cannot steal ownership.
    m.G.freeze=1; m.tick(10); close(row(m,'ice_shard').slowSeconds,1,'freeze suspends slow');
    m.G.freeze=0; m.tick(1); assert.equal(row(m,'fireball').slowSeconds,0);
    m.damageEnemy(slow,1e6,0,0,'steel',false,source('slash'));
    const ended=row(m,'ice_shard').slowSeconds; m.tick(20);
    close(row(m,'ice_shard').slowSeconds,ended,'dead target stops accumulating');
    m.G.player.inv=0;m.G.player.guard=0;m.hurtPlayer(1);m.hurtPlayer(1);
    assert.equal(current(m).sources['hero:pip'].guards,1,'only an actual guard');
    reconcile(current(m));
  }
  // Pickups are separate, even when their explosions trigger Violet's Hex.
  {
    const m=await field(), e=enemy(m,1,20), other=enemy(m,100,30);
    m.G.mods.hex=1;m.G.pickups=[{kind:'bomb_crate',x:m.G.player.x,y:m.G.player.y,t:0}];
    m.tick(1);
    assert(e.dead);assert(current(m).sources['pickup:bomb_crate'].damage>0);
    assert(current(m).sources['hero:violet'].damage>0);assert(!row(m,'bomb'));
    assert(current(m).sources['hero:violet'].triggerDamage['pickup:bomb_crate']>0);
    reconcile(current(m));
  }
  // Real reward acquisition, no-target time, paused states and regional denominators.
  {
    const m=await field();m.G.weapons={slash:1};m.tick(60);
    close(current(m).seconds,1,'active time'); close(row(m,'slash').ownedSeconds,1,'owned time');
    for(const state of ['pause','map','journal','levelup','choice','clear','over']) {
      m.G.state=state;if(state==='levelup')continue; // tick auto-selects rewards; raw UI tested separately.
      if(state==='choice')m.G.choice={sel:0};
      if(state==='clear')m.G.clearT=0;
      m.tick(10); close(current(m).seconds,1,state+' pauses');
    }
    m.G.state='play';m.menu('shrine');m.tick(10);m.HUB.menu=null;
    close(current(m).seconds,1,'dialogue pauses');
    m.G.openingThought=true;m.tick(10);m.G.openingThought=false;
    close(current(m).seconds,1,'thought pauses');
    m.spawnBoss('king_shroomp',m.G.player.x+100,m.G.player.y);m.tick(60);
    close(current(m).seconds,1,'boss introduction pauses');
    m.G.bossIntro=null;m.G.enemies=[];m.G.reg.meadow.state='sleep';
    m.G.state='levelup';m.G.choices=[{type:'weapon',key:'fireball'}];m.G.sel=0;m.press('1');
    close(row(m,'fireball').acquiredAt,1,'acquisition time');
    m.G.cds={slash:1e6,fireball:1e6};m.tick(60);
    close(row(m,'fireball').ownedSeconds,1,'late acquisition denominator');
    assert(m.travelGate({open:true,to:'woods'}));m.G.waypointTutorial=false;m.G.spawnT=1e6;
    m.tick(60);m.damageEnemy(enemy(m),3,0,0,'steel',false,source('slash'));
    assert(m.travelGate({open:true,to:'meadow'}));m.G.spawnT=1e6;m.tick(60);
    close(current(m).regions.woods.sources['weapon:slash'].ownedSeconds,1,'Woods time');
    close(current(m).regions.meadow.sources['weapon:slash'].ownedSeconds,3,'Meadow revisits');
    assert.equal(current(m).regions.woods.damage,3);
    const copy=m.combatStats();copy.current.damage=-1;assert(current(m).damage>=0,'snapshot detached');
    reconcile(current(m));
  }
  // Preparation context, waypoint departure, evolution/passive changes and ritual boundaries.
  {
    const m=await load();m.META.boosts.tonic=1;m.META.stats.might=1;m.META.waypoints.woods=true;
    assert(m.fastTravel('woods'));assert.equal(current(m).seconds,0);
    assert.deepEqual(current(m).build.preparation,['tonic']);assert.equal(current(m).build.shrine.might,1);
    assert.equal(current(m).region,'woods');
    m.G.waypointTutorial=false;m.G.state='levelup';m.G.choices=[{type:'passive',key:'might'}];m.G.sel=0;m.press('1');
    assert.equal(current(m).build.passives.might,1);
    m.G.weapons.slash=5;m.META.story.alderGrimoire=true;m.META.book.formulas.push('slash');
    m.G.state='levelup';m.G.choices=[{type:'evo',key:'slash'}];m.G.sel=0;m.press('1');
    assert.equal(row(m,'slash').rank,6);
    const v=await load();Object.assign(v.META.story,{morrel:true,violet:true,gatewayLead:true});v.META.hero='violet';v.start('ward');
    v.G.waypointTutorial=false;const k=v.G.map.keepers.find(k=>k.role==='grandWizard');
    v.G.player.x=k.x;v.G.player.y=k.y;v.startGatewayRitual();
    assert(v.gatewayActive());v.stopGatewayRitual(false);v.startGatewayRitual();v.stopGatewayRitual(true);
    assert.deepEqual(current(v).checkpoints.filter(x=>x.reason.startsWith('ritual')).map(x=>x.reason),
      ['ritual-start','ritual-failed','ritual-start','ritual-complete']);
  }
  // All lifetime boundaries, including actual keyboard movement into town.
  {
    const m=await field();m.tick(60);m.press('h');m.press('Enter');m.tick(181);
    assert.equal(current(m),null);const last=m.combatStats().last;assert.equal(last.outcome,'home');
    m.G.clearT=2;m.press('Enter');assert.equal(current(m),null);assert.deepEqual(m.combatStats().last,last);
    m.warp(88,44);m.G.spawnT=1e6;m.G.enemies=[];m.G.weapons={};
    m.events.keydown({key:'w',preventDefault(){}});m.tick(180);m.events.keyup({key:'w'});
    assert.equal(m.G.state,'clear');assert.equal(current(m),null,'reset at physical entry, before returnToWard');
    const home=m.combatStats().last;m.press('h');assert.deepEqual(m.combatStats().last,home);
    m.ward();m.warp(88,60);m.G.mods.guardCd=0;m.G.mods.revives=1;m.G.player.inv=0;
    m.hurtPlayer(100);assert(current(m),'revival preserves record');
    m.G.player.inv=0;m.hurtPlayer(100);assert.equal(current(m),null);
    assert.equal(m.combatStats().last.outcome,'death');
    m.ward();m.warp(88,60);m.tick(1);m.title();assert.equal(m.combatStats().last.outcome,'abandoned');
    m.useFile(2);assert.deepEqual(m.combatStats(),{current:null,last:null});
    assert.equal((await load({storage:m.storage})).combatStats().last,null,'reload does not persist history');
  }
  // Same seeded combat with collection enabled/disabled: all state, effects and RNG agree.
  const strip = (key,value) => ['combatStats','combatLethalSource','combatBurnSource','combatSlowSource','source'].includes(key)?undefined:value;
  for(const hero of ['pip','fern','violet']) {
    const play=async enabled=>{
      const m=await load({seed:'neutral-'+hero});m.setCombatStatsEnabled(enabled);
      Object.assign(m.META.story,{violet:true,fern:true,gatewayLead:true});m.META.hero=hero;m.start('ward');
      m.G.waypointTutorial=false;m.warp(88,60);m.G.weapons={slash:4,fireball:6,bomb:6,ice_shard:6,star:3};
      m.G.res={fire:true,steel:true};m.G.spawnT=1e6;m.G.player.hp=m.G.player.maxHp=1000;
      for(let i=0;i<60;i++){const e=enemy(m,20+(i%4)*20,30+(i%10)*12);e.y+=(Math.floor(i/10)-3)*12;}
      m.tick(300);
      if(enabled){assert(current(m).damage>0);reconcile(current(m));}
      return JSON.stringify({game:m.G,meta:m.META,random:m.sandbox.Math.random()},strip);
    };
    assert.equal(await play(true),await play(false),hero+' seeded combat is unchanged');
  }
  console.log('PASS: 12 weapons at base/evolution, capped/resolved damage, source/region/channel sums, Hex/burn/arc/children/pickups, utility, clocks, lifecycle and seeded combat parity.');
})().catch(e=>{console.error(e);process.exitCode=1;});
