-- Production terrain. Cardinal bits: N=1 E=2 S=4 W=8; joined edges continue across tile boundaries.
-- Every family includes a full fill and sparse alternatives. Flat ground remains quiet for combat.
local P=dofile('C:/dev/pixel-art/art/world/pixel_brush.lua')
local out={}
local biomes={
 {'meadow','G','g','t','s'}, {'woods','g','h','N','n'}, {'marsh','g','h','L','E'},
 {'hollow','h','g','E','k'}, {'dunes','S','s','t','N'}, {'frost','w','L','W','c'},
 {'ember','k','E','E','D'}, {'citadel','L','E','w','L'}, {'lumen','G','g','w','L'},
}
local marks={{3,4},{11,10},{6,13}}
for _,b in ipairs(biomes) do
 local anims={}
 for variant=0,3 do
  local c=P.canvas(16,16,b[2])
  if variant>0 then for i=1,variant do local x,y=marks[i][1],marks[i][2];c:dot(x,y,b[3]);if variant==3 then c:dot(x+1,y-1,b[3]) end end end
  anims[#anims+1]=P.anim('ground_'..variant,c)
 end
 local full=P.canvas(16,16,b[4]);full:dot(4,6,b[5]):dot(11,12,b[5]);anims[#anims+1]=P.anim('path_fill',full)
 for mask=0,15 do
  local c=P.canvas(16,16,b[2]);local inside={}
  local function yes(x,y)
   return (x>=4 and x<=11 and y>=4 and y<=11) or
    ((mask&1)>0 and x>=4 and x<=11 and y<=7) or ((mask&2)>0 and y>=4 and y<=11 and x>=8) or
    ((mask&4)>0 and x>=4 and x<=11 and y>=8) or ((mask&8)>0 and y>=4 and y<=11 and x<=7)
  end
  for y=0,15 do for x=0,15 do if yes(x,y) then
   local edge=not yes(x-1,y) or not yes(x+1,y) or not yes(x,y-1) or not yes(x,y+1)
   c:dot(x,y,edge and b[5] or b[4])
  end end end
  c:dot(7,8,b[5]);anims[#anims+1]=P.anim(string.format('path_%02d',mask),c)
 end
 -- Full-tile decorative paving, deliberately quieter than blocking masonry.
 local c=P.canvas(16,16,b[4]);c:line(0,7,15,7,b[5]):line(7,0,7,6,b[5]):line(3,8,3,15,b[5]):line(12,8,12,15,b[5])
 anims[#anims+1]=P.anim('paving',c)
 out[#out+1]={name='lw_ground_'..b[1],kind='tileset',w=16,h=16,anims=anims}
end
-- Shore masks specify sides touching LAND. Unspecified sides are continuous liquid.
-- 4 inner-corner decals address diagonal land neighbors with no cardinal land neighbor.
for _,b in ipairs({{'river','G','g','B','c','b'},{'marsh','g','h','b','B','k'},{'ice','w','L','B','w','b'},{'lava','k','E','R','o','r'}}) do
 local anims={}
 local function liquid(frame)
  local c=P.canvas(16,16,b[4]);local yy=frame==1 and 4 or 6
  c:line(2,yy,5,yy,b[5]):line(10,12-yy,13,12-yy,b[5]):dot(7,13,b[6]);return c
 end
 anims[#anims+1]={name='surface',frames={liquid(1):grid(),liquid(2):grid()},dur=.5}
 for mask=1,15 do
  local frames={}
  for frame=1,2 do
   local c=liquid(frame)
   for y=0,15 do for x=0,15 do
    local d=100;if (mask&1)>0 then d=math.min(d,y) end;if (mask&2)>0 then d=math.min(d,15-x) end;if (mask&4)>0 then d=math.min(d,15-y) end;if (mask&8)>0 then d=math.min(d,x) end
    if d<2 then c:dot(x,y,b[2]) elseif d==2 then c:dot(x,y,b[3]) elseif d==3 then c:dot(x,y,b[5]) end
   end end
   frames[#frames+1]=c:grid()
  end
  anims[#anims+1]={name=string.format('shore_%02d',mask),frames=frames,dur=.5}
 end
 for i,pt in ipairs({{0,0},{15,0},{15,15},{0,15}}) do
  local c=P.canvas(16,16)
  for y=0,15 do for x=0,15 do local d=math.abs(x-pt[1])+math.abs(y-pt[2]);if d<3 then c:dot(x,y,b[2]) elseif d==3 then c:dot(x,y,b[3]) elseif d==4 then c:dot(x,y,b[5]) end end end
  anims[#anims+1]=P.anim('inner_'..({'nw','ne','se','sw'})[i],c)
 end
 out[#out+1]={name='lw_water_'..b[1],kind='tileset',w=16,h=16,anims=anims}
end
-- Cliff faces tile horizontally and vertically; the cap is the walkable upper ledge.
for _,b in ipairs({{'meadow','G','g','N','n','t'},{'sandstone','S','s','t','N','S'},{'frost','W','w','L','E','c'},{'basalt','E','k','k','D','L'},{'limestone','w','L','L','E','W'}}) do
 local anims={}
 for _,role in ipairs({'cap','face','base','left','right','corner_left','corner_right','cracked'}) do
  local c=P.canvas(16,16,b[4]);c:line(3,0,3,15,b[5]):line(11,0,11,15,b[5]):line(4,0,4,15,b[6]):line(12,0,12,15,b[6]):line(0,9,15,9,b[5])
  if role=='cap' or role:find('corner') then c:rect(0,0,16,3,b[2]):rect(0,3,16,2,b[3]):line(0,5,15,5,b[6]) end
  if role=='base' then c:rect(0,13,16,3,b[3]):dot(5,12,b[3]):dot(10,12,b[3]) end
  if role:find('left') then c:rect(0,0,3,16,b[3]):line(3,5,3,15,b[6]) end
  if role:find('right') then c:rect(13,0,3,16,b[5]) end
  if role=='cracked' then c:line(7,1,8,5,b[5]):line(8,5,6,8,b[5]):line(6,8,8,12,b[5]) end
  anims[#anims+1]=P.anim(role,c)
 end
 out[#out+1]={name='lw_cliff_'..b[1],kind='tileset',w=16,h=16,anims=anims}
end
return out
