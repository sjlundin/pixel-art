local s=Sprite(1280,960,ColorMode.RGB)
local l=s.layers[1];l.name="ground"
s:newCel(l,1,Image{fromFile="C:/dev/pixel-art/art/world/whispering-woods/layers/ground.png"},Point(0,0))
local l=s:newLayer();l.name="objects"
s:newCel(l,1,Image{fromFile="C:/dev/pixel-art/art/world/whispering-woods/layers/objects.png"},Point(0,0))
local l=s:newLayer();l.name="scale-reference"
s:newCel(l,1,Image{fromFile="C:/dev/pixel-art/art/world/whispering-woods/layers/scale-reference.png"},Point(0,0))
s:saveAs("C:/dev/pixel-art/art/world/whispering-woods/whispering-woods.aseprite")
s:saveCopyAs("C:/dev/pixel-art/art/world/whispering-woods/assembly-roundtrip.png")
s:close()
