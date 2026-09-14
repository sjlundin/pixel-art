-- Arcana menu/dialogue kit. All decoration remains within the 4px nine-slice border.
local px=dofile(ROOT..'/art/world/pixel_brush.lua')
local defs={}
local function sheet(name,w,h,anims)
  defs[#defs+1]={name='arc_ui_'..name,kind='ui',w=w,h=h,anims=anims}
end
local function panel(accent,shade)
  local c=px.canvas(24,24)
  c:rect(2,0,20,24,'K'):rect(0,2,24,20,'K')
  c:rect(2,1,20,22,shade):rect(1,2,22,20,shade)
  c:line(3,1,20,1,'W'):line(1,3,1,20,'W')
  c:rect(3,3,18,18,'K'):rect(4,4,16,16,'b')
  c:line(4,2,19,2,accent):line(2,4,2,19,accent)
  c:line(4,21,19,21,shade):line(21,4,21,19,shade)
  for _,p in ipairs({{2,2},{21,2},{2,21},{21,21}}) do c:dot(p[1],p[2],accent) end
  return c:grid()
end
sheet('panel',24,24,{px.anim('normal',panel('c','B')),px.anim('selected',panel('Y','o')),
  px.anim('quiet',panel('w','E'))})

-- Six readable silhouettes, also usable as shop/book tabs. No letters baked into icons.
local icons={}
local c=px.canvas(16,16)
c:rect(3,3,9,10,'b'):rect(3,3,2,10,'B'):rect(5,3,7,1,'c')
c:rect(5,12,8,1,'w'):rect(5,11,7,1,'W'):line(8,5,8,9,'Y')
c:line(6,7,10,7,'Y'):dot(8,7,'W'):rect(10,11,1,3,'R')
icons[#icons+1]=px.anim('tome',outline(c:grid()))
c=px.canvas(16,16)
c:rect(6,2,4,2,'o'):rect(7,4,2,3,'w'):oval(3,6,10,8,'B')
c:oval(4,7,8,6,'c'):rect(5,7,2,2,'W'):rect(5,11,6,2,'b')
icons[#icons+1]=px.anim('flask',outline(c:grid()))
c=px.canvas(16,16)
c:line(3,12,10,5,'N'):line(4,12,11,5,'o'):line(10,2,10,8,'c')
c:line(7,5,13,5,'c'):dot(10,5,'W'):dot(4,4,'Y')
icons[#icons+1]=px.anim('wand',outline(c:grid()))
c=px.canvas(16,16)
c:line(4,9,9,4,'G'):line(4,10,10,4,'G'):line(5,11,11,5,'g')
c:line(4,12,11,5,'Y'):line(6,8,6,5,'g'):line(8,9,11,9,'h')
icons[#icons+1]=px.anim('leaf',outline(c:grid()))
c=px.canvas(16,16)
c:line(7,2,7,13,'c'):line(2,5,12,10,'c'):line(2,10,12,5,'c')
c:line(5,3,7,5,'w'):line(9,3,7,5,'w'):dot(7,7,'W')
icons[#icons+1]=px.anim('frost',outline(c:grid()))
c=px.canvas(16,16)
c:oval(4,6,8,7,'R'):line(5,8,8,2,'O'):line(8,2,10,8,'O')
c:oval(6,7,5,5,'o'):line(8,7,8,11,'Y'):dot(8,9,'W')
icons[#icons+1]=px.anim('ember',outline(c:grid()))
sheet('spells',16,16,icons)

local slots={}
for _,state in ipairs({'normal','selected','locked'}) do
  local grid=panel(state=='selected' and 'Y' or 'c',state=='selected' and 'o' or 'B')
  if state=='locked' then
    local lock=px.canvas(24,24)
    lock:oval(9,7,6,8,'K'):oval(10,8,4,6,'L'):rect(11,9,2,4,'b')
    lock:rect(8,12,8,7,'K'):rect(9,13,6,5,'E'):dot(12,14,'W'):line(12,15,12,16,'K')
    grid=overlay(recolor(grid,{c='w',B='E'}),lock:grid())
  end
  slots[#slots+1]=px.anim(state,grid)
end
sheet('slot',24,24,slots)

local function bubble(symbol,f)
  local c=px.canvas(16,16)
  c:rect(2,1,12,10,'K'):rect(1,2,14,8,'K'):rect(2,2,12,8,'w')
  c:rect(3,2,10,7,'W'):line(4,11,4,13,'K'):line(5,11,5,12,'w'):dot(6,11,'K')
  if symbol=='talk' then
    for i=0,2 do c:rect(4+i*3,5,2,2,i==f and 'B' or 'k') end
  elseif symbol=='quest' then c:rect(7,3,2,3,'b'):rect(7,7,2,1,'B')
  elseif symbol=='gift' then
    c:rect(5,5,6,3,'o'):rect(5,4,6,1,'Y'):line(8,4,8,7,'R')
    c:dot(7,3,'R'):dot(9,3,'R')
  elseif symbol=='ponder' then
    c:line(6,3,9,3,'b'):dot(10,4,'b'):line(8,5,9,5,'b'):dot(8,7,'B')
  end
  return c:grid()
end
sheet('dialogue',16,16,{
  {name='talk',frames={bubble('talk',0),bubble('talk',1),bubble('talk',2)},dur=.22},
  px.anim('quest',bubble('quest')),px.anim('gift',bubble('gift')),px.anim('ponder',bubble('ponder'))})

local markers={}
for _,name in ipairs({'next','choice','complete','new'}) do
  c=px.canvas(8,8)
  if name=='next' then c:line(2,2,4,4,'Y'):line(4,4,2,6,'o')
  elseif name=='choice' then c:rect(2,2,4,4,'Y'):rect(3,3,2,2,'b')
  elseif name=='complete' then c:line(1,4,3,6,'G'):line(3,6,6,2,'G')
  else c:line(3,1,3,5,'Y'):line(1,3,5,3,'Y'):dot(3,3,'W') end
  markers[#markers+1]=px.anim(name,outline(c:grid()))
end
sheet('markers',8,8,markers)
return defs
