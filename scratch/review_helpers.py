from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'demo/game.js';s=p.read_text();s=s.replace("function saveMeta() { try", "function saveMeta() { if(DBG && new URLSearchParams(location.search).has('review')) return; try")
# Inspection helpers are only exported on dbg builds. Movement uses the real collision probes.
s=s.replace("  obj: k => G.map.objects[k],", """  inspect: (x,y) => { if(!G) returnToWard(); HUB.menu=null; G.state='review'; G.player.x=x*TS+8; G.player.y=y*TS+8; G.enemies=[]; },
  inspectStep: (dx,dy) => { if(!G || G.state!=='review') return; const p=G.player; for(let i=0;i<16;i++){if(!footBlocked(p.x+dx,p.y))p.x+=dx;if(!footBlocked(p.x,p.y+dy))p.y+=dy;} },
  obj: k => G.map.objects[k],""")
p.write_text(s,encoding='utf-8')
