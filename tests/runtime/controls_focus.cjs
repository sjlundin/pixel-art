const assert=require('node:assert/strict'),load=require('../harness.cjs');
(async()=>{
  const m=await load();m.warp(88,60);m.G.spawnT=1000;
  m.events.keydown({key:'d',preventDefault(){}});m.tick(1);const x=m.G.player.x;
  m.events.blur();assert.equal(m.G.state,'pause');m.tick(60);assert.equal(m.G.player.x,x);
  m.press('p');m.tick(1);assert.equal(m.G.player.x,x,'blur clears held movement');
  m.events.keydown({key:'d',preventDefault(){}});m.press('j');m.press('j');m.tick(1);
  assert.equal(m.G.player.x,x,'menu activation clears movement');
  m.press('m');m.events.blur();assert.equal(m.G.state,'map','reading screen preserved');
  m.press('Escape');m.tick(1);assert.equal(m.G.player.x,x);
  console.log('PASS: focus pauses play, retains reading state and clears movement across transitions.');
})().catch(e=>{console.error(e);process.exitCode=1;});
