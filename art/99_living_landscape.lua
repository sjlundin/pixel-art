-- Living landscape: native 16px terrain / plants and 32px trees.
-- Shared palette only. Ground stays quiet; accents are separate transparent stamps.
local defs = {}
local function sheet(name, size, kind)
  local d={name='life_'..name,w=size,h=size,kind=kind,anims={}}
  defs[#defs+1]=d; return d
end
local function add(d,name,g,g2)
  d.anims[#d.anims+1]={name=name,frames=g2 and {g,g2} or {g},dur=0.6}
end
local function canvas(n)
  local p={}; for y=0,n-1 do p[y]={}; for x=0,n-1 do p[y][x]='.' end end
  local function dot(x,y,c) if p[y] and p[y][x] then p[y][x]=c end end
  local function rect(x,y,w,h,c) for yy=y,y+h-1 do for xx=x,x+w-1 do dot(xx,yy,c) end end end
  local function ellipse(cx,cy,rx,ry,c)
    for y=0,n-1 do for x=0,n-1 do if ((x-cx)/rx)^2+((y-cy)/ry)^2<=1 then dot(x,y,c) end end end
  end
  local function grid() local r={};for y=0,n-1 do local a={};for x=0,n-1 do a[#a+1]=p[y][x] end;r[#r+1]=table.concat(a) end;return table.concat(r,'\n') end
  return dot,rect,ellipse,grid
end

local ground=sheet('ground',16,'tileset')
local materials={
  {'sand_pale','S','s'}, {'sand_gold','t','s'}, {'sand_rose','s','N'},
  {'sand_volcanic','E','k'}, {'mud_dry','N','n'}, {'mud_wet','n','D'},
  {'mud_clay','s','N'}, {'mud_peat','D','n'}, {'grass_meadow','G','g'},
  {'grass_shade','g','h'}, {'grass_dry','s','t'}, {'grass_moss','h','g'}
}
for _,m in ipairs(materials) do
  for v=0,2 do
    local dot,rect,ellipse,grid=canvas(16); rect(0,0,16,16,m[2])
    -- Interior marks leave matching, flat borders on all alternate tiles.
    for i=0,6 do
      local x=2+(i*7+v*3)%11;local y=2+(i*5+v*4)%11
      dot(x,y,m[3]); if i%3==0 then dot(x+1,y,m[3]) end
    end
    add(ground,m[1]..'_'..v,grid())
  end
end

-- Transparent 4-neighbour overlays: bit N=1 E=2 S=4 W=8 means
-- connected to the same material. Use atop any opaque ground tile.
local edges=sheet('edges',16,'tileset')
for _,m in ipairs({{'sand','t','s'},{'mud','n','D'},{'grass','G','g'},{'moss','h','g'}}) do
  for mask=0,15 do
    local dot,rect,ellipse,grid=canvas(16)
    local n=mask%2==1;local e=math.floor(mask/2)%2==1
    local s=math.floor(mask/4)%2==1;local w=math.floor(mask/8)%2==1
    for y=0,15 do for x=0,15 do
      local left=w and 0 or 3;local right=e and 15 or 12
      local top=n and 0 or 3;local bottom=s and 15 or 12
      if x>=left and x<=right and y>=top and y<=bottom then
        local corner=(not n and not w and x+y<8) or (not n and not e and 15-x+y<8)
          or (not s and not w and x+15-y<8) or (not s and not e and 30-x-y<8)
        if not corner then dot(x,y,((not s and y==bottom) or (not e and x==right)) and m[3] or m[2]) end
      end
    end end
    add(edges,m[1]..'_'..mask,grid())
  end
end

local details=sheet('details',16,'decal')
for _,name in ipairs({'sand_ripples','shells','pebbles','mud_cracks','mud_tracks','puddle','leaf_litter','petals'}) do
  local dot,rect,ellipse,grid=canvas(16)
  if name=='sand_ripples' then
    for i=0,2 do rect(2+i%2*2,3+i*4,8,1,'s');rect(4+i%2*2,2+i*4,5,1,'S') end
  elseif name=='shells' then
    ellipse(5,9,3,2,'N');ellipse(5,8,3,2,'S');dot(4,7,'W');dot(5,9,'s')
    rect(11,4,2,2,'w');dot(12,5,'s')
  elseif name=='pebbles' then
    for i=0,3 do local x=3+i*3;local y=4+i%2*5;ellipse(x,y,2,1,'E');rect(x-1,y-1,2,1,'L') end
  elseif name=='mud_cracks' then
    for y=3,12 do local x=7+math.floor((y-3)/4);dot(x,y,'n');if y<7 then dot(12-y,y,'n') end end
    rect(4,9,4,1,'n');dot(3,10,'n');dot(10,12,'s')
  elseif name=='mud_tracks' then
    for i=0,2 do rect(3+i*3,3+i*3,2,2,'D');dot(4+i*3,2+i*3,'N') end
  elseif name=='puddle' then
    ellipse(8,10,6,3,'D');ellipse(7,9,5,2,'E');rect(4,8,4,1,'L');dot(11,10,'w')
  else
    for i=0,5 do local x=2+(i*7)%12;local y=3+(i*5)%10
      rect(x,y,2,1,name=='petals' and 'p' or 'N');dot(x,y-1,name=='petals' and 'W' or 't') end
  end
  add(details,name,grid())
end

local plants=sheet('plants',16,'prop')
local function plant(name,phase)
  local dot,rect,ellipse,grid=canvas(16)
  local dry=name=='dry_tuft' or name=='beach_grass'; local stem=dry and 'N' or 'h'; local leaf=dry and 't' or 'G'
  if name=='fern' then
    rect(7,5,1,9,'h')
    for i=0,3 do local y=6+i*2;local width=math.min(i+2,5)
      rect(7-width,y,width,1,'g');rect(8,y,width,1,'h')
      for j=1,width do dot(7-j,y-1,'G');dot(7+j,y-1,'g') end
    end
  elseif name=='clover' then
    for _,p in ipairs({{4,9},{10,6},{10,12}}) do
      ellipse(p[1]-1,p[2],2,1,'g');ellipse(p[1]+1,p[2],1,2,'G');dot(p[1],p[2]+2,'h') end
  elseif name=='berry_bush' then
    ellipse(8,10,6,4,'h');ellipse(6,8,4,3,'G');ellipse(10,8,3,3,'g')
    for _,p in ipairs({{4,8},{9,7},{11,11}}) do rect(p[1],p[2],2,2,'r');dot(p[1],p[2],'p') end
  elseif name=='mushrooms' then
    rect(5,9,2,5,'S');ellipse(6,8,4,2,'r');ellipse(5,7,3,1,'R');dot(4,7,'W')
    rect(11,12,1,2,'S');ellipse(11,11,2,1,'t')
  else
    local flower=({daisies='W',poppies='R',cornflowers='B',lavender='u',buttercups='Y',heather='P'})[name]
    for i=0,2 do
      local bx=4+i*4;local top=4+(i*3)%5
      if name=='short_grass' then top=9+i%2 end
      if name=='beach_grass' then top=3+i%2 end
      local lean=(phase or 0)*(i==1 and -1 or 1)
      for y=top,13 do dot(bx+(y<top+3 and lean or 0),y,stem) end
      dot(bx-1,11,leaf);dot(bx-2,10,leaf);dot(bx+1,12,leaf)
      if flower then
        if name=='lavender' or name=='heather' then
          rect(bx+lean-1,top-1,2,4,flower);dot(bx+lean-1,top-1,name=='lavender' and 'w' or 'p')
        else
          local cx=bx+lean;dot(cx-1,top,flower);dot(cx+1,top,flower);dot(cx,top-1,flower);dot(cx,top+1,flower);dot(cx,top,name=='poppies' and 'K' or 'o')
        end
      elseif name=='cattails' then rect(bx+lean-1,top-1,2,4,'n');dot(bx+lean-1,top-1,'N')
      else dot(bx-1+lean,top+1,leaf);dot(bx+1+lean,top+3,leaf) end
    end
  end
  return outline(grid(),'K')
end
for _,name in ipairs({'short_grass','tall_grass','dry_tuft','beach_grass','cattails','fern','clover','berry_bush','mushrooms','daisies','poppies','cornflowers','lavender','buttercups','heather'}) do
  local a=plant(name,0);local b=plant(name,1)
  add(plants,name,a,a~=b and b or nil)
end

local trees=sheet('trees',32,'prop')
for _,name in ipairs({'oak','birch','aspen','pine','willow','rowan','copper_beech','blossom','snag'}) do
  local dot,rect,ellipse,grid=canvas(32)
  rect(14,16,4,14,name=='birch' and 'w' or 'n');rect(14,16,1,13,name=='birch' and 'W' or 'N')
  rect(11,29,10,1,'n');dot(10,30,'N');dot(21,30,'n')
  if name=='birch' then for y=19,27,4 do rect(16,y,2,1,'k') end end
  if name=='snag' then
    for i=0,6 do dot(14-i,20-i,'n');dot(17+i,16-i,'N') end
    rect(13,9,2,12,'N');rect(19,8,2,6,'n');dot(12,8,'t')
  elseif name=='pine' then
    for tier=0,2 do
      local top=2+tier*6
      for y=top,top+10 do local half=math.floor((y-top)*0.8)+1
        for x=15-half,15+half do dot(x,y,x<14 and 'g' or 'h') end
        if y==top+8 then rect(15-half,y,half,1,'G') end
      end
    end
  else
    local hi,mid,shade='G','g','h'
    if name=='copper_beech' then hi,mid,shade='o','N','n' end
    if name=='blossom' then hi,mid,shade='W','p','P' end
    local lobes={{10,12,7,7},{21,13,8,7},{15,7,7,5},{15,17,8,6}}
    if name=='birch' or name=='aspen' then lobes={{13,7,5,5},{18,11,6,6},{13,16,5,5}} end
    if name=='willow' then lobes={{8,14,6,9},{22,14,6,10},{15,10,8,7}} end
    for _,l in ipairs(lobes) do
      ellipse(l[1],l[2],l[3],l[4],shade)
      ellipse(l[1]-1,l[2]-2,l[3]-1,l[4]-2,mid)
      ellipse(l[1]-2,l[2]-3,math.max(1,l[3]-3),2,hi)
    end
    if name=='willow' then for x=5,26,4 do rect(x,17,1,7,'g');dot(x,23,'G') end end
    if name=='rowan' then for _,p in ipairs({{6,13},{21,10},{17,19}}) do rect(p[1],p[2],3,2,'r');dot(p[1],p[2],'R') end end
    if name=='aspen' then -- golden leaf tips distinguish it from white-barked birch
      rect(10,5,3,1,'Y');rect(17,10,3,1,'Y');rect(10,15,3,1,'Y')
    end
  end
  add(trees,name,outline(grid(),'K'))
end
return defs
