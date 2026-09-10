from pathlib import Path
p=Path('C:/dev/pixel-art/art/99_opening_landmarks.lua')
s=p.read_text()
addition=r'''
-- Major crossing parapets are architectural spans; their collision is only the low rail row.
for _,v in ipairs({{'stone_rail',240},{'timber_rail',208}}) do
 local c=P.canvas(v[2],32)
 if v[1]=='stone_rail' then
  stone(c,0,15,v[2],16);c:rect(0,13,v[2],4,'w'):line(0,17,v[2]-1,17,'E')
  for x=0,v[2]-16,32 do stone(c,x,4,14,27);c:rect(x-1,2,16,4,'w');c:rect(x+4,9,5,10,'b') end
  for x=18,v[2]-14,41 do c:line(x,25,x+8,25,'g'):dot(x+5,24,'l') end
 else
  c:rect(0,14,v[2],4,'n'):line(0,14,v[2]-1,14,'t'):rect(0,24,v[2],3,'N')
  for x=0,v[2]-8,32 do c:rect(x,4,7,28,'n'):rect(x+1,5,3,25,'N'):line(x,7,x+6,7,'w'):line(x,10,x+6,10,'s') end
 end
 add(v[1],v[2],32,{P.anim('idle',c)})
end
local oakgate={}
for _,state in ipairs({'closed','open'}) do
 local c=P.canvas(144,112);c:oval(1,96,140,14,'a')
 -- Two ancient broken limbs frame the opening underneath a moss-covered fallen trunk.
 for _,x in ipairs({13,108}) do
  c:rect(x,34,19,70,'n'):rect(x+3,38,8,65,'N'):line(x+6,46,x+6,91,'t')
  c:line(x+2,84,x-9,108,'n'):line(x+14,81,x+29,106,'n'):line(x+5,92,x-4,107,'N')
  c:line(x+16,38,x+29,18,'n'):line(x+17,38,x+30,19,'N')
 end
 c:oval(3,21,135,28,'n'):oval(5,22,130,19,'N'):line(17,30,122,30,'t'):line(28,39,91,39,'n')
 c:oval(3,23,21,23,'t'):oval(6,26,15,17,'n'):oval(9,29,9,11,'s'):dot(13,34,'n')
 for _,v in ipairs({{24,15,34,13},{55,18,40,12},{88,12,32,17},{113,24,24,13}}) do c:oval(v[1],v[2],v[3],v[4],'h'):oval(v[1]+2,v[2],v[3]-6,v[4]-3,'g'):line(v[1]+7,v[2]+2,v[1]+15,v[2]+2,'l') end
 for _,x in ipairs({35,92,116}) do c:line(x,31,x-3,57,'h'):oval(x-7,43,9,5,'g'):oval(x-4,52,9,5,'g') end
 c:rect(61,33,22,19,'n'):rect(63,35,18,14,'b'):line(72,37,72,47,'c'):line(68,42,76,42,'c')
 if state=='closed' then c:line(34,79,109,93,'w'):line(34,81,109,95,'E'):line(34,94,109,79,'w'):oval(65,82,14,17,'o'):rect(69,90,5,6,'n') end
 for _,x in ipairs({23,115}) do c:rect(x,93,3,10,'w'):oval(x-4,90,12,5,'p'):dot(x-1,90,'W') end
 oakgate[#oakgate+1]=P.anim(state,c)
end
add('fallen_oak_gate',144,112,oakgate)
-- Vault arch: tall ruined masonry, with a magical lattice that disappears when opened.
local vault={}
for _,state in ipairs({'closed','open'}) do
 local c=P.canvas(96,112);c:oval(4,99,88,11,'a')
 stone(c,8,37,21,67);stone(c,68,37,21,67)
 stone(c,21,23,55,21);stone(c,30,14,39,16)
 c:rect(30,43,6,59,'E'):rect(62,43,6,59,'E')
 c:oval(38,19,23,18,'k'):line(49,22,49,33,'c'):line(44,25,54,30,'c'):line(54,25,44,30,'c')
 for _,x in ipairs({12,73}) do c:rect(x,56,11,27,'b'):line(x+5,60,x+5,77,'c'):line(x+2,64,x+8,71,'c') end
 if state=='closed' then for x=37,61,6 do c:line(x,44,x,101,'B'):line(x+1,44,x+1,101,'c') end;for y=54,98,12 do c:line(36,y,65,y,'B') end end
 for _,x in ipairs({7,65}) do c:oval(x,35,23,7,'h'):oval(x+3,34,16,6,'g'):line(x+7,37,x+5,52,'g') end
 c:line(18,88,26,98,'g'):line(76,91,70,104,'g')
 vault[#vault+1]=P.anim(state,c)
end
add('vault_arch',96,112,vault)
-- Low carved stones keep the circle legible without hiding enemies.
local c=P.canvas(32,48);c:oval(3,39,27,7,'a'):oval(5,35,23,10,'E')
stone(c,9,13,16,27);c:oval(9,5,16,19,'k'):oval(11,6,12,18,'L'):line(12,11,12,33,'w')
c:line(17,18,17,29,'b'):line(14,21,20,25,'b'):line(10,36,17,38,'g'):dot(23,40,'l')
add('ring_stone',32,48,{P.anim('idle',c)})
'''
assert s.endswith('return out\n');p.write_text(s[:-11]+addition+'return out\n')
