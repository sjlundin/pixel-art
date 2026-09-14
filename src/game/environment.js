const motionPreference=window.matchMedia?.('(prefers-reduced-motion: reduce)');
// Local life belongs to each visited map, never to combat, collision or the save file.
function buildEnvironment(M) {
  const creatures = new Set(['farm_hen','farm_rooster','farm_goose','farm_cat','ww_squirrel','ww_hedgehog','zen_koi']);
  const life = { time: 0, animals: [], sources: [], water: [] };
  for (const p of M.props) {
    const seed = hash(p.tx,p.ty,811);
    if (creatures.has(p.d.s)) {
      p.life = { x:p.x, y:p.y, homeX:p.x, homeY:p.y, goalX:p.x, goalY:p.y,
        seed, wait:seed*4, alert:0, moving:false, flip:false, fish:p.d.s==='zen_koi' };
      life.animals.push(p);
    }
    let kind = '';
    if (p.d.s==='life_plants' && /daisies|poppies|cornflowers|lavender|buttercups/.test(p.d.a) && seed<.65) kind='butterfly';
    if (p.d.s==='ww_glowcaps' && p.d.a==='cluster' && seed<.55) kind='spores';
    if (p.d.s==='ww_spring_lantern' || p.d.s==='ww_hanging_lantern' || p.name==='zen_lantern') kind='lantern';
    if (p.name==='ww_hollow_oak') kind='oak';
    if (p.name==='waterfall') kind='spray';
    if (kind) life.sources.push({ p, kind, seed });
  }
  // A sparse, stable selection of real water cells; bridges and banks never shimmer.
  for(let y=1;y<M.th-1;y++) for(let x=1;x<M.tw-1;x++)
    if ('w~'.includes(M.get(x,y)) && hash(x,y,812)<.055)
      life.water.push({x:x*TS+8,y:y*TS+8,seed:hash(x,y,813)});
  return life;
}
function environmentWater(M,x,y) { return 'w~'.includes(M.get(Math.floor(x/TS),Math.floor(y/TS))); }
function animalCanMove(M,a,x,y) {
  if(Math.hypot(x-a.homeX,y-a.homeY)>40) return false;
  const halfWidth=a.fish?6:3;
  for(const dx of [-halfWidth,halfWidth]) for(const dy of [-3,3]) {
    const tx=Math.floor((x+dx)/TS),ty=Math.floor((y+dy)/TS);
    if(tx<0||ty<0||tx>=M.tw||ty>=M.th) return false;
    if(a.fish ? !environmentWater(M,x+dx,y+dy) : M.solid[ty*M.tw+tx]) return false;
  }
  return true;
}
function updateEnvironment(dt) {
  const M=G.map,env=M.environment;
  if(!env || motionPreference?.matches) return;
  dt=clamp(dt,0,.05); env.time+=dt;
  for(const p of env.animals) {
    const a=p.life;
    // Distant creatures rest; cost stays independent of enemy and particle counts.
    if(Math.abs(a.x-G.player.x)>W || Math.abs(a.y-G.player.y)>H+100) {a.moving=false;continue;}
    const dx=a.x-G.player.x,dy=a.y-G.player.y,d=Math.hypot(dx,dy);
    a.alert=Math.max(0,a.alert-dt); a.wait-=dt;
    if(d<38 && a.alert===0) {
      const angle=d>1?Math.atan2(dy,dx):a.seed*Math.PI*2;
      a.goalX=a.homeX+Math.cos(angle)*32; a.goalY=a.homeY+Math.sin(angle)*32;
      a.alert=2.4; a.wait=3;
    } else if(a.wait<=0) {
      const phase=Math.floor(env.time/4)+a.seed*30;
      const angle=phase*2.39996, radius=a.fish?18:12;
      // A wander is followed by a pause at home: a legible forage / rest rhythm.
      const home=Math.floor(phase)%3===0;
      a.goalX=a.homeX+(home?0:Math.cos(angle)*radius);
      a.goalY=a.homeY+(home?0:Math.sin(angle)*radius);
      a.wait=3+a.seed*2;
    }
    const gx=a.goalX-a.x,gy=a.goalY-a.y,len=Math.hypot(gx,gy);
    const speed=a.alert>0?(a.fish?27:34):(a.fish?7:p.d.s==='ww_hedgehog'?5:9);
    const step=Math.min(len,speed*dt),ox=a.x,oy=a.y;
    if(len>.7) {
      const nx=a.x+gx/len*step,ny=a.y+gy/len*step;
      if(animalCanMove(M,a,nx,a.y)) a.x=nx;
      if(animalCanMove(M,a,a.x,ny)) a.y=ny;
    }
    a.moving=Math.hypot(a.x-ox,a.y-oy)>.01;
    if(Math.abs(a.x-ox)>.01) a.flip=a.x<ox;
    if(!a.moving && len>1) {a.goalX=a.homeX;a.goalY=a.homeY;}
  }
}
function environmentPixel(x,y,color,w=1,h=1) {
  ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h);
}
function waterRing(M,x,y,r,alpha) {
  ctx.globalAlpha=alpha;
  for(let i=0;i<20;i++) {
    const a=i*Math.PI/10,px=Math.round(x+Math.cos(a)*r),py=Math.round(y+Math.sin(a)*r*.4);
    if(environmentWater(M,px,py)) environmentPixel(px,py,'#c0cbdc',2,1);
  }
  ctx.globalAlpha=1;
}
function drawEnvironment(camx,camy,front) {
  const M=G.map,env=M.environment;
  if(!env || motionPreference?.matches) return;
  const t=env.time, visible=(x,y,pad=40)=>x>camx-pad&&x<camx+W+pad&&y>camy-pad&&y<camy+H+pad;
  ctx.save();
  if(!front) {
    for(const w of env.water) if(visible(w.x,w.y,12)) {
      const age=(t*.13+w.seed)%1;
      if(age<.55) waterRing(M,w.x,w.y,2+age*17,Math.sin(age/.55*Math.PI)*.28);
    }
    for(const p of env.animals) if(p.life.fish && visible(p.life.x,p.life.y)) {
      const a=p.life,age=(t*.6+a.seed)%1;
      if(a.moving) waterRing(M,a.x+(a.flip?7:-7),a.y,3+age*8,(1-age)*.28);
    }
  } else {
    let count=0;
    for(const source of env.sources) {
      const {p,kind,seed}=source;
      if(!visible(p.x,p.y,100)) continue;
      if(kind==='lantern' && p.d.s==='ww_spring_lantern' && p.d.a!=='lit') continue;
      const n=kind==='oak'?12:kind==='spray'?6:kind==='butterfly'?1:3;
      for(let i=0;i<n;i++) {
        if(++count>90) break;
        const phase=seed*17+i*2.39996,age=(t*(kind==='spray'?.7:.12)+seed+i/n)%1;
        let x,y;
        if(kind==='butterfly') {
          const perch=(t*.12+seed)%1>.72;
          x=p.x+(perch?0:Math.sin(t*.7+phase)*16);
          y=p.y-9+(perch?0:-6+Math.cos(t+phase)*5);
          const near=Math.hypot(G.player.x-x,G.player.y-y)<30;
          if(near) {x+=Math.sin(phase)*12;y-=12;}
          const wing=perch?1:Math.floor(t*9+phase)%3+1;
          ctx.globalAlpha=.9;
          const color=seed>.5?'#f6757a':'#fee761';
          environmentPixel(x-wing,y-1,color,wing,2);environmentPixel(x+1,y-1,color,wing,2);
          environmentPixel(x,y,'#743f39',1,3);
        } else if(kind==='lantern') {
          const height=p.d.s==='ww_hanging_lantern'?20:p.d.s==='ww_spring_lantern'?15:10;
          x=p.x+Math.sin(t*.8+phase)*17;y=p.y-height+Math.cos(t*1.1+phase)*7;
          ctx.globalAlpha=.4+.35*Math.sin(t*2+phase)**2;
          environmentPixel(x-1,y-1,'#fee761',3,3);environmentPixel(x,y,'#ffffff');
        } else if(kind==='spores') {
          x=p.x+Math.sin(phase+age*4)*13+age*10;y=p.y-5-age*30;
          ctx.globalAlpha=Math.sin(age*Math.PI)*.6;
          environmentPixel(x,y,i%2?'#c98ee6':'#c0cbdc',1,2);
        } else if(kind==='oak') {
          x=p.x-65+seed*20+i*10+age*28+Math.sin(age*10+phase)*5;
          y=p.y-140+age*148;
          ctx.globalAlpha=Math.sin(age*Math.PI)*.7;
          environmentPixel(x,y,i%3?'#b86f50':'#feae34',Math.floor(t*3+i)%2?2:1,2);
        } else {
          x=p.x+Math.sin(phase+age*3)*10;y=p.y+7-age*11;
          ctx.globalAlpha=(1-age)*.45;
          environmentPixel(x,y,'#c0cbdc',2,1);
        }
      }
      if(count>90) break;
    }
  }
  ctx.restore();
}
function breeze(t) { return .55+.3*Math.sin(t*.7)+.15*Math.sin(t*1.9); }
function drawGardenWind(camx,camy,front) {
  if(motionPreference?.matches) return;
  const t=HUB.t;
  let count=0;
  for(const tree of G.map.foliage) {
    if(tree.x<camx-180||tree.x>camx+W+40||tree.y<camy-70||tree.y>camy+H+80) continue;
    const pink=tree.name==='zen_cherry'||tree.name==='blossom';
    for(let i=front?1:0;i<8;i+=2) {
      if(++count>96) {ctx.globalAlpha=1;return;}
      const seed=hash(tree.tx,tree.ty,i+620),age=(t*.12+seed)%1;
      const phase=age*Math.PI*2+seed*20;
      const x=Math.round(tree.x-24+seed*42+age*138+Math.sin(phase*2)*11+Math.sin(t*.7)*age*12);
      const y=Math.round(tree.y-42+age*97+Math.sin(phase*3)*7);
      if(x<camx||x>camx+W||y<camy||y>camy+H)continue;
      ctx.globalAlpha=Math.min(1,age*9,(1-age)*7)*(front?.85:.45);
      ctx.fillStyle=pink?'#f6757a':tree.name==='zen_maple'?'#e47843':'#93a858';
      const turn=Math.floor(t*4+seed*12)%4;
      ctx.fillRect(x,y,turn%2?1:3,turn%2?3:1);
      ctx.fillRect(x+1,y+1,2,1);
      if(!pink){ctx.fillStyle='#cfb27c';ctx.fillRect(x+2,y+2,1,1);}
    }
  }
  ctx.globalAlpha=1;
  if(front && inWard(G.player.x,G.player.y)) {
    // Short, faint gusts travel through the garden in world coordinates.
    ctx.fillStyle='rgba(201,207,170,0.25)';
    for(let i=0;i<5;i++){
      const a=(t*.10+i*.23)%1;if(a>.72)continue;
      const x=Math.round(58*TS+a*62*TS),y=Math.round((25+i*3)*TS+Math.sin(a*6.28)*7);
      ctx.fillRect(x,y,8+Math.floor(breeze(t)*14),1);ctx.fillRect(x+6,y+2,6,1);
    }
  }
  ctx.globalAlpha=1;
}
