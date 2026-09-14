-- Real editable layers and tagged animation, rebuilt from authored pixel strips.
local root=app.params.root..'/'
local s=Sprite(48,48,ColorMode.RGB)
local names={'scarf','far-leg','far-arm','torso','near-leg','head','near-arm','details'}
for i=2,15 do s:newEmptyFrame() end
for j,name in ipairs(names) do
 local layer=j==1 and s.layers[1] or s:newLayer();layer.name=name
 local strip=Image{fromFile=root..'layers/pip-'..name..'.png'}
 for i=1,15 do
  local im=Image(48,48,ColorMode.RGB);im:drawImage(strip,Point(-(i-1)*48,0))
  if layer:cel(i) then s:deleteCel(layer:cel(i)) end
  s:newCel(layer,i,im,Point(0,0))
 end
end
local times={650,500,650,120,85,85,85,85,85,85,85,85,160,160,180}
for i,f in ipairs(s.frames) do f.duration=times[i]/1000 end
for _,a in ipairs({{'idle',1,4},{'walk',5,12},{'hurt',13,13},{'talk',14,15}}) do
 local t=s:newTag(a[2],a[3]);t.name=a[1]
end
s:saveAs(root..'pip-48-v2.aseprite');s:close()
