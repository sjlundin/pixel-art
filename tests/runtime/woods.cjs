const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const load = (o = {}) => require('../harness.cjs')({ ...o, classic: true });   // the classic blend (?classic=1); field_slice and story_field cover the default
(async()=>{
 const ms=await load();
 ms.META.story.violet=true;ms.META.story.woodsLead=true;ms.start('woodsTrail');
 const g=ms.G;
 assert.equal(g.regionKey,'woods');assert.equal(g.risk,false);
 assert.equal(g.enemies.length,0);assert.equal(g.reg.woods.T,480);
 const m=g.map,manifest=JSON.parse(fs.readFileSync(path.join(__dirname,'../../export/manifest.json')));
 for(const p of m.props){const sheet=manifest.find(s=>s.name===p.d.s);assert(sheet&&sheet.anims.some(a=>a.name===p.d.a),'Missing prop '+p.name);}
 function reachable(){const start=m.objects.start,seen=new Set([start.y*m.tw+start.x]),q=[[start.x,start.y]];
  for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy,k=yy*m.tw+xx;if(xx>=0&&yy>=0&&xx<m.tw&&yy<m.th&&!m.solid[k]&&!seen.has(k)){seen.add(k);q.push([xx,yy]);}}}return seen;}
 let seen=reachable();for(const [name,p] of Object.entries(m.objects.approaches))assert(seen.has(p.y*m.tw+p.x),'Blocked approach '+name);
 assert(!seen.has(19*m.tw+35),'Vault reachable while locked');
 for(const y of [49,80])for(let yy=y-3;yy<=y+3;yy++)for(let x=125;x<=133;x++)assert(!m.solid[yy*m.tw+x],'Bridge lane blocked');
 g.player.inv=10000;g.spawnT=10000;g.weapons={};g.projectiles=[];
 for(const b of m.beacons){ms.warp(b.tx,b.ty+1);ms.tick(1);}
 assert.equal(g.reg.woods.beacons,3);assert(m.runegate.open);seen=reachable();assert(seen.has(19*m.tw+35),'Vault did not open');
 for(const x of [33,37])assert(m.solid[24*m.tw+x],'Vault wall removed');
 m.campState='restored'; // The separate story check exercises the camp encounter.
 ms.toStone();ms.tick(1);let boss=g.enemies.find(e=>e.type==='ww_hollow_oak_boss');assert(boss,'Boss failed to wake');
 ms.tick(235); // Let the entrance finish before measuring the summon cooldown.
 const before=g.enemies.length;ms.tick(500);assert(g.enemies.length>before,'Boss did not summon');
 ms.damageEnemy(boss,100000);assert.equal(g.reg.woods.state,'cleared');assert(g.cleared.includes('woods'));
 ms.tick(150);assert.equal(g.state,'choice');ms.render();
 ms.press('ArrowRight');ms.press('Enter');
 assert.equal(g.state,'play');assert.equal(g.risk,false);assert(!m.gates[0].open);
 assert(!ms.travelGate(m.gates[0]),'Completion permitted onward travel');
 ms.press('h');ms.press('Enter');g.enemies=[];g.spawnT=1000;ms.tick(181);assert.equal(g.state,'clear');
 assert.equal(ms.META.regions.woods.clears,1);assert(ms.META.camps.lanternrest);
 assert(ms.META.acorns>0);assert(ms.META.heroClears.pip.woods);
 const bank=ms.META.acorns;ms.choose('home');assert.equal(ms.META.acorns,bank);
 console.log('PASS Woods: fresh departure, prop references, collision approaches, bridges, vault, beacons, boss summon/clear, home-only completion and reward banking.');
})().catch(e=>{console.error(e);process.exitCode=1;});
