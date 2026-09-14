-- Arcana: optional spell artwork only. No weapon definitions or combat hooks.
-- Emission faces right; large effects keep their centres open for actor readability.
local px = dofile(ROOT..'/art/world/pixel_brush.lua')
local defs = {}
local function add(name,w,h,tag,frames,dur,loop)
  defs[#defs+1]={name='arc_'..name,kind='fx',w=w,h=h,
    anims={{name=tag,frames=frames,dur=dur,loop=loop}}}
end
local function star(c,x,y,r,color)
  c:line(x-r,y,x+r,y,color):line(x,y-r,x,y+r,color):dot(x,y,'W')
end
local function polar(r,a)
  return math.floor(15.5+r*math.cos(a)+.5),math.floor(15.5+r*math.sin(a)+.5)
end

-- A quiet, hollow seal: four orbiting diamond runes, no solid screen-covering disc.
local seals={}
for f=0,3 do
  local g=ring(blank(32,32),15.5,15.5,10.6,11.6,'b')
  g=ring(g,15.5,15.5,9.8,10.6,'c')
  g=ring(g,15.5,15.5,7.7,8.3,'B')
  local c=px.canvas(32,32)
  for i=0,3 do
    local x,y=polar(12.6,i*math.pi/2+f*math.pi/8)
    c:line(x,y-2,x+2,y,'c'):line(x+2,y,x,y+2,'B')
    c:line(x,y+2,x-2,y,'B'):line(x-2,y,x,y-2,'c'):dot(x,y,'W')
  end
  seals[#seals+1]=overlay(g,c:grid())
end
add('rune_circle',32,32,'idle',seals,.12,true)

local frost,ember,leaves={},{},{}
for f=0,3 do
  local c=px.canvas(32,32)
  local r=4+f*3
  for i=0,5 do
    local a=i*math.pi/3-math.pi/2
    local x,y=polar(r,a)
    local ix,iy=polar(math.max(2,r-5),a)
    c:line(ix,iy,x,y,'B'):line(ix-1,iy,x-1,y,'c')
    c:line(x,y,x-2,y+1,'w'):line(x,y,x+1,y+2,'c'):dot(x,y,'W')
  end
  if f==0 then star(c,15,15,3,'W') end
  frost[#frost+1]=c:grid()
  c=px.canvas(32,32)
  for i=0,5 do
    local x,y=polar(3+f*3,i*math.pi/3+f*.12)
    local size=({5,4,3,1})[f+1]
    c:oval(x-size//2,y-size//2,size,size,'R')
    c:line(x,y-size//2-1,x,y,'o'):dot(x,y,'Y')
  end
  if f<2 then star(c,15,15,3-f,'W') end
  ember[#ember+1]=c:grid()
  c=px.canvas(32,32)
  for i=0,3 do
    local x,y=polar(4+f*3,i*math.pi/2+f*.35)
    c:line(x-2,y+1,x+1,y-2,'h'):line(x-2,y,x,y-2,'G')
    c:line(x-1,y+1,x+1,y-1,'g'):dot(x,y-1,'Y')
  end
  if f<3 then star(c,15,15,3-f,'c') end
  leaves[#leaves+1]=c:grid()
end
add('frost_bloom',32,32,'burst',frost,.08,false)
add('ember_burst',32,32,'burst',ember,.08,false)
add('leaf_blessing',32,32,'burst',leaves,.08,false)

local comet,crescent,glints={},{},{}
for f=0,3 do
  local c=px.canvas(16,16)
  c:line(2,5+f%2,9,6,'b'):line(1,9-f%2,8,8,'B')
  c:line(4,11,9,9,'c'):oval(7,4,7,8,'b'):oval(8,5,5,6,'B')
  c:line(9,6,11,6,'W'):line(10,7,12,7,'c'):line(9,8,11,9,'c')
  c:dot(3+f%2,7,'c'):dot(6,3+f%2,'B')
  comet[#comet+1]=c:grid()
  c=px.canvas(16,16)
  c:oval(4,2,10,12,'b'):oval(5,2,8,11,'c'):oval(5,3,6,8,'W')
  c:oval(2,1,8,10,'.'):dot(4+f%2,12,'B'):dot(2,9-f%2,'c')
  crescent[#crescent+1]=c:grid()
  c=px.canvas(16,16)
  star(c,5,5,({1,2,1,0})[f+1],'c')
  star(c,11,10,({0,1,2,1})[f+1],'Y')
  c:dot(3,12-f%2,'B')
  glints[#glints+1]=c:grid()
end
add('comet',16,16,'fly',comet,.08,true)
add('crescent',16,16,'fly',crescent,.08,true)
add('spell_glint',16,16,'idle',glints,.18,true)
return defs
