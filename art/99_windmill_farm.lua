-- Windmill Farm: native pixel grids, fixed project palette, top-left lighting.
-- Three architecture landmarks use the established landmark size exception.
-- Props remain <=32px; crops/terrain/supplies/critters use the 16px game grid.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local out={}
local function add(name,w,h,anims,kind)
 out[#out+1]={name='farm_'..name,w=w,h=h,kind=kind or 'prop',anims=anims}
end
local function one(name,c,kind) add(name,c.w,c.h,{P.anim('idle',c)},kind) end
local function shadow(c,x,y,w,h) c:oval(x,y,w,h,'a') end
local function wood(c,x,y,w,h)
 c:rect(x,y,w,h,'K'):rect(x+1,y+1,w-2,h-2,'N')
 for xx=x+3,x+w-2,5 do c:line(xx,y+1,xx,y+h-2,'n') end
 c:line(x+1,y+1,x+w-2,y+1,'t')
end
local function roof(c,x,y,w,h)
 -- Pitched roof: a distinct stepped silhouette, overlapping terra-cotta courses.
 for yy=0,h-1 do
  local inset=math.floor((h-1-yy)*.83)
  c:line(x+inset,y+yy,x+w-1-inset,y+yy,'K')
  if yy>0 then c:line(x+inset+2,y+yy,x+w-3-inset,y+yy,yy%5==4 and 'D' or 'r') end
  if yy%5==1 then
   c:line(x+inset+2,y+yy,x+w-4-inset,y+yy,'R')
   for xx=x+inset+5,x+w-inset-5,9 do c:dot(xx+(math.floor(yy/5)%2)*2,y+yy,'p') end
  end
 end
 c:rect(x,y+h,w,3,'K'):line(x+2,y+h,x+w-3,y+h,'t')
end
local function window(c,x,y,w,h)
 c:rect(x,y,w,h,'n'):rect(x+1,y+1,w-2,h-2,'K')
 c:rect(x+2,y+2,w-4,h-4,'Y'):line(x+math.floor(w/2),y+1,x+math.floor(w/2),y+h-2,'n')
 c:line(x+1,y+math.floor(h/2),x+w-2,y+math.floor(h/2),'n'):line(x,y+h,x+w-1,y+h,'t')
end
local function wheat(c,x,y)
 c:line(x,y,x,y-9,'N'):line(x-1,y-1,x-1,y-10,'o')
 for dy=4,9,2 do c:line(x-3,y-dy-1,x-1,y-dy,'Y'):line(x+1,y-dy,x+3,y-dy-1,'o') end
 c:dot(x-1,y-11,'S')
end
local function sack(c,x,y)
 c:oval(x,y+3,10,12,'K'):oval(x+1,y+4,8,9,'t'):oval(x+1,y+4,5,7,'S')
 c:rect(x+3,y,5,3,'n'):line(x+3,y,x+6,y,'t'):line(x+3,y+3,x+7,y+3,'N')
end
local c
-- The old barn finally has agricultural architecture: open loft, double doors,
-- stone footings, wheat crest, a lean-to and straw beneath the eaves.
local function barn(open)
 local b=P.canvas(96,80);shadow(b,4,71,88,8)
 wood(b,14,30,67,42);b:rect(14,66,67,8,'k')
 for x=15,78,8 do b:rect(x,67,7,5,'L'):line(x,67,x+6,67,'w') end
 b:rect(16,33,62,29,'t')
 for x=20,75,7 do b:line(x,33,x,62,'N') end
 b:rect(17,31,4,35,'n'):rect(73,31,4,35,'n'):line(18,32,18,64,'S')
 b:rect(34,44,30,29,'K')
 if open then
  b:rect(37,46,24,25,'D'):rect(40,49,18,22,'K');sack(b,41,57);wheat(b,56,70)
  wood(b,27,45,8,28);wood(b,63,45,8,28)
 else
  wood(b,35,45,28,28);b:line(36,46,47,69,'t'):line(61,46,50,69,'t'):line(48,45,48,72,'K')
  b:rect(45,58,2,3,'o'):rect(50,58,2,3,'o')
 end
 window(b,23,46,8,12);window(b,66,46,6,12)
 roof(b,7,5,82,29)
 b:rect(38,19,22,16,'n'):rect(41,21,16,12,'K'):line(39,33,59,33,'S')
 for x=42,53,3 do b:line(x,30,x+1,26,'o') end
 b:line(48,9,48,17,'Y'):line(44,12,48,15,'o'):line(52,11,48,14,'o')
 wood(b,3,53,12,20);roof(b,1,44,19,9);sack(b,76,58)
 b:line(32,74,65,74,'t'):dot(25,72,'G'):dot(70,72,'g')
 return b
end
add('barn',96,80,{P.anim('closed',barn(false)),P.anim('open',barn(true))},'building')
c=P.canvas(48,64);shadow(c,4,56,41,7)
for _,x in ipairs({10,33}) do c:rect(x,44,5,16,'K'):rect(x+1,44,3,14,'N'):line(x+1,45,x+1,57,'t') end
wood(c,7,21,34,29);roof(c,3,3,42,20)
c:rect(18,31,13,18,'K');wood(c,19,32,11,17);c:line(20,34,28,45,'t'):dot(27,40,'o')
c:rect(13,50,24,3,'n'):line(13,50,36,50,'t')
for y=54,60,3 do c:rect(18,y,14,2,'N'):line(18,y,31,y,'S') end
window(c,20,17,9,9);one('granary',c,'building')
c=P.canvas(64,48);shadow(c,3,40,58,7)
for _,x in ipairs({7,53}) do c:rect(x,14,4,30,'K'):line(x+1,15,x+1,42,'t') end
wood(c,10,27,43,14);roof(c,2,2,60,14)
for x=13,46,11 do c:line(x,20,x,24,'n');wheat(c,x+2,35) end
c:line(9,39,55,39,'S'):rect(5,43,54,2,'n');sack(c,42,27)
one('drying_shed',c,'building')
-- Equipment: individually authored silhouettes, not palette swaps.
c=P.canvas(32,32);shadow(c,2,26,29,5)
for _,x in ipairs({6,23}) do c:oval(x-4,21,9,9,'K'):oval(x-3,22,7,7,'N'):oval(x-2,23,5,5,'n'):dot(x,25,'t') end
wood(c,2,11,25,14);c:line(4,23,23,23,'t'):line(25,17,30,24,'n'):line(26,17,31,23,'t')
sack(c,4,3);sack(c,15,5);one('grain_wagon',c)
c=P.canvas(32,32);shadow(c,1,26,30,5)
c:oval(3,10,26,20,'K'):oval(4,9,23,19,'N'):oval(5,8,20,18,'o'):oval(9,5,13,18,'Y')
for _,q in ipairs({{8,12,5,24},{11,10,8,26},{16,9,15,24},{20,12,23,25}}) do c:line(q[1],q[2],q[3],q[4],'t') end
c:line(3,21,27,21,'n'):line(5,22,26,22,'N'):rect(14,3,3,6,'n');one('hayrick',c)
local scare={}
for f=0,1 do
 c=P.canvas(32,32);shadow(c,9,28,16,3);c:rect(15,16,3,14,'n'):line(15,17,15,28,'t')
 c:line(4,15,28,15,'n'):rect(10,12,14,11,'K'):rect(11,13,12,9,'b'):line(12,13,12,20,'B')
 c:line(10,14,4,18,'b'):line(23,14,28,17,'b'):line(9,15,3,18,'t'):line(24,16,29,18,'o')
 c:oval(11,4,12,10,'K'):oval(12,5,10,8,'t'):dot(15,8,'K'):dot(20,8,'K'):line(16,11,19,11,'n')
 c:rect(13,1,9,5,'K'):rect(14,2,7,4,'o'):line(9,5,25,5,'Y'):rect(13,13,10,3,'R')
 c:line(22,14,27,12+f*2,'r'):line(12,22,10,25,'o'):line(22,22,24,25,'Y')
 scare[#scare+1]=c:grid()
end
add('scarecrow',32,32,{{name='idle',frames=scare,dur=.7}})
c=P.canvas(32,32);shadow(c,4,26,24,5);c:rect(7,22,3,7,'n'):rect(23,22,3,7,'n')
c:oval(7,5,19,23,'K'):oval(8,6,17,19,'N'):oval(9,6,14,17,'o')
for y=10,23,4 do c:line(9,y,24,y,'n'):line(10,y-1,22,y-1,'Y') end
c:rect(15,21,6,4,'K'):line(5,27,28,27,'t'):oval(2,9,3,2,'w'):dot(3,11,'o');one('beehive',c)
c=P.canvas(32,32);shadow(c,2,27,29,4);wood(c,3,15,26,12)
c:rect(5,4,3,23,'K'):rect(25,4,3,23,'K'):line(6,5,6,25,'t'):line(26,5,26,25,'t')
c:rect(5,3,23,4,'n'):line(6,3,26,3,'S'):rect(15,5,3,13,'E'):line(15,6,15,15,'w')
c:line(10,8,23,8,'n'):rect(10,16,14,3,'k'):line(10,16,23,16,'L')
c:oval(9,20,16,6,'n'):line(10,20,23,20,'t'):rect(20,25,3,3,'N'):dot(21,28,'o');one('cider_press',c)
c=P.canvas(32,32);shadow(c,1,27,30,4);wood(c,2,18,28,7)
for _,x in ipairs({4,25}) do c:rect(x,24,3,5,'n') end
sack(c,3,4);c:oval(17,12,11,9,'K'):oval(18,12,9,6,'w'):oval(20,11,5,4,'W'):line(18,18,26,18,'N')
c:line(15,16,21,5,'n'):rect(20,3,5,5,'t');one('flour_bench',c)
c=P.canvas(32,32);shadow(c,3,28,26,3)
for _,x in ipairs({5,25}) do c:rect(x,7,3,22,'n'):line(x,7,x,27,'t') end
c:rect(4,9,24,3,'N'):line(4,9,27,9,'t'):rect(4,25,24,3,'N')
c:line(11,7,11,26,'t'):line(8,5,14,5,'E');for x=8,14,3 do c:line(x,1,x,5,'w') end
c:line(20,6,20,25,'t'):oval(17,21,7,8,'K'):oval(18,22,5,6,'E'):line(18,23,18,25,'w');one('tool_rack',c)
c=P.canvas(32,32);shadow(c,1,27,30,4);wood(c,6,12,22,16);roof(c,3,3,28,10)
c:rect(17,18,7,10,'K'):line(16,28,25,28,'t'):rect(4,27,4,3,'n'):rect(25,27,3,3,'n')
c:line(17,27,12,31,'N'):line(23,27,18,31,'t');window(c,8,17,6,7);one('henhouse',c)
c=P.canvas(32,32);shadow(c,4,27,25,4);c:rect(14,11,4,18,'n'):line(14,12,14,27,'t')
wood(c,7,7,21,11);roof(c,4,0,27,8);c:rect(15,11,5,5,'K'):line(10,18,28,18,'t')
c:rect(9,28,16,2,'n');one('dovecote',c)
c=P.canvas(32,32);shadow(c,1,27,30,4)
c:rect(7,18,4,11,'n'):rect(24,18,4,11,'n'):oval(3,4,22,23,'K'):oval(4,5,20,20,'E'):oval(5,5,15,17,'L')
c:oval(9,10,8,9,'k'):oval(11,12,4,5,'K'):dot(10,8,'w'):line(14,15,28,15,'n'):rect(27,15,3,8,'N');one('grindstone',c)
c=P.canvas(32,32);shadow(c,2,26,28,5);wood(c,2,17,28,10);c:rect(4,19,24,5,'K'):rect(5,19,22,3,'b'):line(6,19,20,19,'c')
c:rect(21,3,5,16,'K'):rect(22,4,3,13,'g'):line(22,5,22,14,'G'):line(23,5,12,5,'E'):line(12,5,9,2,'w')
c:rect(17,10,6,3,'E'):line(16,10,16,15,'w');one('water_pump',c)
local lantern={}
for f=0,1 do
 c=P.canvas(16,32);shadow(c,4,28,9,3);c:rect(7,4,3,26,'n'):line(7,4,7,28,'t'):line(8,4,14,4,'n')
 c:line(13,4,13,8,'K'):rect(9,8,7,10,'K'):rect(10,10,5,6,'o'):rect(11,10,2,5,f==0 and 'Y' or 'W')
 c:line(8,8,15,8,'E'):line(10,17,14,17,'N');lantern[#lantern+1]=c:grid()
end
add('yard_lantern',16,32,{{name='idle',frames=lantern,dur=.55}})
-- Sixteen small supplies in one sheet, named tags are the placement API.
local supplies={}
local function supply(n,fn) local s=P.canvas(16,16);shadow(s,2,12,13,3);fn(s);supplies[#supplies+1]=P.anim(n,s) end
supply('grain_sack',function(s) sack(s,3,0) end)
supply('flour_sack',function(s) sack(s,3,0);s:oval(5,5,6,6,'w'):dot(6,6,'W'):line(7,6,7,9,'N') end)
supply('seed_bag',function(s) s:rect(3,4,11,10,'K'):rect(4,5,9,8,'S'):line(4,4,12,4,'N'):line(8,7,8,11,'g'):line(6,8,8,9,'G') end)
supply('wheat_bundle',function(s) wheat(s,6,14);wheat(s,10,14);s:line(3,11,13,11,'n'):dot(9,11,'S') end)
supply('apple_crate',function(s) wood(s,1,7,14,8);for _,q in ipairs({{4,5},{9,4},{11,7}}) do s:oval(q[1]-2,q[2],5,5,'r'):oval(q[1]-2,q[2],3,3,'R'):dot(q[1]-1,q[2],'p'):dot(q[1],q[2]-1,'g') end;s:line(2,11,13,11,'t') end)
supply('pumpkin_crate',function(s) wood(s,1,7,14,8);s:oval(3,3,10,8,'N'):oval(4,3,8,7,'O'):line(7,4,7,8,'o'):rect(7,1,2,3,'h'):line(2,11,13,11,'t') end)
supply('egg_basket',function(s) s:oval(2,5,12,10,'K'):oval(3,6,10,8,'N'):oval(4,3,8,8,'n');for _,x in ipairs({5,9}) do s:oval(x,6,4,5,'w'):dot(x+1,6,'W') end;s:line(4,12,12,12,'t') end)
supply('milk_churn',function(s) s:rect(6,1,5,3,'K'):oval(4,4,9,11,'K'):oval(5,4,7,9,'E'):rect(6,5,2,7,'w'):line(4,3,12,3,'L'):rect(2,6,2,5,'E'):rect(13,6,2,5,'E') end)
supply('honey_pot',function(s) s:oval(3,4,11,11,'K'):oval(4,5,9,8,'N'):oval(5,5,6,6,'o'):rect(5,2,7,3,'t'):line(5,5,11,5,'Y'):rect(9,5,2,4,'Y') end)
supply('watering_can',function(s) s:oval(8,4,7,8,'K'):oval(9,5,5,6,'L'):oval(10,6,3,4,'.'):rect(5,6,7,8,'K'):rect(6,7,5,6,'g'):line(6,7,6,11,'G'):line(5,10,1,7,'E'):line(1,5,1,8,'w') end)
supply('bucket',function(s) s:oval(3,2,11,11,'K'):oval(4,3,9,9,'L'):oval(5,4,7,7,'.');wood(s,3,7,11,8);s:oval(4,7,9,3,'b'):line(5,7,10,7,'c') end)
supply('hand_tools',function(s) s:line(3,13,10,3,'t'):line(10,3,13,5,'E'):line(10,2,14,4,'w'):line(8,13,4,5,'N'):oval(2,2,5,5,'E'):dot(3,3,'w') end)
supply('rope_coil',function(s) s:oval(2,4,12,10,'n'):oval(3,4,10,8,'t'):oval(5,6,6,4,'n'):oval(6,6,4,2,'S'):line(11,11,14,14,'N') end)
supply('wagon_wheel',function(s) s:oval(1,1,14,14,'K'):oval(2,2,12,12,'N'):oval(4,4,8,8,'K'):line(7,3,7,12,'t'):line(3,7,12,7,'t'):dot(7,7,'w') end)
supply('feed_pan',function(s) s:oval(1,7,14,7,'K'):oval(2,7,12,5,'E'):oval(3,8,10,3,'N'):dot(5,8,'Y'):dot(9,8,'o'):dot(7,9,'S') end)
supply('mill_sign',function(s) s:rect(7,7,3,8,'n');wood(s,1,1,14,10);s:line(8,2,8,9,'Y'):line(3,5,12,5,'Y'):line(5,3,10,8,'S') end)
add('supplies',16,16,supplies)
-- Crops are transparent overlays, so every stage can share the same soil tile.
local crops={}
for _,plant in ipairs({'wheat','pumpkin','cabbage','beans'}) do
 for stage=0,2 do
  c=P.canvas(16,16)
  if stage==0 then
   for _,x in ipairs({4,11}) do c:line(x,12,x,9,'h'):line(x,10,x-2,8,'G'):line(x,11,x+2,9,'g') end
  elseif plant=='wheat' then
   if stage==2 then wheat(c,5,14);wheat(c,11,14)
   else for _,x in ipairs({4,8,12}) do c:line(x,14,x,5,'g'):line(x,9,x-2,6,'G'):dot(x+1,5,'o') end end
  elseif plant=='pumpkin' then
   c:line(1,13,14,11,'h'):oval(1,9,6,4,'g'):oval(9,8,6,4,'G')
   if stage==2 then c:oval(4,5,9,9,'n'):oval(4,5,8,7,'O'):line(7,6,7,10,'o'):line(10,6,10,10,'N'):rect(7,3,2,3,'h') else c:dot(7,10,'Y'):dot(12,12,'o') end
  elseif plant=='cabbage' then
   for _,q in ipairs({{2,7},{9,9}}) do local x,y=q[1],q[2];c:oval(x,y,stage==2 and 7 or 5,stage==2 and 7 or 5,'h'):oval(x+1,y,5,5,'g'):oval(x+1,y,3,3,'G'):dot(x+2,y+1,'Y') end
  else
   c:line(4,14,6,1,'n'):line(12,14,10,1,'N'):line(4,5,12,5,'t'):line(3,10,13,10,'t')
   c:line(7,13,9,3,'h'):oval(4,7,6,3,'G'):oval(9,4,5,3,'g')
   if stage==2 then c:line(5,8,5,11,'o'):line(11,6,11,9,'G'):dot(9,3,'w') end
  end
  crops[#crops+1]=P.anim(plant..'_'..({'young','growing','ripe'})[stage+1],c)
 end
end
add('crops',16,16,crops)
-- Quiet ground, wheel marks, straw and petals are reusable tile/decal pieces.
local grounds={}
for _,n in ipairs({'soil','soil_damp','stubble','wheel_track','straw','seed_spill','clover','poppies'}) do
 c=P.canvas(16,16,(n=='soil' or n=='stubble') and 'N' or n=='soil_damp' and 'n' or '.')
 if n=='soil' or n=='soil_damp' or n=='stubble' then
  for y=3,15,6 do c:line(0,y,15,y,'n') end
  if n=='stubble' then for _,q in ipairs({{2,2},{9,6},{5,12},{13,13}}) do c:line(q[1],q[2],q[1]+1,q[2]-2,'t') end end
 elseif n=='wheel_track' then c:line(3,0,3,15,'N'):line(11,0,11,15,'N');for y=1,15,5 do c:dot(4,y,'s'):dot(12,y,'s') end
 elseif n=='straw' then for _,q in ipairs({{2,4,6,5},{10,3,13,2},{5,12,9,11},{11,9,14,11},{1,10,4,8}}) do c:line(q[1],q[2],q[3],q[4],'t') end
 elseif n=='seed_spill' then for _,q in ipairs({{5,4},{7,7},{11,5},{10,10},{4,11},{8,13}}) do c:dot(q[1],q[2],'o') end
 else for _,q in ipairs({{4,7},{10,12},{12,4}}) do c:line(q[1],q[2],q[1],q[2]-3,'h'):oval(q[1]-2,q[2]-4,4,3,n=='poppies' and 'R' or 'g'):dot(q[1]-1,q[2]-4,n=='poppies' and 'o' or 'G') end end
 grounds[#grounds+1]=P.anim(n,c)
end
add('ground',16,16,grounds,'tileset')
-- Fences have true edge-reaching rails; gates are two tiles wide and keep hinges.
local fences={}
for _,n in ipairs({'rail','post','end_left','end_right','broken','corner','vertical'}) do
 c=P.canvas(16,16)
 if n=='vertical' then c:rect(6,0,4,16,'n'):line(6,0,6,15,'t')
 else
  if n~='post' then for _,y in ipairs({5,10}) do
   local x0=n=='end_left' and 7 or 0;local x1=n=='end_right' and 8 or 15
   c:rect(x0,y,x1-x0+1,3,'n'):line(x0,y,x1,y,'t')
  end end
  if n=='broken' then c:rect(9,5,7,8,'.'):line(8,6,13,11,'N') end
  c:rect(6,2,4,13,'K'):rect(7,2,2,11,'N'):line(7,2,7,12,'t'):dot(8,6,'w')
  if n=='corner' then c:rect(7,0,3,3,'n') end
 end
 fences[#fences+1]=P.anim(n,c)
end
add('fence',16,16,fences)
local gates={}
for _,open in ipairs({false,true}) do
 c=P.canvas(32,16)
 for _,x in ipairs({1,28}) do c:rect(x,1,3,14,'K'):line(x+1,2,x+1,13,'t') end
 if open then wood(c,3,3,4,11);wood(c,25,3,4,11)
 else for _,y in ipairs({4,10}) do c:rect(4,y,24,3,'n'):line(4,y,27,y,'t') end;c:line(5,11,24,5,'N'):rect(14,6,3,3,'E') end
 gates[#gates+1]=P.anim(open and 'open' or 'closed',c)
end
add('field_gate',32,16,gates)
-- Irrigation: 16 cardinal water-connectivity masks, unlike the land-bit shore kit.
local irrigation={}
for mask=0,15 do
 local frames={}
 for f=0,1 do
  c=P.canvas(16,16,'N');c:rect(4,4,8,8,'n'):rect(5,5,6,6,'b')
  for _,q in ipairs({{1,4,0,8,7,5,0,6,7},{2,9,4,7,8,9,5,7,6},{4,4,9,8,7,5,9,6,7},{8,0,4,7,8,0,5,7,6}}) do
   if math.floor(mask/q[1])%2==1 then c:rect(q[2],q[3],q[4],q[5],'n'):rect(q[6],q[7],q[8],q[9],'b') end
  end
  c:line(6,7+f*2,9,7+f*2,'B'):dot(6,7+f*2,'c');frames[#frames+1]=c:grid()
 end
 irrigation[#irrigation+1]={name=string.format('channel_%02d',mask),frames=frames,dur=.5}
end
add('irrigation',16,16,irrigation,'tileset')
-- Ambient critters: right-facing idle and walk poses. No enemy AI implied.
for _,species in ipairs({'hen','rooster','goose','cat'}) do
 local function animal(f,walking)
  local a=P.canvas(16,16);shadow(a,2,13,12,3)
  if species=='cat' then
   a:oval(3,7,10,7,'K'):oval(4,8,8,5,'N'):oval(8,3,7,8,'K'):rect(9,2,2,3,'K'):rect(13,2,2,3,'K')
   a:oval(9,4,5,5,'t'):dot(12,5,f==1 and not walking and 'n' or 'K'):dot(14,7,'p')
   a:line(3,11,1,8-f,'n'):line(1,8-f,1,5-f,'N'):rect(5,12,2,2,'n'):rect(10+(walking and f or 0),12,2,2,'n')
  else
   local isGoose=species=='goose';local rooster=species=='rooster'
   a:oval(2,7,10,7,'K'):oval(3,7,8,6,rooster and 'r' or 'w'):oval(3,8,5,3,rooster and 'O' or 'W')
   a:rect(10,isGoose and 2 or 5,4,isGoose and 9 or 6,'K'):rect(11,isGoose and 3 or 6,2,isGoose and 7 or 4,'w')
   a:oval(9,isGoose and 1 or 4,6,5,'K'):oval(10,isGoose and 2 or 5,4,3,rooster and 'R' or 'W')
   a:dot(12,isGoose and 3 or 6,f==1 and not walking and 'E' or 'K'):line(14,isGoose and 4 or 7,15,isGoose and 4 or 7,'o')
   if not isGoose then a:rect(11,3,2,2,'R'):dot(13,4,'R') end
   if rooster then a:line(3,9,1,3+f,'h'):line(4,8,2,2+f,'g'):line(3,7,1,5+f,'b') end
   a:line(5,13,5-(walking and f or 0),14,'o'):line(10,13,10+(walking and f or 0),14,'o')
  end
  return a:grid()
 end
 add(species,16,16,{{name='idle',frames={animal(0,false),animal(1,false)},dur=.8},{name='walk',frames={animal(0,true),animal(1,true)},dur=.22}},'critter')
end
return out
