-- Opening-area landmarks drawn at their intended world size; never enlarged small sprites.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local C={G='72aa58',g='56884c',h='315c45',l='8dbd66',t='cfb27c',s='b39566',B='368f9a',b='246877',c='75c6bd',E='67796f',L='93a28a',w='c9cfaa'}
local out={}
local function add(n,w,h,a) out[#out+1]={name='mw_'..n,w=w,h=h,kind='landmark',colors=C,anims=a} end
local function stone(c,x,y,w,h)
 c:rect(x,y,w,h,'k'):rect(x+1,y+1,w-3,h-2,'L'):rect(x+w-6,y+2,4,h-3,'E')
 for yy=y+6,y+h-2,7 do c:line(x+1,yy,x+w-3,yy,'E');for xx=x+3+(math.floor(yy/7)%2)*6,x+w-3,12 do c:line(xx,yy-5,xx,yy-1,'E') end end
 c:line(x+1,y+1,x+w-3,y+1,'w')
end
local gates={}
for _,state in ipairs({'open','shut'}) do
 local c=P.canvas(144,112)
 c:oval(3,102,138,9,'a')
 for _,x in ipairs({8,106}) do
  stone(c,x,32,30,73);stone(c,x-3,27,36,10);stone(c,x-2,96,34,10)
  for xx=x-3,x+28,11 do stone(c,xx,19,8,12) end
  c:rect(x+11,46,8,19,'k'):oval(x+11,42,8,10,'k'):line(x+13,47,x+13,60,'b')
  c:rect(x+9,72,13,19,'b'):line(x+10,72,x+19,72,'c'):line(x+15,76,x+15,85,'o'):line(x+12,80,x+18,80,'o')
 end
 stone(c,37,37,70,20)
 c:rect(38,56,6,47,'E'):rect(100,56,6,47,'E')
 for x=44,99 do local y=57+math.floor(12*(1-math.sqrt(math.max(0,1-((x-72)/28)^2))));c:line(x,56,x,y,'L'):dot(x,y,'w') end
 c:oval(62,37,20,19,'k'):oval(65,39,14,14,'b'):line(72,41,72,50,'o'):line(68,45,76,45,'o')
 if state=='shut' then for x=46,98,6 do c:rect(x,64,2,39,'n'):line(x,65,x,100,'t') end;c:rect(44,79,56,3,'n'):rect(44,96,56,3,'n') end
 for _,x in ipairs({3,137}) do c:rect(x,78,3,24,'n'):oval(x-2,75,7,10,'o'):dot(x+1,77,'Y') end
 gates[#gates+1]=P.anim(state,c)
end
add('arrival_gate',144,112,gates)
local mill={name='spin',frames={},dur=.14}
for f=0,7 do
 local c=P.canvas(144,160);c:oval(34,148,81,11,'a')
 for y=59,148 do local d=math.floor((y-59)*.16);c:line(57-d,y,88+d,y,'k'):line(59-d,y,83+d,y,'S'):line(82+d,y,86+d,y,'s');if y%10==0 then c:line(59-d,y,86+d,y,'t') end end
 for y=34,65 do local d=math.floor((y-34)*.7);c:line(73-d,y,73+d,y,'b');if y%5==0 then c:line(73-d,y,73+d,y,'B') end end
 c:rect(61,123,22,27,'n'):oval(61,117,22,15,'n'):rect(65,125,14,23,'N'):line(72,126,72,147,'n'):dot(76,137,'o')
 for _,y in ipairs({81,103}) do c:rect(68,y,10,13,'n'):rect(70,y+2,6,8,'b'):line(73,y+2,73,y+9,'c') end
 c:rect(40,146,65,5,'E'):line(40,146,104,146,'w')
 local function pos(u,v,a) return math.floor(72+u*math.cos(a)-v*math.sin(a)+.5),math.floor(65+u*math.sin(a)+v*math.cos(a)+.5) end
 for arm=0,3 do local a=arm*math.pi/2+f*math.pi/16
  for v=-2,2 do local x,y=pos(4,v,a);local xx,yy=pos(59,v,a);c:line(x,y,xx,yy,'n') end
  for u=21,59 do local x,y=pos(u,3,a);local xx,yy=pos(u,13,a);c:line(x,y,xx,yy,u%8==0 and 'N' or 'w') end
  for v=3,13,5 do local x,y=pos(20,v,a);local xx,yy=pos(60,v,a);c:line(x,y,xx,yy,'t') end
 end
 c:oval(66,59,13,13,'n'):oval(69,62,7,7,'o')
 mill.frames[#mill.frames+1]=c:grid()
end
add('great_windmill',144,160,{mill})
local fountain={name='idle',frames={},dur=.22}
for f=0,3 do
 local c=P.canvas(80,72);c:oval(3,54,74,17,'a'):oval(5,42,70,25,'E'):oval(5,38,70,25,'w'):oval(10,41,60,18,'b'):oval(13,42,54,14,'B')
 c:rect(35,24,10,28,'E'):rect(36,24,5,27,'L'):oval(23,19,34,13,'E'):oval(23,17,34,11,'w'):oval(27,19,26,7,'B'):rect(38,7,5,16,'w'):oval(36,4,9,7,'o')
 for _,x in ipairs({28,49}) do for y=26,49 do c:dot(x+math.floor(math.sin(y*.15)*2),y,(y+f*3)%7<4 and 'c' or 'B') end end
 for _,x in ipairs({17,52}) do c:line(x,49+f%2,x+9,49+f%2,'c') end
 fountain.frames[#fountain.frames+1]=c:grid()
end
add('court_fountain',80,72,{fountain})
local runes={}
for _,state in ipairs({'glow','idle','spent'}) do
 local a={name=state,frames={},dur=.28}
 for f=0,3 do
  local c=P.canvas(64,88);c:oval(4,73,56,13,'a'):oval(6,69,52,14,'E'):oval(8,66,48,13,'L'):oval(16,65,32,9,'w')
  stone(c,21,22,23,47);c:oval(21,10,23,25,'k'):oval(23,11,18,24,'L'):line(24,18,24,57,'w'):line(37,15,41,29,'E')
  local glow=state=='spent' and 'E' or (f%2==0 and 'c' or 'w')
  c:line(32,26,32,53,glow):line(27,31,37,41,glow):line(37,31,27,41,glow):line(27,47,32,53,glow):line(37,47,32,53,glow)
  c:line(21,58,29,64,'g'):dot(18,71,'l'):dot(45,73,'l')
  a.frames[#a.frames+1]=c:grid()
 end
 runes[#runes+1]=a
end
add('elder_waystone',64,88,runes)
-- Weathered timber thresholds give the two exits a readable silhouette.
local a={}
for _,state in ipairs({'closed','open'}) do
 local c=P.canvas(96,96);c:oval(2,85,92,10,'a')
 for _,x in ipairs({9,77}) do stone(c,x-3,69,17,23);c:rect(x,24,10,59,'n'):rect(x+2,25,4,56,'N'):line(x+3,32,x+3,75,'t') end
 c:rect(5,23,86,13,'n'):rect(7,24,80,6,'N'):line(9,25,83,25,'t'):line(13,45,29,34,'n'):line(82,45,66,34,'n')
 c:rect(35,15,28,25,'n'):rect(37,17,24,19,'b'):line(48,21,48,32,'c'):line(42,27,54,27,'c')
 if state=='closed' then c:line(23,69,75,82,'E'):line(23,71,75,84,'w');c:line(23,82,75,69,'E'):oval(43,70,10,13,'o') end
 for _,x in ipairs({5,81}) do c:oval(x,53,12,8,'h'):oval(x-3,46,14,9,'g'):dot(x+3,48,'l') end
 a[#a+1]=P.anim(state,c)
end
add('trail_gate',96,96,a)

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
return out
