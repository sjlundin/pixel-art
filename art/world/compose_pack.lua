local here = debug.getinfo(1, "S").source:gsub("^@", "")
local ROOT = (app.params["root"] or app.fs.filePath(app.fs.filePath(app.fs.filePath(here)))):gsub("\\", "/")   -- repository root, from this script's location
local sprites={}
local function sprite(name)
 if not sprites[name] then sprites[name]=app.open(ROOT..'/aseprite/'..name..'.aseprite') end;return sprites[name]
end
local scene=Sprite(384,256,ColorMode.RGB)
local ground=scene.layers[1];ground.name='01 Ground and water'
local base=Image(384,256,ColorMode.RGB)
local function stamp(img,name,tag,x,y)
 local s=sprite(name);local n=nil;for _,t in ipairs(s.tags) do if t.name==tag then n=t.fromFrame.frameNumber;break end end
 assert(n,name..' missing '..tag);local tile=Image(s.spec);tile:drawSprite(s,n);img:drawImage(tile,Point(x,y))
end
for y=0,15 do for x=0,23 do
 stamp(base,'lw_ground_meadow','ground_'..((x*7+y*3)%4),x*16,y*16)
 if x>=18 then stamp(base,'lw_water_river',x==18 and 'shore_08' or 'surface',x*16,y*16) end
end end
local function path(x,y) return (x==8 and y>=2) or (y==9 and x>=3 and x<=17) end
for y=0,15 do for x=0,17 do if path(x,y) then local mask=0;if path(x,y-1) then mask=mask+1 end;if path(x+1,y) then mask=mask+2 end;if path(x,y+1) then mask=mask+4 end;if path(x-1,y) then mask=mask+8 end;stamp(base,'lw_ground_meadow',string.format('path_%02d',mask),x*16,y*16) end end end
for x=17,23 do for y=9,10 do stamp(base,'lw_structures','boardwalk',x*16,y*16) end end
scene:newCel(ground,1,base,Point(0,0))
local decor=Image(384,256,ColorMode.RGB)
for _,p in ipairs({{2,4},{4,7},{10,6},{12,12},{16,5},{6,12},{11,2},{15,13}}) do stamp(decor,'lumenwild_details','wildflowers',p[1]*16,p[2]*16) end
for y=11,13 do for x=2,5 do stamp(decor,'lw_props','wheat',x*16,y*16) end end
for y=3,6 do stamp(decor,'lumenwild_details','reeds',282,y*16) end
for _,p in ipairs({{310,44},{345,108},{321,215}}) do stamp(decor,'lumenwild_details','water_lily',p[1],p[2]) end
for _,p in ipairs({{'campfire',177,89},{'bench',160,105},{'supply_crate',214,90},{'rain_barrel',228,88},{'trail_sign',146,146},{'shrine_pedestal',130,36},{'column',112,36},{'column',150,36},{'blue_banner',232,136}}) do stamp(decor,'lw_props',p[1],p[2],p[3]) end
local dl=scene:newLayer();dl.name='02 Plants and props';scene:newCel(dl,1,decor,Point(0,0))
local canopy=Image(384,256,ColorMode.RGB)
for _,p in ipairs({{'oak',4,3},{'oak',32,0},{'blossom',62,8},{'oak',97,-8},{'oak',165,0},{'oak',195,7},{'blossom',244,6},{'oak',4,42},{'oak',20,68},{'blossom',53,43},{'oak',242,44},{'oak',252,84},{'blossom',186,188},{'oak',233,218},{'oak',265,221},{'oak',0,211},{'blossom',60,218}}) do stamp(canopy,'lw_trees',p[1],p[2],p[3]) end
local tl=scene:newLayer();tl.name='03 Trees';scene:newCel(tl,1,canopy,Point(0,0))
scene:saveAs(ROOT..'/art/world/production-sample.aseprite');scene:resize(1152,768);scene:saveCopyAs(ROOT..'/export/lumenwild-pack/sample-scene.png');scene:close()
for _,s in pairs(sprites) do s:close() end
