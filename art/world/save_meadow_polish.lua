local here = debug.getinfo(1, "S").source:gsub("^@", "")
local root = (app.params["root"] or app.fs.filePath(app.fs.filePath(app.fs.filePath(here)))):gsub("\\", "/")   -- repository root, from this script's location
local s=Sprite{fromFile=root..'/export/meadow-polished/ground.png'}
s.layers[1].name='01 Terrain | authored region tiles'
local objects=Sprite{fromFile=root..'/export/meadow-polished/objects.png'}
local img=Image(objects.spec);img:drawSprite(objects,1);objects:close()
local layer=s:newLayer();layer.name='02 Y-sorted architecture, canopy and props'
s:newCel(layer,1,img,Point(0,0))
s:saveAs(root..'/art/world/meadow-polished.aseprite')
s:saveCopyAs(root..'/export/meadow-polished/aseprite-check.png')
s:close()
