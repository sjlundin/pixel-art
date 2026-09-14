-- Generated review assembly. Native definitions and meadow.py remain authoritative.
local here = debug.getinfo(1, "S").source:gsub("^@", "")
local root = (app.params["root"] or app.fs.filePath(app.fs.filePath(app.fs.filePath(here)))):gsub("\\", "/")   -- repository root, from this script's location
local ground=Image{fromFile=root..'/export/windmill-farm/layers/ground.png'}
local objects=Image{fromFile=root..'/export/windmill-farm/layers/objects.png'}
local s=Sprite(ground.width,ground.height,ColorMode.RGB)
s.layers[1].name='Ground and field approaches'
s.cels[1].image:drawImage(ground,Point(0,0))
local layer=s:newLayer();layer.name='Buildings, equipment, crops and critters'
s:newCel(layer,1,objects,Point(0,0))
s:saveAs(root..'/art/world/windmill-farm.aseprite')
s:saveAs(root..'/export/windmill-farm/assembly-roundtrip.png')
s:close()
