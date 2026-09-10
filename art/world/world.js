'use strict';
(() => {
  const data = window.LUMENWILD;
  const $ = id => document.getElementById(id);
  const vp = $('viewport'), scene = $('scene'), image = $('world-image');
  let selected = 'meadow', scale = 1, fitScale = 1, x = 0, y = 0;
  let dragging = null, labels = true, routes = false, arrival = false, life = true;
  let ready = false, userMoved = false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const byId = Object.fromEntries(data.regions.map(r => [r.id,r]));

  function constrain() {
    const w = vp.clientWidth, h = vp.clientHeight, size = 1000 * scale;
    x = size < w ? (w-size)/2 : Math.max(w-size, Math.min(0,x));
    y = size < h ? (h-size)/2 : Math.max(h-size, Math.min(0,y));
  }
  function paint() {
    constrain(); scene.style.transform = `translate(${x}px,${y}px) scale(${scale})`;
    $('zoom-value').value = Math.round(scale/fitScale*100)+'%';
    // Labels remain readable at any map scale, independently of map pixels.
    document.querySelectorAll('.pin').forEach(p => p.style.transform = `translate(-50%,-50%) scale(${Math.min(1.9,Math.max(.55,1/scale))})`);
  }
  function fit() {
    fitScale = Math.min(vp.clientWidth,vp.clientHeight)/1000;
    scale = fitScale; x = (vp.clientWidth-1000*scale)/2; y = (vp.clientHeight-1000*scale)/2;
    userMoved = false; paint();
  }
  function zoom(factor, px = vp.clientWidth/2, py = vp.clientHeight/2) {
    const next = Math.min(fitScale*6,Math.max(fitScale,scale*factor));
    const wx = (px-x)/scale, wy = (py-y)/scale;
    scale = next; x = px-wx*scale; y = py-wy*scale; userMoved = true; paint();
  }
  function select(id, focus = true) {
    selected = id; const r = byId[id];
    document.querySelectorAll('[data-region]').forEach(p => {
      const yes = p.dataset.region === id;
      p.classList.toggle('selected',yes); p.setAttribute('aria-pressed',String(yes));
    });
    $('region-index').textContent = String(data.regions.indexOf(r)+1).padStart(2,'0')+' / 09';
    const locked = arrival && id !== 'meadow';
    const unlock = r.needs.length ? r.needs.map(k => byId[k].short).join(' + ') + (r.anyOf ? ' + either '+r.anyOf.map(k => byId[k].short).join(' or ') : '') : 'Available from the first run';
    $('region-detail').innerHTML = `<div class="tier">TIER ${r.tier} · ${locked?'BEYOND A SEALED PASS':r.landmark.toUpperCase()}</div><h2>${r.name}</h2><p>${r.description}</p><p class="objective">${r.objective}</p><p><strong>Opens after:</strong> ${unlock}</p>`;
    if (focus && ready) {
      scale = Math.max(fitScale*2.15,Math.min(scale,fitScale*3.2));
      x = vp.clientWidth/2-r.focus[0]*scale; y = vp.clientHeight/2-r.focus[1]*scale;
      userMoved = true; paint();
    }
  }
  for (const r of data.regions) {
    const item = document.createElement('button'); item.dataset.region = r.id;
    item.innerHTML = `<span style="color:${r.color}">${r.icon}</span>${r.short}`;
    item.setAttribute('aria-label',`${r.name}, tier ${r.tier}`);
    item.addEventListener('click',()=>select(r.id)); $('region-list').append(item);
    const pin = document.createElement('button'); pin.className='pin'; pin.dataset.region=r.id;
    pin.style.left=r.x/10+'%'; pin.style.top=r.y/10+'%';
    pin.innerHTML=`<i></i><span>${r.name.toUpperCase()}</span>`;
    pin.addEventListener('pointerdown',e=>e.stopPropagation());
    pin.addEventListener('click',()=>select(r.id)); $('pins').append(pin);
  }
  for (const g of data.gates) {
    const a=byId[g.from],b=byId[g.to],p=document.createElementNS('http://www.w3.org/2000/svg','path');
    p.setAttribute('d',`M${a.x},${a.y} Q${g.via.join(',')} ${b.x},${b.y}`);
    const title=document.createElementNS('http://www.w3.org/2000/svg','title');title.textContent=g.name;p.append(title);$('routes').append(p);
  }
  vp.addEventListener('pointerdown',e=>{
    if(e.button!==0)return; dragging={id:e.pointerId,x:e.clientX,y:e.clientY};vp.setPointerCapture(e.pointerId);vp.classList.add('dragging');
  });
  vp.addEventListener('pointermove',e=>{
    if(!dragging||dragging.id!==e.pointerId)return;
    x+=e.clientX-dragging.x;y+=e.clientY-dragging.y;dragging.x=e.clientX;dragging.y=e.clientY;userMoved=true;paint();
  });
  function stop(){dragging=null;vp.classList.remove('dragging');}
  vp.addEventListener('pointerup',stop);vp.addEventListener('pointercancel',stop);vp.addEventListener('lostpointercapture',stop);
  vp.addEventListener('wheel',e=>{e.preventDefault();const r=vp.getBoundingClientRect();zoom(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top);},{passive:false});
  vp.addEventListener('keydown',e=>{
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','=','-','Home','Escape'].includes(e.key))e.preventDefault();else return;
    if(e.key==='Home'||e.key==='Escape')fit();else if(e.key==='+'||e.key==='=')zoom(1.25);else if(e.key==='-')zoom(.8);
    else {x+=e.key==='ArrowLeft'?55:e.key==='ArrowRight'?-55:0;y+=e.key==='ArrowUp'?55:e.key==='ArrowDown'?-55:0;userMoved=true;paint();}
  });
  $('zoom-in').onclick=()=>zoom(1.35);$('zoom-out').onclick=()=>zoom(1/1.35);$('overview').onclick=fit;
  $('labels').onclick=()=>{labels=!labels;$('labels').setAttribute('aria-pressed',labels);$('pins').style.display=labels?'':'none';};
  $('route-toggle').onclick=()=>{routes=!routes;$('route-toggle').setAttribute('aria-pressed',routes);$('routes').style.display=routes?'block':'none';};
  $('first-run').onclick=()=>{
    arrival=!arrival;$('first-run').setAttribute('aria-pressed',arrival);
    document.querySelectorAll('.pin').forEach(p=>p.classList.toggle('locked',arrival&&p.dataset.region!=='meadow'));
    document.querySelectorAll('#routes path').forEach(p=>p.classList.toggle('sealed',arrival));
    $('mode-caption').textContent=arrival?'Only the meadow is open. Every horizon is visible.':'The entire world, waiting.';
    select(selected,false);
  };
  $('life').onclick=()=>{life=!life;$('life').setAttribute('aria-pressed',life);$('ambient').style.display=life?'block':'none';};
  const ac=$('ambient').getContext('2d');
  const motes=Array.from({length:78},(_,i)=>({x:(i*137.53)%1000,y:(i*91.71)%1000,phase:i*2.39}));
  let last=0;
  function animate(time){
    requestAnimationFrame(animate);if(time-last<65||document.hidden||!life||reduced)return;last=time;ac.clearRect(0,0,1000,1000);
    const t=time/1000;
    for(const p of motes){
      let px=p.x+Math.sin(t*.23+p.phase)*7,py=p.y+Math.cos(t*.19+p.phase)*5;
      let col='#e8f3ad',size=1.3,alpha=.28+.28*Math.sin(t*1.2+p.phase);
      if(p.x<330&&p.y<285){col='#e5fbff';py=(p.y+t*4)%285;alpha=.68;}
      else if(p.x>680&&p.y<270){col='#ffc775';py=270-((270-p.y+t*5)%270);alpha=.6;}
      else if(p.x>330&&p.x<650&&p.y>730){col='#ffc4da';px+=Math.sin(t*.4+p.phase)*8;py=730+(p.y-730+t*2)%270;size=2;alpha=.6;}
      else if(p.y<600&&p.x>330&&p.x<680){col='#c2f8ff';size=1.4;}
      ac.globalAlpha=Math.max(0,alpha);ac.fillStyle=col;ac.fillRect(Math.round(px),Math.round(py),size,size);
    }ac.globalAlpha=1;
  }
  function loaded(){if(ready)return;ready=true;$('loading').style.display='none';fit();}
  image.addEventListener('load',loaded);
  image.addEventListener('error',()=>{$('loading').textContent='Map image missing. Rebuild the atlas assets.';});
  if(image.complete&&image.naturalWidth)loaded();
  new ResizeObserver(()=>{if(!ready)return;if(!userMoved)fit();else{fitScale=Math.min(vp.clientWidth,vp.clientHeight)/1000;scale=Math.max(fitScale,scale);paint();}}).observe(vp);
  select('meadow',false);requestAnimationFrame(animate);
})();
