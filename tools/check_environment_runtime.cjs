const assert=require('node:assert/strict');
const load=require('./weapon_harness.cjs');
(async()=>{
  const ms=await load();
  for(const key of ['meadow','woods']) {
    const m=ms.buildWorld(key);ms.G.map=m;
    const env=m.environment,collision=Array.from(m.solid),placements=m.props.map(p=>[p.x,p.y,p.sy]);
    assert(env.animals.length>=3);assert(env.sources.length>10);assert(env.water.length>0);
    for(const p of env.animals) {
      const a=p.life;
      assert(ms.animalCanMove(m,a,a.x,a.y),p.name+' has an invalid home');
      ms.G.player.x=p.x-15;ms.G.player.y=p.y;
      ms.updateEnvironment(1/60);
      assert(a.alert>0,p.name+' should notice the player');
      const start={x:a.x,y:a.y};
      for(let i=0;i<120;i++) {
        ms.updateEnvironment(1/60);
        assert(ms.animalCanMove(m,a,a.x,a.y),p.name+' left its habitat');
      }
      assert(Math.hypot(a.x-start.x,a.y-start.y)>1,p.name+' never retreats');
      ms.G.player.x=p.x+180;ms.G.player.y=p.y;
      for(let i=0;i<900;i++) {
        ms.updateEnvironment(1/60);
        assert(ms.animalCanMove(m,a,a.x,a.y),p.name+' crossed a bank or obstacle');
      }
      assert.equal(a.alert,0,p.name+' never settles');
      assert(Math.hypot(a.x-p.x,a.y-p.y)<25,p.name+' never returns to its home area');
    }
    assert.deepEqual(Array.from(m.solid),collision,'Ambient life changed collision');
    assert.deepEqual(m.props.map(p=>[p.x,p.y,p.sy]),placements,'Ambient life moved authored props');
    const before=JSON.stringify(env);ms.G.state='pause';ms.tick(60);
    assert.equal(JSON.stringify(env),before,'Ambient simulation advances while paused');
    console.log(`PASS ${key}: ${env.animals.length} responsive animals, terrain containment, settling, immutable map and pause.`);
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
