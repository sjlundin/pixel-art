-- Authored garden landmarks. Uses the meadow's established landscape ramp.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local out={}
local C={G='72aa58',g='56884c',h='315c45',i='213f39',l='8dbd66',t='cfb27c',s='b39566',B='368f9a',b='246877',c='75c6bd',E='67796f',L='93a28a',w='c9cfaa'}
local function add(n,w,h,a,kind) out[#out+1]={name='zen_'..n,w=w,h=h,kind=kind or 'landmark',colors=C,anims=a} end
local function roof(c,x,y,w,h,color,shade)
 for yy=0,h do
  local inset=math.floor((h-yy)*.85)
  c:line(x+inset,y+yy,x+w-inset,y+yy,'K')
  if yy>0 then c:line(x+inset+1,y+yy,x+w-inset-2,y+yy,yy%4==0 and shade or color) end
 end
 c:line(x-3,y+h-3,x,y+h,'K'):line(x+w,y+h,x+w+3,y+h-3,'K')
 c:line(x-2,y+h-2,x+2,y+h-1,'o'):line(x+w-2,y+h-1,x+w+2,y+h-2,'o')
 c:line(x+1,y+h+1,x+w-1,y+h+1,'n'):line(x+3,y+h+2,x+w-3,y+h+2,'t')
end
local function lantern(c,x,y)
 c:rect(x+3,y+9,4,10,'E'):rect(x,y+18,10,3,'L'):line(x,y+18,x+9,y+18,'w')
 c:rect(x+1,y+4,8,7,'K'):rect(x+2,y+5,6,5,'o'):rect(x+3,y+5,3,4,'Y'):line(x+5,y+5,x+5,y+9,'n')
 c:line(x-1,y+4,x+10,y+4,'E'):line(x,y+3,x+9,y+3,'w'):rect(x+2,y+1,6,2,'L'):rect(x+4,y,2,1,'w')
end
local c=P.canvas(16,32);lantern(c,3,10)
add('lantern',16,32,{P.anim('idle',c)})
-- A red arched footbridge, authored as a deck and two separately sorted rails.
c=P.canvas(112,48,'N')
for x=0,111,7 do c:line(x,0,x,47,'n'):line(x+1,0,x+1,47,'t') end
for y=0,47,16 do c:line(0,y,111,y,'n') end
c:line(0,1,111,1,'t'):line(0,46,111,46,'t')
add('bridge_deck',112,48,{P.anim('idle',c)})
c=P.canvas(112,32)
for x=0,111 do local y=math.floor(7*(1-math.sin(x/111*math.pi)))+5;c:line(x,y,x,y+3,'r'):dot(x,y,'p');c:line(x,y+10,x,y+12,'R') end
for x=2,109,18 do local y=math.floor(7*(1-math.sin(x/111*math.pi)))+3;c:rect(x,y,4,32-y,'r'):line(x,y,x,31,'R'):rect(x-1,y-2,6,3,'K'):line(x,y-2,x+3,y-2,'o') end
add('bridge_rail',112,32,{P.anim('idle',c)})
-- Torii and prayer court: broad opening, two permanent solid footings in the map.
c=P.canvas(96,80)
c:oval(8,71,80,8,'a'):rect(19,17,8,59,'r'):rect(21,18,3,57,'R'):rect(69,17,8,59,'r'):rect(70,18,3,57,'R')
c:rect(14,73,18,5,'E'):rect(64,73,18,5,'E'):rect(12,29,72,6,'r'):line(12,29,83,29,'p')
c:rect(45,13,6,23,'n'):rect(39,15,18,16,'n'):rect(41,16,14,12,'o'):rect(43,18,10,8,'b'):dot(48,20,'Y')
for x=3,92 do local y=9-math.floor(math.abs(x-48)/18);c:line(x,y,x,y+6,'K'):line(x,y+3,x,y+5,'R') end
c:line(5,6,15,8,'o'):line(80,8,90,6,'o')
add('torii',96,80,{P.anim('idle',c)})
-- Asymmetric cloud-pruned pine, crimson maple and pale cherry.
for v=0,2 do
 c=P.canvas(64,64);c:oval(10,54,47,8,'a'):line(30,57,36,24,'n'):line(31,57,37,24,'N'):line(33,42,13,27,'n'):line(34,35,51,19,'n'):line(26,59,34,51,'n')
 local dark,mid,light,glint='i','h','g','l'
 if v==1 then dark,mid,light,glint='D','r','R','O' elseif v==2 then dark,mid,light,glint='v','P','p','S' end
 local clumps=v==0 and {{12,32,24,11},{47,24,28,13},{29,15,32,13}} or {{13,30,26,22},{46,27,31,24},{29,15,35,24},{30,31,32,23}}
 for _,q in ipairs(clumps) do local x,y,w,h=q[1]-math.floor(q[3]/2),q[2]-math.floor(q[4]/2),q[3],q[4]
  c:oval(x,y,w,h,dark):oval(x+1,y+1,w-2,h-3,mid):oval(x+2,y+1,w-7,h-6,light)
  for yy=y+2,y+h-5 do for xx=x+3,x+w-5 do if c.p[yy] and c.p[yy][xx]==light and (xx*7+yy*11)%29<3 then c:line(xx,yy,xx+1,yy,glint) end end end
 end
 add(({'pine','maple','cherry'})[v+1],64,64,{P.anim('idle',c)})
end
c=P.canvas(32,48)
for _,x in ipairs({6,15,23}) do c:rect(x,6,3,40,'h'):line(x,6,x,43,'l');for y=9,39,8 do c:line(x,y,x+2,y,'t') end end
for _,q in ipairs({{7,15,-1},{16,10,1},{24,24,1},{15,31,-1},{6,28,1}}) do local x,y,d=q[1],q[2],q[3];c:line(x,y,x+d*7,y-6,'h'):line(x+d*2,y-3,x+d*8,y-3,'g'):line(x+d*3,y-4,x+d*6,y-8,'G') end
add('bamboo',32,48,{P.anim('idle',c)})
c=P.canvas(32,24);c:oval(1,17,30,6,'a'):oval(4,6,22,16,'E'):oval(5,5,18,12,'L'):line(8,7,18,6,'w'):oval(2,15,11,6,'h'):line(4,15,10,15,'g')
add('stone',32,24,{P.anim('idle',c)})
-- Calm gravel and irregular, widely spaced stone path tiles.
c=P.canvas(16,16,'w');c:line(0,4,15,4,'L'):line(0,10,15,10,'L'):dot(7,14,'s')
add('gravel',16,16,{P.anim('idle',c)},'tileset')
local stones={}
for v=0,3 do
 c=P.canvas(16,16,'G');local dx=v%2;local dy=math.floor(v/2)
 c:oval(dx,2+dy,15-dx,12-dy,'E'):oval(dx+1,2+dy,13-dx,10-dy,'L'):line(dx+4,3+dy,10,3+dy,'w')
 c:dot(2,12,'g');if v==2 then c:line(11,9,13,10,'g') end
 stones[#stones+1]=P.anim('stone'..v,c)
end
add('path',16,16,stones,'tileset')
-- Tea house: wide low silhouette, shoji windows, red paper lanterns.
c=P.canvas(96,72);c:oval(5,61,87,10,'a'):rect(12,27,72,36,'n'):rect(14,29,68,30,'S')
for x=17,72,14 do c:rect(x,33,11,23,'w');for yy=36,54,6 do c:line(x,yy,x+10,yy,'N') end;c:line(x+5,33,x+5,55,'N') end
c:rect(41,34,14,28,'n'):rect(43,35,10,25,'D'):rect(7,60,83,6,'N'):line(7,60,89,60,'t')
roof(c,5,8,85,21,'E','k')
for _,x in ipairs({16,74}) do c:line(x+3,30,x+3,35,'K'):oval(x,35,8,11,'r'):oval(x+1,35,5,9,'R'):line(x+3,37,x+3,42,'Y') end
add('tea_house',96,72,{P.anim('idle',c)})
-- Wizard's three-tier pavilion: crescent finial, hanging charms, open spellbook.
local function wizardHouse(glow)
 local a=P.canvas(80,104);a:oval(4,94,73,8,'a'):rect(17,57,46,39,'n'):rect(19,58,42,34,'S')
 for _,x in ipairs({20,56}) do a:rect(x,58,4,36,'r'):line(x,58,x,91,'R') end
 a:rect(30,63,21,29,'b'):rect(33,66,15,25,'K')
 roof(a,6,36,67,21,'b','k');roof(a,16,19,47,17,'b','k');roof(a,24,7,31,12,'b','k')
 a:oval(35,0,10,10,'Y'):oval(39,0,7,7,'.'):rect(38,9,3,6,'o')
 for _,x in ipairs({11,66}) do a:line(x,61,x,73,'o'):rect(x-2,73,5,7,'S'):dot(x,75,glow and 'c' or 'B') end
 a:rect(27,91,28,5,'E'):line(27,91,54,91,'w'):line(38,75,38,86,'o')
 a:rect(26,79,26,10,'n'):rect(28,78,10,9,'w'):rect(39,78,10,9,'S'):line(38,78,38,88,'N')
 a:line(30,81,35,81,'B'):line(41,82,46,82,'P'):dot(34,70,glow and 'W' or 'c')
 return a
end
add('wizard_house',80,104,{{name='idle',frames={wizardHouse(false):grid(),wizardHouse(true):grid()},dur=.65}})
-- Open forge: chimney, glowing furnace, anvil and a heavy indigo roof.
c=P.canvas(80,72);c:oval(4,63,73,8,'a'):rect(12,31,57,33,'n'):rect(15,34,50,28,'D'):rect(52,8,12,39,'E')
for y=10,44,5 do c:line(53,y,63,y,'L') end
roof(c,4,16,70,20,'E','k');c:rect(50,7,16,4,'w'):rect(48,42,17,21,'E'):oval(50,45,13,16,'K'):oval(52,49,9,11,'R'):oval(54,52,5,8,'Y')
c:rect(20,54,19,4,'w'):rect(24,58,10,5,'E'):rect(20,63,20,3,'k'):rect(15,41,3,22,'N'):rect(40,40,3,23,'N')
add('forge',80,72,{P.anim('idle',c)})
-- Herb shop: thatch and an outdoor display of recognizable bottles.
c=P.canvas(64,64);c:oval(3,55,59,8,'a'):rect(10,26,45,32,'n'):rect(12,28,41,27,'S');roof(c,3,6,56,22,'t','N')
c:rect(25,36,12,22,'n'):rect(27,38,8,19,'D'):rect(7,48,17,9,'N'):rect(40,48,19,9,'N')
for _,x in ipairs({10,17,43,51}) do c:rect(x+1,40,2,3,'o'):rect(x,43,5,6,x<25 and 'P' or 'g'):dot(x+1,44,'W') end
c:line(9,57,54,57,'t');add('herbs',64,64,{P.anim('idle',c)})
-- Training dojo has its own broad roof, crest and practice swords.
c=P.canvas(96,72);c:oval(5,62,87,9,'a'):rect(12,28,72,36,'n'):rect(15,30,66,31,'w')
for _,x in ipairs({18,69}) do c:rect(x,36,10,20,'b'):line(x+4,36,x+4,55,'N') end
c:rect(39,37,19,25,'n'):rect(42,39,13,22,'D');roof(c,4,7,87,23,'h','i')
c:oval(39,20,18,13,'o'):line(44,23,52,29,'w'):line(52,23,44,29,'w'):rect(8,62,81,5,'E'):line(8,62,88,62,'w')
add('dojo',96,72,{P.anim('idle',c)})
-- Koi are transparent water details, animated without affecting collision.
local fish={};for v=0,1 do c=P.canvas(16,16);c:oval(4,6,9,4,'S'):rect(8,6,3,3,'R'):dot(12,7,'K'):line(4,7,1,5+v*3,'o'):line(4,8,1,10-v*2,'S');fish[#fish+1]=c:grid() end
add('koi',16,16,{{name='idle',frames=fish,dur=.6}},'prop')
-- The last market stall now belongs to the garden: bamboo frame, indigo awning,
-- hanging cloth and baskets of produce rather than the old striped booth.
c=P.canvas(72,56);c:oval(3,47,66,8,'a')
for _,x in ipairs({9,60}) do c:rect(x,9,3,42,'n'):line(x,9,x,49,'t');for y=13,48,9 do c:line(x,y,x+2,y,'N') end end
roof(c,3,5,64,15,'b','k')
for x=6,64,10 do c:rect(x,23,8,7,'b'):line(x+1,23,x+6,23,'c'):dot(x+4,27,'w') end
c:rect(7,42,59,11,'n'):rect(8,43,57,7,'N'):line(8,42,64,42,'t')
for _,x in ipairs({14,31,48}) do c:oval(x,37,12,8,'n'):line(x+1,42,x+10,42,'t') end
for _,q in ipairs({{17,37,'R'},{22,36,'o'},{34,36,'G'},{39,37,'g'},{51,36,'o'},{56,37,'Y'}}) do c:oval(q[1],q[2],5,5,q[3]):dot(q[1]+1,q[2],'S') end
add('market',72,56,{P.anim('idle',c)})
-- Grounded service signs use symbols; labels are drawn by the game on approach.
local signs={}
for _,name in ipairs({'spells','forge','herbs','heroes','blessings','tea','market'}) do
 c=P.canvas(16,32);c:oval(4,27,10,4,'a'):rect(7,14,3,16,'n'):line(7,15,7,28,'t')
 c:rect(1,5,14,16,'K'):rect(2,6,12,13,'n'):rect(3,7,10,11,'S'):line(2,6,13,6,'t')
 if name=='spells' then c:line(9,8,5,13,'b'):line(5,13,10,13,'b'):line(10,13,6,17,'b'):dot(11,9,'c')
 elseif name=='forge' then c:line(4,10,12,10,'k'):rect(5,11,7,2,'E'):rect(7,13,3,3,'k'):line(5,16,11,16,'k')
 elseif name=='herbs' then c:rect(7,8,3,3,'n'):oval(5,11,7,6,'g'):dot(7,12,'W')
 elseif name=='heroes' then c:rect(5,9,7,5,'b'):line(5,14,8,17,'b'):line(11,14,8,17,'b'):line(8,10,8,14,'Y')
 elseif name=='blessings' then c:line(8,8,4,12,'c'):line(4,12,8,17,'B'):line(8,17,12,12,'b'):line(12,12,8,8,'B'):line(8,9,8,15,'W')
 elseif name=='tea' then c:rect(4,12,7,5,'r'):rect(11,12,2,3,'n'):line(4,12,10,12,'W'):dot(6,10,'E'):dot(8,9,'E')
 else c:oval(4,11,9,7,'o'):rect(6,8,5,3,'n'):dot(7,12,'Y') end
 signs[#signs+1]=P.anim(name,c)
end
add('service_sign',16,32,signs,'prop')
return out
