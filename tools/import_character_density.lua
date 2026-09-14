-- Import isolated experiment as real layered, animated Aseprite documents.
local root='C:/dev/pixel-art/art/prototypes/character-density/'
for _,name in ipairs({'pip','fern','violet'}) do
 local s=Sprite(48,48,ColorMode.RGB)
 s.layers[1].name='cloak'
 for i=2,9 do s:newEmptyFrame() end
 for j,layerName in ipairs({'cloak','body','head','equipment'}) do
  local layer=j==1 and s.layers[1] or s:newLayer()
  layer.name=layerName
  local strip=Image{fromFile=root..'layers/'..name..'-'..layerName..'.png'}
  for i=1,9 do
   local im=Image(48,48,ColorMode.RGB)
   im:drawImage(strip,Point(-(i-1)*48,0))
   if layer:cel(i) then s:deleteCel(layer:cel(i)) end
   s:newCel(layer,i,im,Point(0,0))
  end
 end
 for i,f in ipairs(s.frames) do f.duration=i==1 and .9 or (i==2 or i>=8) and .15 or i==7 and .16 or .11 end
 for _,a in ipairs({{'idle',1,2},{'walk',3,6},{'hurt',7,7},{'talk',8,9}}) do
  local tag=s:newTag(a[2],a[3]);tag.name=a[1]
 end
 s:saveAs(root..name..'-48.aseprite')
 s:close()
end
print('Saved three layered Aseprite sources.')
