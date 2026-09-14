// Exercise actual world construction and collision in a DOM-free Node harness.
const fs=require('fs'),path=require('path'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'export/manifest.json')));
const noop=()=>{};
const ctx=new Proxy({measureText:s=>({width:s.length*5})},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
const node=()=>{const listeners={};return {listeners,width:480,height:270,style:{},classList:{add:noop,remove:noop},getContext:()=>ctx,addEventListener:(name,fn)=>listeners[name]=fn,focus:noop,getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};};
const els={},events={};
const sandbox={menuDraws:[],console,Math,Uint8Array,Uint16Array,Int16Array,Set,Map,Promise,Date,URLSearchParams,performance:{now:()=>0},
 document:{getElementById:id=>els[id]||(els[id]=node()),createElement:node,body:node(),addEventListener:noop,fonts:{load:()=>Promise.resolve()}},
 localStorage:{getItem:()=>null,setItem:noop},location:{search:'?dbg=1'},addEventListener:(name,fn)=>events[name]=fn,requestAnimationFrame:noop,
 setTimeout:()=>0,clearTimeout:noop,innerWidth:960,innerHeight:540,devicePixelRatio:1,
 Image:class{constructor(){this.width=16;this.height=16;}set src(v){if(this.onload)this.onload();}},
 __ASSETS:{manifest,images:Object.fromEntries(manifest.map(m=>[m.name,'test']))},
 __REGIONS:{meadow:JSON.parse(fs.readFileSync(path.join(root,'demo/regions/meadow.json')))}
};sandbox.window=sandbox;
const gameSource=fs.readFileSync(path.join(root,'demo/game.js'),'utf8').replace('/* MENU_UI */',fs.readFileSync(path.join(root,'demo/pixel-menu.js'),'utf8'));
vm.createContext(sandbox);vm.runInContext(gameSource
 .replace('tick, render: dbgRender,','toggleSwordAim, onPress, setAimCamera: (x,y) => { aimCamera = {x,y}; }, SWORD, swingSword, swordAngle, swordHits, updateWeapons, updateProjectiles, interruptEnemy, spawnEnemy, shoot, openGate, keeperCount, keeperPage, keeperRows, menuClick, PASSIVES, tick, render: dbgRender,')
 .replace('  menuCtx.font=', '  menuDraws.push({str:String(str),x,y,size,align}); menuCtx.font='),sandbox);



const assert = require('assert/strict');

setImmediate(() => {
  const ms = sandbox.__MS;
  ms.start('ward');
  const g = ms.G;
  g.player.x = 100; g.player.y = 100;
  for (const angle of [0, Math.PI/2, Math.PI, -Math.PI/2, Math.PI/4, -3*Math.PI/4]) {
    for (const dir of [-1,1]) {
      g.projectiles = [];
      const pr = ms.swingSword(angle, 4, 1.15, 0, dir);
      const enemy = (a, r=16) => ({ x: pr.x + Math.cos(a)*r, y: pr.y + Math.sin(a)*r, r: 1 });
      const front = enemy(angle), behind = enemy(angle + Math.PI), far = enemy(angle,40);
      pr.t = 0.04; assert(!ms.swordHits(pr, front, 0.04),'windup');
      let frontHit=false;
      for (pr.t=0.055; pr.t<0.26; pr.t+=1/30) {
        frontHit ||= ms.swordHits(pr,front,1/30);
        assert(!ms.swordHits(pr,behind,1/30),'behind');
        assert(!ms.swordHits(pr,far,1/30),'reach');
      }
      assert(frontHit,'sweep must cross forward target');
      pr.t=0.3; assert(!ms.swordHits(pr,front,1/60),'recovery');
      pr.t=0.225; assert(ms.swordHits(pr,front,0.2),'large timestep sweep');
    }
  }
  for (const level of [1,3,4,5,6]) {
    g.projectiles=[]; g.enemies=[]; g.weapons={slash:level}; g.cds={};
    g.player.face={x:1,y:0}; ms.updateWeapons(0.016);
    assert.equal(g.projectiles.length,level>=4?2:1,'upgrade swing count');
    assert(g.projectiles.every(pr=>pr.rank===level),'visual rank');
    assert(g.projectiles.every(pr=>pr.rot===0),'returning cut faces forward');
    assert.equal(ms.EVOS.slash.name,'Star Sword','mastery keeps sword identity');
    const pr=g.projectiles[0];
    const e={id:123,type:'shroomp',x:pr.x+15,y:pr.y,r:3,hp:1000,kx:0,ky:0};
    g.enemies=[e];
    const damage=pr.dmg;
    // Isolate one swing to check single-hit behavior through its entire lifetime.
    g.projectiles=[pr];
    for(let i=0;i<30;i++){g.time+=1/60;ms.updateProjectiles(1/60);}
    assert.equal(e.hp,1000-damage,'one hit per swing');
    assert.equal(g.projectiles.length,0,'cleanup');
  }
  g.projectiles=[];g.enemies=[];
  const delayed=ms.swingSword(0,4,1,0.12);
  g.player.x+=10;ms.updateProjectiles(0.05);
  assert.equal(delayed.x,g.player.x+5,'follow player during delay');
  assert.equal(delayed.t,0,'delayed swing remains inactive');
  g.player.x+=10;ms.updateProjectiles(0.1);ms.updateProjectiles(0.016);
  assert.equal(delayed.x,g.player.x+5,'follow player during swing');
  // Reach: the blade bites 20 px out (times the sweep scale) and whiffs just past that.
  {
    g.projectiles = []; g.enemies = [];
    const pr = ms.swingSword(0, 4, 1.15, 0, 1), reach = ms.SWORD.reach * 1.15;
    assert.equal(ms.SWORD.reach, 20, 'reach buff');
    pr.t = 0.225;
    assert(ms.swordHits(pr, { x: pr.x + reach + 0.5, y: pr.y, r: 1 }, 0.2), 'edge of reach hits');
    assert(!ms.swordHits(pr, { x: pr.x + reach + 1.5, y: pr.y, r: 1 }, 0.2), 'just past reach whiffs');
  }
  // Aim: the cut goes at the nearest beast, mirrored so it still falls top to bottom on the left;
  // with nobody within auto-target range it goes where the hero faces.
  const swingAt = spots => {
    g.projectiles = []; g.enemies = []; g.weapons = { slash: 4 }; g.cds = {}; g.player.face = { x: 1, y: 0 };
    for (const [dx, dy] of spots) { const e = ms.spawnEnemy('shroomp', g.player.x + dx, g.player.y + dy); e.x = g.player.x + dx; e.y = g.player.y + dy; }   // exactly there, even inside a tree: the spawner would move a walker off solid ground
    ms.updateWeapons(0.016); return g.projectiles;
  };
  const near = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 1e-9;
  let sw = swingAt([]); assert.equal(sw[0].rot, 0, 'no beasts: cut where the hero faces'); assert.equal(sw[0].swingDir, 1);
  sw = swingAt([[-40, 0]]); assert(near(sw[0].rot, Math.PI), 'nearest beast behind: cut behind'); assert.equal(sw[0].swingDir, -1, 'left cut mirrored');
  assert(near(sw[1].rot, Math.PI) && sw[1].swingDir === 1, 'returning cut shares the aim');
  sw = swingAt([[80, 0], [0, -30]]); assert(near(sw[0].rot, -Math.PI / 2), 'nearest of two wins'); assert.equal(sw[0].swingDir, 1, 'straight up counts as a right-hand cut');
  sw = swingAt([[-400, 0]]); assert.equal(sw[0].rot, 0, 'a beast 400 px away does not pull the aim');
  sw = swingAt([[30, 0]]);
  const movingTarget = g.enemies[0];
  movingTarget.x = g.player.x - 30;
  ms.updateProjectiles(0.06);
  assert(near(sw[0].rot, Math.PI), 'windup follows a target crossing behind');
  movingTarget.x = g.player.x + 30;
  ms.updateProjectiles(0.02);
  assert(near(sw[0].rot, Math.PI), 'active strike keeps its collision and visual direction locked');
  assert(near(sw[1].rot, 0), 'queued return cut updates its stale aim');
  movingTarget.dead = true;
  ms.updateProjectiles(0.02);
  assert(near(sw[1].rot, 0), 'dead targets fall back to facing');
  ms.toggleSwordAim(); ms.setAimCamera(70, 50);
  // Canvas is displayed at 2x: pointer coordinates must be scaled, then camera offset added.
  els.game.listeners.pointermove({pointerType:'mouse', clientX:(g.player.x - 70)*2, clientY:(g.player.y - 50 - 30)*2});
  sw = swingAt([[-20, 0]]);
  assert(near(sw[0].rot, -Math.PI/2), 'manual mouse aim overrides a nearer enemy with camera offset');
  els.game.listeners.pointerleave();
  sw = swingAt([[-20, 0]]);
  assert(near(sw[0].rot, 0), 'manual aim without a pointer uses movement facing');
  ms.onPress("v");
  sw = swingAt([[-20, 0]]);
  assert(near(sw[0].rot, Math.PI), 'V restores automatic targeting');
  // Stagger: a sword hit cuts a spiny's wind-up or roll short and leaves it stunned; a creeping
  // spiny, a thrown fireball and the Bone Knight are all left alone; storm clouds lose their bolt.
  const hitWith = (type, e) => {
    g.projectiles = []; g.time += 1;
    if (type === 'slash') { const pr = ms.swingSword(0, 1, 1, 0, 1); pr.t = 0.025; ms.updateProjectiles(0.2); }   // one full sweep, target dead ahead
    else { ms.shoot(type, e.x - 4, e.y, 0, 0, 1); ms.updateProjectiles(1 / 60); }
  };
  const spawnAhead = type => { g.enemies = []; return ms.spawnEnemy(type, g.player.x + 5 + 12, g.player.y + 3); };
  let e = spawnAhead('spiny'); Object.assign(e, { aim: { x: 40, y: 103 }, aimT: 0.3, vx: -200, vy: 0, charge: -0.05 });
  const hp0 = e.hp; hitWith('slash', e);
  assert(e.hp < hp0, 'sword hit landed'); assert.equal(e.aim, null, 'wind-up cancelled'); assert.equal(e.vx, 0, 'roll speed dropped'); assert.equal(e.charge, 1.1, 'stunned before the next wind-up');
  e = spawnAhead('spiny'); Object.assign(e, { aim: null, vx: -200, vy: 0, charge: 1.2 }); hitWith('slash', e);
  assert.equal(e.vx, 0, 'roll cut short'); assert.equal(e.charge, 1.1);
  e = spawnAhead('spiny'); Object.assign(e, { aim: null, vx: -200, vy: 0, charge: 0.5 }); hitWith('slash', e);
  assert.equal(e.vx, -200, 'creeping spiny is not attacking: untouched'); assert.equal(e.charge, 0.5);
  e = spawnAhead('spiny'); Object.assign(e, { aim: { x: 40, y: 103 }, aimT: 0.3, vx: -200, vy: 0, charge: -0.05 }); hitWith('fireball', e);
  assert(e.hp < e.maxHp, 'fireball hit landed'); assert(e.aim, 'thrown weapons do not stagger');
  e = spawnAhead('stormcloud'); Object.assign(e, { tele: 0.5, bolt: { x: 100, y: 100 }, cd1: 0 }); hitWith('slash', e);
  assert.equal(e.tele, 0, 'bolt telegraph cancelled'); assert.equal(e.cd1, 2.5, 'cloud recharges');
  e = spawnAhead('bone_knight'); Object.assign(e, { boss: true, wind: 0.5, aim: { x: 40, y: 103 }, tele: 0.5, bolt: { x: 100, y: 100 } }); hitWith('slash', e);
  assert(e.hp < e.maxHp, 'boss still takes the hit'); assert.equal(e.wind, 0.5, 'bosses keep winding up'); assert(e.aim && e.tele === 0.5, 'boss telegraphs untouched');
  // End to end through the real tick: a staggered spiny stands still, then winds up again.
  ms.start('ward'); const g2 = ms.G; g2.weapons = {};
  e = ms.spawnEnemy('spiny', g2.player.x + 5 + 12, g2.player.y + 3); Object.assign(e, { aim: null, vx: -200, vy: 0, charge: 1.2 });
  { const pr = ms.swingSword(0, 1, 1, 0, 1); pr.t = 0.025; ms.updateProjectiles(0.2); }
  assert.equal(e.vx, 0, 'tick test: roll cut short'); e.kx = e.ky = 0;
  const sx = e.x, sy = e.y; ms.tick(60);
  assert(!e.dead && g2.enemies.includes(e), 'spiny survived the tick'); assert(Math.abs(e.x - sx) < 1e-6 && Math.abs(e.y - sy) < 1e-6, 'stunned spiny does not move'); assert(!e.aim, 'still stunned after 1 s');
  ms.tick(12); assert(e.aim, 'winds up again once the stun ends');
  g.state='review';ms.render();
  console.log('PASS: six aim directions, both sweep directions, windup/recovery, swept hits at 30 FPS and large timesteps, 20 px reach edge, rear exclusion, level upgrades/evolution, one hit per swing, cleanup, moving/delayed hand anchor, nearest-beast aim with facing fallback, melee stagger (wind-up, roll, storm bolt; not creep, fireball or bosses), stunned spiny through the real tick, render.');
});
