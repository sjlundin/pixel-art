-- Meadow assembly art pass. Large pieces are architectural/canopy stamps, not actors.
-- Local landscape ramps soften the extreme contrast of the original ground; sprite actors keep their palette.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local C={G='72aa58',g='56884c',h='315c45',i='213f39',j='426e47',l='8dbd66',t='cfb27c',s='b39566',B='368f9a',b='246877',c='75c6bd',E='67796f',L='93a28a',w='c9cfaa'}
local out={}
local function def(name,w,h,anims) out[#out+1]={name=name,kind='landmark',w=w,h=h,colors=C,anims=anims} end
local a={}
for k=0,3 do local c=P.canvas(16,16,'G');if k>0 then c:line(3,6,4,6,'g'):dot(10,12,'l') end;if k>1 then c:dot(11,4,'g'):dot(12,3,'g') end;a[#a+1]=P.anim('grass'..k,c) end
local c=P.canvas(16,16,'t');for y=2,14,4 do c:line(0,y,15,y,'s'):line(0,y+1,15,y+1,'t') end;c:dot(4,7,'s'):dot(11,12,'s');a[#a+1]=P.anim('earth',c)
c=P.canvas(16,16,'b');c:line(2,4,5,4,'B'):line(10,11,13,11,'B');a[#a+1]=P.anim('deep',c)
c=P.canvas(16,16,'B');c:line(2,6,5,6,'c'):line(11,12,13,12,'c');a[#a+1]=P.anim('shallow',c)
c=P.canvas(16,16,'h');c:dot(3,8,'j'):dot(11,3,'j');a[#a+1]=P.anim('forest',c)
c=P.canvas(16,16,'L');c:line(0,7,15,7,'E'):line(7,0,7,6,'E'):line(3,8,3,15,'E'):dot(1,1,'w');a[#a+1]=P.anim('paving',c)
def('mw_ground',16,16,a)
for _,an in ipairs(a) do
 if an.name=='deep' or an.name=='shallow' then
  local base=an.name=='deep' and 'b' or 'B';local shine=an.name=='deep' and 'B' or 'c'
  local ripple=P.canvas(16,16,base);ripple:line(4,5,7,5,shine):line(9,12,12,12,shine)
  an.frames[2]=ripple:grid();an.dur=.5
 end
end
local function crown(c,cx,cy,rx,ry,variant)
 local dark,mid,light,shine='i','h','j','g'
 if variant==1 then dark,mid,light,shine='h','j','g','l' end
 if variant==2 then dark,mid,light,shine='v','P','p','S' end
 c:oval(cx-rx,cy-ry,rx*2,ry*2,dark):oval(cx-rx+1,cy-ry+1,rx*2-2,ry*2-3,mid):oval(cx-rx+2,cy-ry+1,rx*2-6,ry*2-6,light)
 for y=cy-ry+2,cy+ry-3 do for x=cx-rx+2,cx+rx-3 do
  if c.p[y] and c.p[y][x]==light and (x*13+y*7)%23<2 then c:line(x,y,x+1,y,shine) end
 end end
end
local trees={}
for variant=0,2 do
 c=P.canvas(48,48);c:oval(8,38,32,8,'a'):rect(21,20,7,25,'n'):line(22,24,22,43,'N'):line(23,39,16,45,'n'):line(26,39,32,45,'n')
 for _,q in ipairs({{14,25,12,10},{32,25,13,11},{23,13,15,12},{11,17,10,9},{31,13,11,9},{22,23,12,9}}) do crown(c,q[1],q[2],q[3],q[4],variant) end
 trees[#trees+1]=P.anim(({'shade','oak','blossom'})[variant+1],c)
end
def('mw_canopy',48,48,trees)
-- Village architecture: slate/red tile roofs, timber frames, flowerboxes and chimneys.
local houses={}
for v=0,3 do
 c=P.canvas(64,64);c:oval(5,54,55,9,'a'):rect(9,28,47,31,'K'):rect(10,29,44,27,'S'):rect(49,29,5,27,'N')
 c:rect(11,40,42,3,'n'):rect(12,29,3,27,'n'):rect(46,29,3,27,'n'):line(15,44,24,53,'N'):line(45,44,36,53,'N')
 local roof,shadow,light=v%2==0 and 'R' or 'B',v%2==0 and 'r' or 'b',v%2==0 and 'p' or 'c'
 for y=7,30 do local inset=math.floor((30-y)*.65);c:line(3+inset,y,59-inset,y,'K');c:line(4+inset,y,57-inset,y,roof);if y%4==0 then c:line(5+inset,y,56-inset,y,shadow) end;for x=5+inset,55-inset,8 do if y%4==1 then c:line(x,y,x+2,y,light) end end end
 c:rect(2,30,59,3,'n'):line(3,30,60,30,'t'):rect(43,6,6,13,'E'):rect(42,5,8,3,'w')
 for _,x in ipairs({17,38}) do c:rect(x,35,9,10,'n'):rect(x+1,36,7,7,'b'):rect(x+2,37,3,5,'Y'):line(x+4,36,x+4,43,'n'):line(x+1,40,x+7,40,'n'):rect(x-1,45,11,3,'n'):line(x,44,x+8,44,'g'):dot(x+2,43,'p'):dot(x+6,43,'Y') end
 c:rect(27,43,10,15,'n'):rect(28,44,7,12,'N'):dot(33,51,'o'):rect(25,57,14,3,'L'):line(25,57,38,57,'w')
 if v==2 then c:rect(11,47,14,7,'B'):line(11,47,24,47,'c') end
 if v==3 then c:rect(38,48,14,6,'g'):dot(41,49,'o'):dot(47,49,'R') end
 houses[#houses+1]=P.anim('house'..v,c)
end
def('mw_houses',64,64,houses)
-- Long cloister fills out the castle ensemble behind the defensive wall.
c=P.canvas(128,64);c:rect(3,20,122,41,'k'):rect(4,21,119,37,'L')
for y=23,56,5 do c:line(4,y,122,y,'E') end
for y=2,22 do local inset=math.floor((22-y)*.8);c:line(inset,y,127-inset,y,'b'):line(inset+1,y,123-inset,y,y%4==0 and 'b' or 'B') end
c:line(0,22,127,22,'w')
for x=10,118,16 do c:rect(x,30,9,22,'E'):oval(x,26,9,13,'E'):rect(x+2,31,5,18,'b'):oval(x+2,28,5,8,'b'):line(x+4,30,x+4,49,'o'):line(x+2,39,x+6,39,'o'):rect(x-3,53,15,4,'w') end
def('mw_cloister',128,64,{P.anim('idle',c)})
-- Assemble a genuine architectural ensemble, preserving the source pixels of each masonry component.
local palace=P.canvas(416,176)
local function paste(g,x0,y0)
 local yy=0;for row in g:gmatch('[^\n]+') do for xx=1,#row do local p=row:sub(xx,xx);if p~='.' then palace:dot(x0+xx-1,y0+yy,p) end end;yy=yy+1 end
end
local parts={};for _,d in ipairs(dofile('C:/dev/pixel-art/art/98_castle.lua')) do parts[d.name]=d.anims[1].frames[1] end
paste(c:grid(),8,100);paste(c:grid(),280,100)
paste(parts.castle_spire,100,5);paste(parts.castle_spire,284,5)
paste(parts.castle_tower,116,94);paste(parts.castle_tower,268,94)
paste(parts.castle_keep,136,44)
def('mw_palace',416,176,{P.anim('idle',palace)})
-- Native palette variants of existing autotiles keep the live renderer and still renderer aligned.
local wanted={tiles=true,tiles_village=true,tiles_pond=true,tiles_cliff=true,tiles_farm=true,tiles_stair=true,tiles_desert=true,water=true}
for _,file in ipairs({'70_tiles.lua','71_tiles_wave2.lua','90_village_tiles.lua','97_terrain_cliff.lua','98_castle.lua','99_flora_farm.lua'}) do
 for _,d in ipairs(dofile('C:/dev/pixel-art/art/'..file)) do
  if wanted[d.name] then wanted[d.name]=nil;d.name='mw_'..d.name;d.colors=C;out[#out+1]=d end
 end
end
return out
