-- Whispering Woods: authored native pixel grids for the western tier-two route.
-- Shared pipeline definitions; no scaling of small sprites to make landmarks.
-- Environmental overrides extend the meadow's muted landscape ramps into cool teal.
-- Actors retain the project palette; gold = shelter, pink = fungi, cyan = objectives.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local C={i='152e32',j='204843',h='285b50',g='397965',G='66a77b',l='9ac48b',
  d='203b3b',e='35534a',f='486653',t='b29b70',s='8e805c',N='9d7655',n='614c40',
  b='203f53',B='326273',c='83cec5',E='5e7775',L='8ba395',w='c5cfb0'}
local out={}
local function add(name,w,h,anims,kind,actor)
 out[#out+1]={name='ww_'..name,w=w,h=h,kind=kind or 'prop',colors=not actor and C or nil,anims=anims}
end
local function one(name,c,kind) add(name,c.w,c.h,{P.anim('idle',c)},kind) end
local function sh(c,x,y,w,h) c:oval(x,y,w,h,'a') end
local function stroke(c,x,y,xx,yy,width,col)
 local steps=math.max(math.abs(xx-x),math.abs(yy-y))
 for i=0,steps do local t=steps==0 and 0 or i/steps;c:oval(math.floor(x+(xx-x)*t-width/2),math.floor(y+(yy-y)*t-width/2),width,width,col) end
end
local function branch(c,x,y,xx,yy,w)
 stroke(c,x,y,xx,yy,w+2,'K');stroke(c,x,y,xx,yy,w,'n')
 stroke(c,x-1,y-1,xx-1,yy-1,math.max(2,math.floor(w*.48)),'N')
 if w>7 then stroke(c,x-2,y-2,xx-2,yy-2,2,'t') end
 if w>10 then
  local steps=math.max(1,math.floor(math.sqrt((xx-x)^2+(yy-y)^2)/11))
  for k=1,steps-1 do local t=k/steps;local px=math.floor(x+(xx-x)*t);local py=math.floor(y+(yy-y)*t)
   c:line(px+2,py-3,px+3,py+2,'n'):line(px-3,py-1,px-2,py+2,'N')
  end
 end
end
local function foliage(c,x,y,w,h,seed)
 -- Scalloped leaf masses, with individual jagged clusters instead of smooth bubbles.
 local m=P.canvas(w,h)
 m:oval(math.floor(w*.13),math.floor(h*.14),math.floor(w*.73),math.floor(h*.75),'h')
 for k=0,8 do local a=k*math.pi*2/9
  local rw=math.floor(w*(.31+(k+seed)%3*.025));local rh=math.floor(h*.38)
  local xx=math.floor(w*.5+math.cos(a)*w*.30-rw/2);local yy=math.floor(h*.5+math.sin(a)*h*.29-rh/2)
  m:oval(xx,yy,rw,rh,'h')
 end
 local function inside(xx,yy)return m.p[yy] and m.p[yy][xx] and m.p[yy][xx]~='.' end
 for yy=0,h-1 do for xx=0,w-1 do if inside(xx,yy) then
  local edge=not inside(xx-1,yy) or not inside(xx+1,yy) or not inside(xx,yy-1) or not inside(xx,yy+1)
  local shade=yy/h+xx/w*.30
  c:dot(x+xx,y+yy,edge and 'K' or shade>.95 and 'i' or shade>.72 and 'j' or 'h')
 end end end
 for k=0,math.floor(w*h/40) do
  local xx=3+(k*13+seed*7)%math.max(1,w-8);local yy=3+(k*19+seed*3)%math.max(1,h-9)
  local col=yy<h*.48 and 'g' or 'h'
  for dy=-2,2 do for dx=-3,3 do
   if math.abs(dx)+math.abs(dy)<5 and inside(xx+dx,yy+dy) and inside(xx+dx,yy+dy+2) and inside(xx+dx-1,yy+dy) then
    c:dot(x+xx+dx,y+yy+dy,dy==2 and 'j' or col)
   end
  end end
  if yy<h*.52 and inside(xx,yy-2) then c:line(x+xx-1,y+yy-2,x+xx+1,y+yy-2,'G'):dot(x+xx-2,y+yy-1,'g') end
 end
end
local function fern(c,x,y,size)
 c:line(x,y,x,y-size,'h')
 for k=2,size,2 do local len=math.floor((size-k)*.6)+1
  c:line(x,y-k,x-len,y-k-2,'g'):line(x+1,y-k,x+len,y-k-2,'G')
 end
end
local function cap(c,x,y,r,pulse)
 sh(c,x-r,y+3,r*2+3,4);c:rect(x-1,y-3,3,8,'K'):rect(x,y-3,2,7,'w')
 c:oval(x-r-1,y-r-3,r*2+3,r+5,'K'):oval(x-r,y-r-3,r*2+1,r+3,'v')
 c:oval(x-r,y-r-3,r*2,r+1,'P'):line(x-r+2,y-r-2,x+1,y-r-2,'p')
 c:dot(x-1,y-r-1,pulse and 'W' or 'u'):dot(x+r-2,y-r+1,'u')
end
local function lantern(c,x,y,f)
 c:line(x,y-5,x,y-1,'n'):rect(x-4,y,9,2,'K'):rect(x-3,y+2,7,9,'K')
 c:rect(x-2,y+3,5,6,'o'):rect(x-1,y+3,2,5,f==1 and 'W' or 'Y')
 c:line(x-4,y+11,x+4,y+11,'N'):dot(x-3,y,'t')
end
local function plank(c,x,y,w,h)
 c:rect(x,y,w,h,'K'):rect(x+1,y+1,w-2,h-2,'n'):line(x+1,y+1,x+w-2,y+1,'t')
 c:line(x+2,y+2,x+w-3,y+2,'N')
end
local function stone(c,x,y,w,h)
 c:rect(x,y,w,h,'k'):rect(x+1,y+1,w-2,h-2,'E'):line(x+1,y+1,x+w-3,y+1,'L')
end
-- Ground stays predominantly flat. Path masks encode connecting path neighbours.
local a={}
for _,name in ipairs({'floor','moss','leaf_litter','root_soil','clearing','path_fill','old_paving','wet_mud'}) do
 local base=({floor='e',moss='f',leaf_litter='e',root_soil='d',clearing='f',path_fill='s',old_paving='E',wet_mud='d'})[name]
 local c=P.canvas(16,16,base)
 if name=='leaf_litter' then c:line(3,6,4,6,'s'):dot(12,11,'N'):dot(11,12,'s')
 elseif name=='moss' then c:line(3,9,5,9,'g'):dot(12,3,'h')
 elseif name=='old_paving' then c:line(0,8,15,8,'e'):line(6,0,6,7,'e'):line(11,9,11,15,'e'):line(0,0,15,0,'L')
 elseif name=='root_soil' then c:line(4,5,5,5,'e'):line(11,12,13,12,'e')
 elseif name=='wet_mud' then c:line(2,7,5,7,'e'):line(10,12,12,12,'B')
 elseif name=='path_fill' then c:dot(4,6,'t'):dot(12,11,'N')
 elseif name=='clearing' then c:line(5,10,6,10,'e') end
 a[#a+1]=P.anim(name,c)
end
add('ground',16,16,a,'tileset')
a={}
for mask=0,15 do local c=P.canvas(16,16,'e');c:oval(3,3,10,10,'s')
 if mask&1>0 then c:rect(4,0,8,8,'s') end;if mask&2>0 then c:rect(8,4,8,8,'s') end
 if mask&4>0 then c:rect(4,8,8,8,'s') end;if mask&8>0 then c:rect(0,4,8,8,'s') end
 c:dot(6,7,'t');a[#a+1]=P.anim(string.format('path_%02d',mask),c)
end
add('path',16,16,a,'tileset')
-- Cardinal land-adjacency shores, two synchronized frames; corner overlays separately.
a={}
for mask=0,15 do local frames={}
 for f=0,1 do local c=P.canvas(16,16,'b');c:line(2+f*2,5,5+f*2,5,'B'):line(9-f,12,12-f,12,'B')
  if mask&1>0 then c:rect(0,0,16,3,'e'):line(0,3,15,3,'L'):line(0,4,15,4,'c') end
  if mask&2>0 then c:rect(13,0,3,16,'e'):line(12,0,12,15,'L'):line(11,0,11,15,'c') end
  if mask&4>0 then c:rect(0,13,16,3,'e'):line(0,12,15,12,'L'):line(0,11,15,11,'c') end
  if mask&8>0 then c:rect(0,0,3,16,'e'):line(3,0,3,15,'L'):line(4,0,4,15,'c') end
  c:line(6+f,7,7+f,7,'B')
  frames[#frames+1]=c:grid()
 end
 a[#a+1]={name=string.format('shore_%02d',mask),frames=frames,dur=.5}
end
for _,q in ipairs({{'inner_nw',0,0},{'inner_ne',13,0},{'inner_sw',0,13},{'inner_se',13,13}}) do
 local c=P.canvas(16,16);c:oval(q[2]-1,q[3]-1,5,5,'c'):rect(q[2],q[3],3,3,'e');a[#a+1]=P.anim(q[1],c)
end
add('stream',16,16,a,'tileset')
-- Repeatable architectural ground kit.
a={}
for _,name in ipairs({'deck','deck_moss','rail_n','rail_s','post','steps','stone_cap','stone_face','stone_base','root_h','root_v','rope_fence'}) do
 local c=P.canvas(16,16)
 if name:find('deck') then for y=0,15,4 do c:rect(0,y,16,4,'n'):line(0,y,15,y,'t'):line(0,y+1,15,y+1,'N'):dot(2,y+2,'K'):dot(13,y+2,'K') end;if name=='deck_moss' then c:line(1,0,5,0,'g'):line(10,12,15,12,'h') end
 elseif name:find('rail') then c:rect(0,4,16,3,'n'):line(0,4,15,4,'t'):rect(0,10,16,2,'n');c:rect(2,2,3,14,'K'):line(3,3,3,14,'N')
 elseif name=='post' then c:rect(5,3,6,13,'K'):rect(6,4,4,11,'N'):rect(4,2,8,3,'n'):line(5,2,10,2,'t')
 elseif name=='steps' then for y=0,15,4 do c:rect(0,y,16,4,'E'):line(0,y,15,y,'w'):line(0,y+1,15,y+1,'L') end
 elseif name:find('stone') then c:rect(0,0,16,16,'k');stone(c,0,1,9,7);stone(c,9,1,7,7);stone(c,-3,8,10,8);stone(c,7,8,9,8)
  if name=='stone_cap' then c:rect(0,0,16,3,'h'):line(0,3,15,3,'G') elseif name=='stone_base' then c:rect(0,12,16,4,'d'):line(1,12,5,12,'h') end
 elseif name=='root_h' then branch(c,0,9,15,7,5)
 elseif name=='root_v' then branch(c,8,0,7,15,5)
 else c:line(0,8,15,8,'t'):line(0,9,15,9,'n'):rect(2,4,3,12,'n'):line(2,4,2,14,'N') end
 a[#a+1]=P.anim(name,c)
end
add('construction',16,16,a,'tileset')
-- Small forest life / understory: distinct botanical silhouettes.
a={}
for _,name in ipairs({'fern','fern_tall','sorrel','bluebells','foxglove','white_flowers','bramble','acorns','leaf_fan','moss_rock','split_stone','stump','shelf_fungus','twig_pile','snail_shell','bird_nest'}) do
 local c=P.canvas(16,16);sh(c,2,12,12,3)
 if name:find('fern') then fern(c,8,14,name=='fern_tall' and 12 or 8);fern(c,4,14,6)
 elseif name=='sorrel' then for _,q in ipairs({{3,8},{8,7},{6,11}}) do c:oval(q[1],q[2],5,3,'g'):line(q[1]+2,q[2]+2,8,14,'h') end
 elseif name=='bluebells' or name=='foxglove' or name=='white_flowers' then
  for _,q in ipairs({{5,5},{10,2},{12,8}}) do c:line(q[1],q[2],q[1]-1,13,'g');c:rect(q[1]-1,q[2],3,3,name=='foxglove' and 'P' or name=='bluebells' and 'B' or 'w'):dot(q[1]-1,q[2],name=='foxglove' and 'u' or 'w') end
 elseif name=='bramble' then c:oval(1,6,13,8,'K'):oval(2,6,11,6,'h'):line(4,7,11,10,'g'):dot(5,6,'P'):dot(11,9,'p'):dot(8,8,'v')
 elseif name=='acorns' then for _,x in ipairs({3,9}) do c:oval(x,8,5,6,'n'):oval(x+1,9,3,4,'t'):rect(x,7,5,3,'N'):dot(x+2,6,'n') end
 elseif name=='leaf_fan' then for k=0,3 do c:line(8,14,2+k*4,5+k%2,'h'):line(7,12,1+k*4,5+k%2,'G') end
 elseif name=='moss_rock' or name=='split_stone' then c:oval(2,6,12,8,'K'):oval(2,5,11,7,'E'):line(5,5,10,5,'L');if name=='moss_rock' then c:oval(3,4,8,4,'h'):line(4,4,9,4,'G') else c:line(8,6,6,12,'K') end
 elseif name=='stump' then c:rect(4,6,9,7,'K'):rect(5,7,7,5,'n'):oval(3,4,11,6,'K'):oval(4,4,9,4,'t'):oval(6,5,5,2,'N'):dot(8,5,'n')
 elseif name=='shelf_fungus' then c:rect(8,2,4,12,'n');for y=4,10,4 do c:oval(2,y,9,4,'K'):line(3,y,9,y,'N'):line(3,y+1,9,y+1,'S') end
 elseif name=='twig_pile' then c:line(2,11,12,6,'K'):line(3,10,12,5,'N'):line(5,6,12,12,'n'):line(1,12,13,10,'t')
 elseif name=='snail_shell' then c:oval(4,6,8,8,'K'):oval(5,6,6,6,'t'):oval(7,7,3,3,'n'):dot(8,8,'S')
 else c:oval(2,8,12,6,'n'):oval(3,8,10,3,'t'):oval(4,7,8,3,'K'):oval(6,6,3,4,'w'):oval(9,7,3,3,'S') end
 a[#a+1]=P.anim(name,c)
end
add('understory',16,16,a)
a={}
for k=1,4 do local frames={};for f=0,1 do local c=P.canvas(16,16);cap(c,8,10,k==1 and 4 or 5,f==1)
 if k==2 then cap(c,3,12,2,f==0) elseif k==3 then fern(c,3,14,7) elseif k==4 then cap(c,12,13,2,f==0) end
 frames[#frames+1]=c:grid() end;a[#a+1]={name=({'single','cluster','fern_cluster','twin'})[k],frames=frames,dur=.6} end
add('glowcaps',16,16,a)
-- Ordinary trees remain 32px. Tall canopy pieces are explicit environment landmarks.
a={}
for v=0,3 do local c=P.canvas(32,32);sh(c,5,25,24,6)
 if v==2 then
  branch(c,16,28,13,5,5);c:line(12,6,15,28,'w');for y=8,26,5 do c:line(13,y,15,y,'k') end
  foliage(c,4,1,18,13,2);foliage(c,15,6,15,12,4)
 elseif v==3 then branch(c,16,29,15,8,8);branch(c,14,16,5,9,4);branch(c,18,15,26,4,4);c:oval(12,16,7,9,'K');cap(c,24,25,3,false)
 else branch(c,16,29,15,10,7);branch(c,15,26,6,30,4);branch(c,18,25,25,30,4)
  foliage(c,1,9,20,15,v);foliage(c,13,7,18,17,v+1);foliage(c,6,0,21,17,v+2)
  if v==1 then for x=4,25,7 do c:line(x,18,x,24+x%3,'h'):dot(x,23+x%3,'g') end end
 end;a[#a+1]=P.anim(({'oak','moss_oak','silver_birch','hollow_snag'})[v+1],c)
end
add('trees',32,32,a)
-- Compact canopy stamps interlock above the forest floor between tall-tree landmarks.
a={}
for v=0,3 do local c=P.canvas(48,48)
 foliage(c,0,14,29,29,v*3);foliage(c,20,13,28,30,v+4);foliage(c,7,0,34,32,v+7)
 if v==2 then c:line(5,37,5,45,'h'):line(37,37,37,46,'g') end
 a[#a+1]=P.anim('crown_'..v,c)
end
add('canopy',48,48,a,'landmark')
a={}
for v=0,2 do local c=P.canvas(80,112);sh(c,10,100,60,10)
 branch(c,42,103,37,39,15);branch(c,41,98,17,106,9);branch(c,44,98,66,105,8)
 branch(c,39,66,15,38,9);branch(c,42,55,65,28,8)
 for _,q in ipairs({{0,28,36,33},{39,18,40,37},{12,2,45,42},{15,31,42,32}}) do foliage(c,q[1],q[2],q[3],q[4],v+q[1]) end
 for x=8,69,10 do local y=48+(x*7)%12;c:line(x,y,x,y+10+(x+v)%8,'h'):line(x+1,y,x+1,y+7,'g') end
 if v==1 then cap(c,30,99,5,false);cap(c,56,103,3,true) end
 if v==2 then lantern(c,22,72,0);c:line(22,55,22,67,'n') end
 a[#a+1]=P.anim(({'elder','fungal','lantern'})[v+1],c)
end
add('tall_oak',80,112,a,'landmark')
-- The Hollow Oak: a vast living arch, spreading roots and a warm hollow under teal crowns.
local function hollow(f)
 local c=P.canvas(192,192);sh(c,16,168,165,21)
 for _,q in ipairs({{86,130,25,180,21},{103,138,166,181,19},{77,116,47,160,23},{115,112,139,164,21},
 {82,97,30,55,19},{113,91,161,43,17},{91,76,73,25,21},{110,74,124,18,17}}) do branch(c,table.unpack(q)) end
 branch(c,83,153,87,56,37);branch(c,111,151,105,49,33)
 c:oval(66,101,61,82,'K'):oval(70,108,52,70,'n'):oval(75,114,42,65,'K')
 c:oval(81,136,30,37,'D'):oval(85,143,24,30,'n'):oval(88,147,18,25,'D')
 c:rect(72,174,52,5,'n'):rect(77,175,42,3,'t'):rect(81,169,35,4,'N'):line(84,169,113,169,'S')
 -- Irregular bark flutes on both sides of the hollow, branching and knot whorls.
 for _,q in ipairs({{65,96,61,140},{73,90,69,111},{126,88,130,137},{118,68,121,97},{81,72,79,100},
 {53,145,38,166},{132,150,153,168},{70,150,56,170}}) do c:line(q[1],q[2],q[3],q[4],'t'):line(q[1]+2,q[2],q[3]+2,q[4],'n') end
 c:oval(61,116,9,15,'K'):oval(63,117,6,11,'N'):oval(65,119,2,7,'n')
 c:oval(121,141,10,13,'K'):oval(123,142,6,9,'N'):oval(125,144,2,5,'n')
 for _,q in ipairs({{3,45,54,45},{31,12,65,58},{80,1,65,55},{129,31,59,53},{104,47,62,46},{46,47,66,51},{7,15,53,46},{137,5,49,42}}) do foliage(c,q[1],q[2],q[3],q[4],q[1]) end
 for _,q in ipairs({{25,78,18},{47,82,12},{137,74,21},{160,65,25},{113,83,11}}) do c:line(q[1],q[2],q[1],q[2]+q[3],'h'):line(q[1]+2,q[2],q[1]+2,q[2]+q[3]-4,'g') end
 lantern(c,52,118,f);lantern(c,144,115,f);c:line(52,95,52,113,'n'):line(144,95,144,110,'n')
 cap(c,36,177,9,f==1);cap(c,150,174,8,f==0);cap(c,164,183,5,f==1);cap(c,55,185,4,f==0)
 fern(c,20,182,13);fern(c,132,185,11)
 c:oval(92,151,10,15,f==1 and 'Y' or 'o'):oval(94,153,5,10,f==1 and 'W' or 'Y')
 return c:grid()
end
add('hollow_oak',192,192,{{name='glow',frames={hollow(0),hollow(1)},dur=.65}},'landmark')
-- Woodcutter's lodge: crooked green roof, lit loft, log walls, chimney and stacked firewood.
local function lodge(f,ranger)
 local c=P.canvas(96,96);sh(c,4,82,88,12)
 c:rect(14,42,66,43,'K'):rect(16,44,62,39,'n')
 for y=45,79,6 do plank(c,14,y,66,6);c:dot(17,y+2,'S') end
 c:rect(67,9,9,35,'k');for y=10,32,6 do stone(c,67,y,9,6) end;c:rect(65,8,13,4,'E'):line(66,8,76,8,'L')
 for y=11,48 do local inset=math.floor((48-y)*.73)
  c:line(5+inset,y,89-inset,y,'K');c:line(7+inset,y,87-inset,y,y%5==0 and 'j' or 'h')
  if y%5==1 then c:line(8+inset,y,82-inset,y,'g');for x=12+inset,80-inset,11 do c:line(x,y,x+3,y,'G') end end
 end
 c:line(4,49,89,49,'K'):line(6,50,86,50,'N'):line(31,11,51,7,'t'):line(51,7,63,15,'N')
 c:rect(36,26,24,25,'K'):rect(39,29,18,18,'N'):rect(41,31,14,14,'Y'):line(47,31,47,45,'n'):line(41,37,54,37,'n')
 for _,x in ipairs({22,62}) do c:rect(x,56,12,14,'K'):rect(x+2,58,8,10,'o'):rect(x+2,58,3,9,'Y'):line(x+5,57,x+5,68,'n'):line(x+1,63,x+10,63,'n') end
 c:rect(40,59,18,26,'K');plank(c,42,61,14,24);c:line(44,65,52,79,'t'):dot(52,74,'o')
 c:rect(34,84,29,3,'E'):line(34,84,62,84,'L'):rect(31,88,35,3,'n')
 lantern(c,82,62,f)
 for _,q in ipairs({{9,79},{17,80},{12,73}}) do c:oval(q[1]-5,q[2]-4,10,9,'K'):oval(q[1]-4,q[2]-3,8,6,'t'):oval(q[1]-2,q[2]-2,4,3,'N') end
 fern(c,75,87,8);cap(c,25,88,4,f==1)
 if ranger then
  -- The ranger branch shares the timber craft, but has a weathered slate roof,
  -- a trail emblem, stone footings, shutters and a mossy north-facing eave.
  for y=12,47 do for x=7,87 do
   local ch=c.p[y] and c.p[y][x]
   if ch=='h' then c:dot(x,y,'b') elseif ch=='j' then c:dot(x,y,'i')
   elseif ch=='g' then c:dot(x,y,'B') elseif ch=='G' then c:dot(x,y,'E') end
  end end
  for _,x in ipairs({17,73}) do c:rect(x,52,5,29,'K'):rect(x+1,53,3,27,'N'):line(x+1,53,x+1,78,'t') end
  for _,x in ipairs({21,61}) do c:rect(x-3,57,3,14,'h'):rect(x+13,57,3,14,'h'):line(x-3,59,x-1,59,'g') end
  for x=17,74,10 do stone(c,x,80,10,5) end
  c:rect(38,52,24,6,'K'):rect(39,53,22,4,'n'):line(41,54,47,54,'t')
  -- Gold arrow and hanging green pennant identify the trail-keepers at 1x.
  c:line(51,54,58,54,'Y'):line(56,53,58,54,'Y'):line(56,55,58,54,'o')
  c:rect(25,52,9,20,'K'):rect(26,53,7,17,'h'):line(27,54,27,67,'g')
  c:line(29,56,29,65,'Y'):line(29,57,32,60,'Y'):line(29,61,31,63,'o')
  for _,q in ipairs({{15,44},{19,45},{23,43},{69,46},{74,45},{78,47}}) do
   c:line(q[1],q[2],q[1]+4,q[2],'g'):line(q[1]+1,q[2]+1,q[1]+3,q[2]+1,'h')
  end
 end
 return c:grid()
end
add('woodcutter_lodge',96,96,{{name='lit',frames={lodge(0),lodge(1)},dur=.7}},'building')
add('ranger_lodge',96,96,{{name='lit',frames={lodge(0,true),lodge(1,true)},dur=.7}},'building')
-- A broad acorn captain, with a leaf mantle and separate seed shield.
-- Fixed actor palette, two walk poses, top-left highlights, no enlarged 16px art.
local captain={}
for f=0,1 do
 local c=P.canvas(32,32);local y=f
 c:line(10-f,29,14-f,29,'K'):line(20+f,29,25+f,29,'K')
 c:rect(11-f,26,4,3,'n'):rect(20+f,26,4,3,'n')
 c:oval(5,8+y,23,20,'K'):oval(6,9+y,21,17,'h')
 c:oval(10,9+y,16,17,'n'):oval(11,9+y,13,14,'N'):line(13,12+y,13,20+y,'t')
 c:oval(7,4+y,21,10,'K'):oval(8,5+y,19,7,'n'):line(10,6+y,22,6+y,'t')
 for x=11,23,4 do c:dot(x,8+y,'N'):dot(x+1,10+y,'t') end
 c:line(17,5+y,18,1+y,'K'):line(18,4+y,22,2+y,'g'):dot(21,1+y,'G')
 c:line(17,14+y,20,15+y,'K'):line(23,15+y,25,14+y,'K')
 c:dot(19,16+y,'W'):dot(24,16+y,'W'):line(20,21+y,23,21+y,'K')
 c:oval(2,16-y,11,13,'K'):oval(3,17-y,9,10,'n'):oval(4,17-y,7,8,'N')
 c:line(7,18-y,7,24-y,'o'):line(5,21-y,9,21-y,'Y')
 c:line(27,17+y,29,25+y,'K'):line(27,17+y,28,23+y,'N')
 captain[#captain+1]=c:grid()
end
add('briar_captain',32,32,{{name='walk',frames=captain,dur=.24}},'enemy',true)
-- Root vault: empty arch plus separate repeatable rune barrier tile.
local c=P.canvas(96,96);sh(c,4,84,88,10)
for _,q in ipairs({{14,87,28,24,16},{82,87,70,24,16},{26,33,48,17,14},{69,33,48,17,14}}) do branch(c,table.unpack(q)) end
for y=39,78,10 do stone(c,22,y,13,10);stone(c,62,y,13,10) end
for _,q in ipairs({{31,29,13,13},{43,24,13,13},{55,29,13,13}}) do stone(c,table.unpack(q)) end
c:line(27,80,69,80,'L'):rect(25,81,47,4,'E'):rect(28,86,41,4,'k')
foliage(c,9,8,35,25,3);foliage(c,52,5,37,29,7);fern(c,12,86,12);cap(c,81,85,5,true)
for _,x in ipairs({29,68}) do c:line(x,47,x,56,'c'):line(x-2,50,x+2,53,'c') end
one('root_vault',c,'landmark')
a={};for _,state in ipairs({'closed','open'}) do local c=P.canvas(16,16)
 if state=='closed' then for x=1,13,4 do branch(c,x,15,x+1,0,3) end;c:line(3,8,12,8,'B'):line(8,3,8,12,'c'):dot(8,7,'W') else c:rect(0,13,3,3,'n'):rect(13,12,3,4,'n') end
 a[#a+1]=P.anim(state,c) end;add('root_barrier',16,16,a,'tileset')
-- Lych gate is landscape: two old trees holding up a roof over a generous opening.
c=P.canvas(128,112);sh(c,7,101,115,10)
branch(c,22,102,28,32,17);branch(c,106,102,99,28,17);branch(c,24,75,8,57,9);branch(c,100,69,119,51,8)
for y=13,48 do local inset=math.floor((48-y)*1.1);c:line(2+inset,y,125-inset,y,'K'):line(4+inset,y,122-inset,y,y%5==0 and 'k' or 'E');if y%5==1 then c:line(5+inset,y,118-inset,y,'L') end end
c:rect(3,48,122,5,'n'):line(5,48,121,48,'N'):rect(27,54,75,5,'n')
foliage(c,0,32,28,25,3);foliage(c,99,30,29,26,7);lantern(c,32,68,0);lantern(c,96,68,0)
for _,x in ipairs({17,104}) do fern(c,x,106,10) end
one('lych_gate',c,'landmark')
-- Smaller navigational landmarks and supporting timber camp kit.
a={};for _,state in ipairs({'unlit','lit'}) do local frames={}
 for f=0,(state=='lit' and 1 or 0) do local c=P.canvas(32,32);sh(c,4,27,25,4)
 branch(c,16,28,15,11,11);branch(c,14,17,7,10,5);branch(c,18,18,24,9,5)
 c:oval(7,6,19,9,'K'):oval(8,6,17,6,'E'):line(10,6,22,6,'L')
 if state=='lit' then c:oval(12,1,8,10,'B'):oval(13+f,2,5,7,'c'):line(15,3,15,7,'W') else c:rect(12,8,8,3,'k') end
 fern(c,6,29,6);frames[#frames+1]=c:grid() end;a[#a+1]={name=state,frames=frames,dur=.3} end
add('beacon',32,32,a)
a={};for f=0,1 do local c=P.canvas(32,32);sh(c,3,27,26,4);stone(c,7,7,18,22);stone(c,9,3,14,6)
 c:line(15,9,15,21,'c'):line(15,10,20,14,'c'):line(20,14,15,18,'c'):dot(15,14,f==1 and 'W' or 'B')
 fern(c,5,29,8);a[#a+1]=c:grid() end;add('waystone',32,32,{{name='glow',frames=a,dur=.65}})
a={};for _,state in ipairs({'closed','open'}) do local c=P.canvas(32,32);sh(c,4,26,24,5)
 plank(c,5,16,23,12);c:rect(10,17,3,10,'o'):rect(22,17,3,10,'o')
 if state=='closed' then c:oval(5,9,23,13,'K'):oval(6,10,21,10,'n'):line(8,11,23,11,'t'):rect(15,17,4,5,'Y')
 else plank(c,5,5,23,10);c:rect(7,16,19,4,'K'):line(9,17,23,17,'Y') end
 fern(c,4,28,6);a[#a+1]=P.anim(state,c) end;add('root_chest',32,32,a)
for _,name in ipairs({'log_stack','sawhorse','axe_block','supply_cart','canvas_tent','trail_sign','hanging_lantern','fallen_log','root_arch','ruin_column','offering_table','rope_coil'}) do
 local c=P.canvas(32,32);sh(c,2,26,28,5)
 if name=='log_stack' then for _,q in ipairs({{7,23},{17,23},{24,23},{11,16},{21,16},{16,9}}) do c:rect(q[1]-4,q[2]-3,9,6,'n'):oval(q[1]-4,q[2]-4,9,9,'K'):oval(q[1]-3,q[2]-3,7,7,'t'):oval(q[1]-1,q[2]-1,3,3,'N') end
 elseif name=='sawhorse' then branch(c,8,15,4,29,4);branch(c,8,15,12,29,4);branch(c,23,15,19,29,4);branch(c,23,15,27,29,4);plank(c,2,12,28,5);c:line(7,7,25,10,'w'):line(8,8,24,11,'E'):rect(4,6,4,4,'n')
 elseif name=='axe_block' then branch(c,15,28,15,15,18);c:oval(6,11,19,8,'t'):oval(10,13,11,4,'N'):line(15,16,22,3,'K'):line(16,16,23,3,'t'):rect(15,3,8,6,'E'):line(14,4,14,8,'w')
 elseif name=='supply_cart' then plank(c,3,10,23,14);c:line(24,19,30,25,'N');for _,x in ipairs({7,23}) do c:oval(x-4,21,9,9,'K'):oval(x-3,22,7,7,'N'):dot(x,25,'t') end;c:oval(6,4,11,14,'t'):rect(9,3,5,3,'n'):rect(18,7,6,12,'E')
 elseif name=='canvas_tent' then for y=5,27 do local d=math.floor((y-5)*.6);c:line(16-d,y,16+d,y,'K');if d>1 then c:line(17-d,y,15+d,y,'N'):line(17-d,y,16,y,'S') end end;c:line(16,8,16,27,'n'):line(16,13,23,26,'K'):line(16,26,23,26,'K')
 elseif name=='trail_sign' then branch(c,16,29,16,5,4);plank(c,4,5,25,8);c:line(10,9,23,9,'t'):line(21,7,24,9,'t'):line(21,11,24,9,'t');fern(c,10,29,7)
 elseif name=='hanging_lantern' then branch(c,7,29,7,5,4);branch(c,7,6,23,6,3);lantern(c,22,13,0)
 elseif name=='fallen_log' then branch(c,3,24,27,17,13);c:oval(1,18,9,12,'K'):oval(2,19,7,9,'t'):oval(4,21,3,5,'n');cap(c,20,13,4,false);fern(c,26,27,8)
 elseif name=='root_arch' then branch(c,3,28,10,11,7);branch(c,10,11,24,9,7);branch(c,24,9,29,28,7);c:line(10,10,21,9,'h');fern(c,5,28,6)
 elseif name=='ruin_column' then for y=8,23,5 do stone(c,10,y,13,5) end;stone(c,7,25,19,4);stone(c,7,4,19,5);c:line(18,11,15,16,'k');fern(c,7,29,11)
 elseif name=='offering_table' then branch(c,7,28,7,17,4);branch(c,24,28,24,17,4);plank(c,3,14,27,5);c:oval(11,8,12,7,'K'):oval(12,8,10,5,'L'):dot(16,8,'o'):dot(20,9,'P')
 else c:oval(5,17,22,12,'n'):oval(7,18,18,9,'t'):oval(10,20,12,5,'n'):oval(12,21,8,3,'t'):line(24,24,29,28,'t') end
 one(name,c)
end
-- Three woodland critters with readable independent poses, two-frame idle and walk.
for _,species in ipairs({'squirrel','owl','hedgehog'}) do local anims={}
 for _,action in ipairs({'idle','walk'}) do local frames={}
  for f=0,1 do local c=P.canvas(16,16);sh(c,2,13,12,2);local bob=action=='walk' and f or 0
   if species=='squirrel' then c:oval(1,3+bob,7,10,'K'):oval(2,3+bob,5,8,'N'):oval(3,5+bob,2,4,'t'):oval(5,7+bob,8,7,'n'):oval(8,4+bob,6,7,'K'):oval(9,5+bob,5,5,'t'):rect(10,2+bob,2,4,'N'):dot(12,6+bob,action=='idle' and f==1 and 'n' or 'K'):dot(14,8+bob,'K')
   elseif species=='owl' then c:oval(3,3+bob,11,11,'K'):oval(4,4+bob,9,9,'N'):rect(4,2+bob,3,4,'N'):rect(11,2+bob,3,4,'n'):oval(5,5+bob,4,5,'S'):oval(9,5+bob,4,5,'t'):dot(7,7+bob,action=='idle' and f==1 and 'N' or 'K'):dot(11,7+bob,'K'):dot(9,10+bob,'o')
   else c:oval(1,5+bob,12,9,'K'):oval(2,5+bob,10,7,'n');for x=3,10,3 do c:line(x,6+bob,x+1,8+bob,'N') end;c:oval(9,9+bob,6,4,'t'):dot(12,10+bob,'K'):dot(15,12+bob,'K') end
   c:line(6-f,14,8-f,14,'n'):line(11+f,14,13+f,14,'n');frames[#frames+1]=c:grid()
  end;anims[#anims+1]={name=action,frames=frames,dur=action=='walk' and .18 or .8}
 end;add(species,16,16,anims,'critter',true)
end
-- Ambient animation sheets. FX have no ground shadows.
a={};for _,name in ipairs({'fireflies','spores','falling_leaf','water_glint'}) do local frames={}
 for f=0,3 do local c=P.canvas(16,16)
  if name=='fireflies' then for _,q in ipairs({{4,5},{11,9}}) do local x=q[1]+(f%2);local y=q[2]+math.floor(f/2);c:dot(x,y,f%2==0 and 'Y' or 'o');if f==1 then c:dot(x,y-1,'A'):dot(x+1,y,'A') end end
  elseif name=='spores' then c:dot(4+f,11-f*2,'u'):dot(11-f,14-f*2,'P')
  elseif name=='falling_leaf' then c:line(4+f,3+f*2,7+f,4+f*2,'N'):dot(5+f,3+f*2,'t')
  else c:line(5-f,8,10+f,8,'c'):dot(8,6+f%2,'w') end
  frames[#frames+1]=c:grid()
 end;a[#a+1]={name=name,frames=frames,dur=.22}
end
add('ambient',16,16,a,'fx')
-- Mirror Spring: a landmark water source, with a little carved leaf over its spout.
a={};for f=0,1 do local c=P.canvas(64,80);sh(c,5,67,55,10)
 for y=19,53,8 do stone(c,18,y,28,8) end
 stone(c,15,16,34,7);stone(c,21,10,22,7)
 c:oval(25,24,15,19,'k'):oval(27,25,11,15,'L'):line(32,27,32,37,'h'):line(32,29,28,32,'h'):line(32,33,36,30,'h')
 c:rect(28,43,9,8,'K'):rect(30,44,5,6,'B')
 for y=48,64 do c:line(30,y,34,y,'c');if (y+f*3)%7<3 then c:line(31,y,32,y,'w') end end
 c:oval(5,59,54,18,'K'):oval(6,58,51,16,'E'):oval(10,59,43,12,'b'):line(13,60,45,60,'L')
 c:line(24-f*3,66,40+f*3,66,'c'):line(20+f,70,44-f,70,'B')
 fern(c,12,66,13);fern(c,51,68,10);foliage(c,10,0,27,18,3);cap(c,53,73,4,f==1)
 a[#a+1]=c:grid()
end;add('mirror_spring',64,80,{{name='flow',frames=a,dur=.5}},'landmark')
-- Creature production art only. Archetypes/telegraphs are proposed, not gameplay code.
for _,species in ipairs({'briarling','acorn_hopper','lantern_moth'}) do local frames={}
 for f=0,1 do local c=P.canvas(16,16);local y=f
  if species=='briarling' then
   sh(c,2,13,12,2);c:oval(3,4+y,11,9,'K'):oval(4,5+y,9,7,'g')
   c:line(7,5+y,4,1+y,'K'):line(8,5+y,11,1+y,'K'):line(5,2+y,7,4+y,'G'):line(10,2+y,8,4+y,'G')
   c:rect(7,7+y,2,3,'K'):dot(8,7+y,'W'):rect(11,7+y,2,3,'K'):dot(12,7+y,'W')
   c:line(7,6+y,9,7+y,'h'):dot(11,11+y,'n'):line(4,10+y,1,12,'h'):line(13,11+y,15,10,'g')
   c:line(5-f,14,7-f,14,'n'):line(10+f,14,12+f,14,'n')
  elseif species=='acorn_hopper' then
   sh(c,2,13,12,2);c:oval(4,5+y,10,9,'K'):oval(5,6+y,8,7,'o'):oval(5,6+y,4,6,'t')
   c:oval(2,2+y,13,7,'K'):oval(3,2+y,11,5,'n'):line(4,3+y,11,3+y,'N'):line(8,3+y,9,0+y,'n')
   c:dot(9,9+y,'K'):dot(12,9+y,'K'):dot(13,11+y,'S'):line(4-f,14,7-f,14,'n'):line(10+f,14,13+f,14,'n')
  else
   c:oval(1,2+f,7,8-f*3,'K'):oval(2,2+f,5,6-f*2,'u'):oval(9,2+f,6,8-f*3,'K'):oval(9,2+f,5,6-f*2,'P')
   c:line(7,3,6,1,'K'):line(9,3,11,1,'K'):oval(6,3,5,9,'K'):rect(7,4,3,6,'o'):dot(8,4,'Y'):dot(8,9,f==1 and 'W' or 'Y')
  end;frames[#frames+1]=c:grid()
 end;add(species,16,16,{{name='walk',frames=frames,dur=species=='lantern_moth' and .12 or .2}},'enemy',true)
end
-- Mobile Hollow Oak boss avatar, separate from the monumental stationary tree scenery.
a={};for f=0,1 do local c=P.canvas(32,32);sh(c,3,27,26,4)
 branch(c,11,27,10,12+f,8);branch(c,22,27,21,12+f,8)
 c:oval(6,8+f,22,20,'K'):oval(7,8+f,20,17,'n'):oval(8,9+f,14,14,'N')
 branch(c,8,11+f,3,6,4);branch(c,23,11+f,29,4,4);c:line(4,6,3,1,'n'):line(26,7,30,8,'n')
 c:rect(11,12+f,5,5,'K'):rect(21,12+f,4,5,'K'):dot(14,13+f,'c'):dot(23,13+f,'c')
 c:line(10,11+f,16,13+f,'n'):line(20,13+f,25,11+f,'n'):oval(15,19+f,6,4,'K'):dot(17,21+f,'t')
 c:line(9,22,10,26,'t'):line(24,20,24,25,'n'):line(8-f,29,13-f,29,'n'):line(20+f,29,26+f,29,'n')
 c:rect(11,6,14,4,'K'):rect(12,6,12,3,'o'):rect(12,3,3,5,'Y'):rect(17,1,3,7,'Y'):rect(22,3,3,5,'o'):dot(18,2,'W')
 a[#a+1]=c:grid()
end;add('hollow_oak_boss',32,32,{{name='walk',frames=a,dur=.3}},'boss',true)
-- Woodcutter guide, with apron, rolled sleeves and an amber lantern.
a={};for _,action in ipairs({'idle','talk'}) do local frames={}
 for f=0,1 do local c=P.canvas(16,16);sh(c,2,13,12,2)
  c:rect(5,8,8,6,'K'):rect(6,9,6,4,'h'):rect(7,10,4,4,'N'):rect(3,9,3,3,'S'):rect(12,9,3,3,'S')
  c:oval(4,1,10,9,'K'):oval(5,2,8,7,'S'):rect(5,1,8,3,'n'):rect(4,3,3,3,'N')
  c:dot(9,5,action=='idle' and f==1 and 'N' or 'K'):dot(12,5,'K'):rect(8,7,5,2,'N')
  if action=='talk' then c:dot(11,7,f==0 and 'K' or 'S') end
  c:rect(5,14,3,2,'n'):rect(10,14,3,2,'n'):rect(1,11,4,4,'K'):rect(2,12,2,2,'Y')
  frames[#frames+1]=c:grid()
 end;a[#a+1]={name=action,frames=frames,dur=action=='talk' and .12 or .85}
end;add('woodcutter',16,16,a,'npc',true)
-- Small readable quest objects, using the established actor palette.
local tools={}
for _,name in ipairs({'rope','stone','knife'}) do
 local c=P.canvas(16,16);sh(c,2,12,12,3)
 if name=='rope' then
  c:oval(2,4,12,9,'K'):oval(3,5,10,7,'t'):oval(5,6,6,4,'n'):oval(6,7,4,2,'K'):line(11,10,14,13,'t')
 elseif name=='stone' then
  c:rect(3,5,10,8,'K'):rect(4,6,8,6,'E'):line(4,6,10,6,'w'):line(5,7,8,7,'L'):line(5,12,12,12,'k')
 else
  c:line(3,13,12,4,'K'):line(4,13,13,4,'K'):line(7,9,12,4,'w'):line(8,9,13,4,'L'):line(4,12,6,10,'N'):dot(5,11,'o')
 end
 tools[#tools+1]=P.anim(name,c)
end
add('lost_tools',16,16,tools,'prop',true)
local lights={}
for _,state in ipairs({'unlit','lit'}) do
 local frames={}
 for f=0,1 do local c=P.canvas(32,32);sh(c,5,27,22,4)
  branch(c,8,29,8,5,4);c:line(8,5,24,5,'N'):line(9,4,23,4,'t')
  c:line(22,6,22,11,'K'):rect(16,11,12,15,'K'):rect(18,13,8,10,state=='lit' and 'o' or 'b')
  c:line(17,11,27,11,'N'):line(17,25,27,25,'N')
  if state=='lit' then c:rect(20+f,15,3,7,'Y'):dot(21+f,16,'W') end
  fern(c,4,28,6);frames[#frames+1]=c:grid()
 end
 lights[#lights+1]={name=state,frames=state=='lit' and frames or {frames[1]},dur=.6}
end
add('spring_lantern',32,32,lights)
return out
