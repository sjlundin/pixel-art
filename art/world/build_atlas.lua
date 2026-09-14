-- Run from any directory:
-- aseprite -b --script art/world/build_atlas.lua   (any working directory; --script-param root=<dir> overrides the root)
-- The concept plate is preserved exactly. Layers are geographic crops, NOT inferred object layers.
local here = debug.getinfo(1, "S").source:gsub("^@", "")
local ROOT = (app.params["root"] or app.fs.filePath(app.fs.filePath(app.fs.filePath(here)))):gsub("\\", "/")   -- repository root, from this script's location
local source = app.open(ROOT..'/export/world/lumenwild.png')
assert(source, 'Missing generated concept plate')
local w,h=source.width,source.height
local plate=Image(w,h,ColorMode.RGB)
plate:drawSprite(source,1)
source:close()
local spr=Sprite(w,h,ColorMode.RGB)
local regions={
  {'Frozen Crown',0,0,.33,.29}, {'Ruined Citadel',.33,0,.67,.29}, {'Ember Peaks',.67,0,1,.29},
  {'Haunted Hollow',0,.29,.33,.59}, {'Lake Lumen',.33,.29,.67,.59}, {'Scorched Dunes',.67,.29,1,.59},
  {'Whispering Woods',0,.59,.33,1}, {'Willow Meadows',.33,.59,.67,1}, {'Reedmarsh',.67,.59,1,1},
}
for n,r in ipairs(regions) do
  local x0,y0,x1,y1=math.floor(r[2]*w),math.floor(r[3]*h),math.floor(r[4]*w),math.floor(r[5]*h)
  local layer=n==1 and spr.layers[1] or spr:newLayer()
  layer.name=string.format('%02d | %s | geographic plate',n,r[1])
  local crop=Image(x1-x0,y1-y0,ColorMode.RGB)
  crop:drawImage(plate,Point(-x0,-y0))
  spr:newCel(layer,1,crop,Point(x0,y0))
end
local landmarks={
  {'01_Kingshill',.505,.696}, {'02_Hollow_Oak',.115,.733}, {'03_Sunken_Chapel',.85,.805},
  {'04_Mausoleum',.142,.395}, {'05_Sandstone_Temple',.845,.417}, {'06_Cathedral',.50,.431},
  {'07_Summit_Shrine',.14,.073}, {'08_Cinder_Crater',.838,.11}, {'09_Last_Court',.5,.135},
  {'10_Village_Arrival',.5,.858}, {'11_Windmill',.376,.822}, {'12_Broken_Causeway',.5,.566},
}
local guide=spr:newLayer();guide.name='GUIDE | landmark anchors (hidden; not collision)'
local marks=Image(w,h,ColorMode.RGB)
local gold=app.pixelColor.rgba(254,231,97,255)
for _,p in ipairs(landmarks) do
  local cx,cy=math.floor(p[2]*w),math.floor(p[3]*h)
  local sl=spr:newSlice(Rectangle(cx-24,cy-24,48,48));sl.name=p[1];sl.pivot=Point(24,24)
  for d=-12,12 do marks:drawPixel(cx+d,cy,gold);marks:drawPixel(cx,cy+d,gold) end
end
spr:newCel(guide,1,marks,Point(0,0));guide.isVisible=false
spr:saveAs(ROOT..'/art/world/lumenwild.aseprite')
spr:saveCopyAs(ROOT..'/export/world/lumenwild-aseprite.png')
print('Saved '..w..'x'..h..' atlas; 9 geographic layers, 1 hidden guide, 12 landmark slices.')
spr:close()
