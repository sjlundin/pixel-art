from pathlib import Path
root=Path('C:/dev/pixel-art')
p=root/'art/99_opening_landmarks.lua';s=p.read_text();addition='''
-- Village sanctuary with a readable roof silhouette, recessed altar, and animated crystal.
local shrine={name='idle',frames={},dur=.3}
for f=0,3 do
 local c=P.canvas(80,96);c:oval(4,84,73,11,'a');stone(c,7,79,66,12);stone(c,12,73,56,9)
 stone(c,16,34,48,42);c:rect(27,39,27,35,'b'):oval(27,30,27,21,'b')
 for _,x in ipairs({15,58}) do stone(c,x,32,9,42);c:rect(x-2,32,13,4,'w') end
 for y=9,34 do local half=math.floor((y-9)*1.35);c:line(40-half,y,40+half,y,'k'):line(40-half+2,y,40+half-2,y,y%5==0 and 'b' or 'B') end
 c:rect(4,34,72,4,'w'):line(40,2,40,10,'o'):line(36,6,44,6,'o')
 stone(c,28,64,25,10);c:oval(31,59,20,7,'w')
 for y=40,58 do local d=math.floor(7*(1-math.abs(y-49)/10));c:line(41-d,y,41+d,y,'B'):line(41,y,41+d,y,f%2==0 and 'c' or 'w') end
 c:line(40,42,37,49,'W');c:rect(22,64,3,7,'S'):dot(23,62,'Y'):rect(57,64,3,7,'S'):dot(58,62,'Y')
 for _,x in ipairs({7,64}) do c:oval(x,75,11,7,'h'):dot(x+3,74,'p'):dot(x+7,76,'Y') end
 shrine.frames[#shrine.frames+1]=c:grid()
end
add('village_shrine',80,96,{shrine})
''';assert s.endswith('return out\n');p.write_text(s[:-11]+addition+'return out\n')
p=root/'tools/regions/meadow.py';s=p.read_text();insert='''# ================================================================ 13. gameplay-scale approach corrections
# Pull the wooded edge back from the mill door: the hero must remain visible in the yard.
r.blob(55,67,7,5,'G',seed=410,wobble=.18,only='FG,')
r.blob(55,65,5,3,'p',seed=411,wobble=.12,only='Gp,')
r.path([(53,66),(50,69),(42,69),(35,69)],3,'p',only='Gp,')
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('oak','pine','bush','rock','blossom') and 49<=x<=61 and 63<=y<=71)]
for x,y,n in ((59,70,'haystack'),(60,69,'barrel'),(50,71,'flowers'),(48,69,'fern')):r.prop(x,y,n)
# Flagstones run continuously through the gate opening.
r.rect(86,39,90,44,'q')
BIG['shrine']=(5,6)

''';s=s.replace("if __name__ == '__main__':",insert+"if __name__ == '__main__':");p.write_text(s)
p=root/'demo/game.js';s=p.read_text();s=s.replace("s: 'shrine', a: 'idle', anchor: 'base', shadow: 0, solid: [2, 2]", "s: 'mw_village_shrine', a: 'idle', anchor: 'base', shadow: 0, solid: [3, 2]")
needle="  const lift = inWard(p.x, p.y) ? 46 : 0;      // the castle should loom over the Ward, not sit off-screen";assert needle in s
s=s.replace(needle,"""  let lift = inWard(p.x, p.y) ? 46 : 0;
  // Give tall approach landmarks headroom, fading smoothly back to the normal combat camera.
  if(!lift) for(const landmark of M.props) if(landmark.name==='windmill'||landmark.name==='town_gate') {
    const dy=p.y-landmark.y;
    if(dy>=0 && dy<160) lift=Math.max(lift,52*clamp(1-Math.abs(p.x-landmark.x)/112,0,1)*clamp((160-dy)/96,0,1)*clamp(dy/24,0,1));
  }""")
p.write_text(s,encoding='utf-8')
p=root/'tools/render_region.py';s=p.read_text().replace("('shrine', 'idle', 'base')","('mw_village_shrine', 'idle', 'base')");p.write_text(s)
