-- preview.lua : composes every frame of every .aseprite into one contact sheet, scaled up
-- repository root: derived from this script's location (tools/preview.lua); --script-param root=<dir> overrides it
local here = debug.getinfo(1, "S").source:gsub("^@", "")
local ROOT = (app.params["root"] or app.fs.filePath(app.fs.filePath(here))):gsub("\\", "/")
local SCALE = tonumber(app.params["scale"] or "6")
local only = app.params["only"]  -- optional comma list of names
local files = app.fs.listFiles(ROOT.."/aseprite"); table.sort(files)
local sprites = {}
local maxW, totalH = 0, 0
for _, f in ipairs(files) do
  local name = f:gsub("%.aseprite$","")
  if f:match("%.aseprite$") and (not only or (","..only..","):find(","..name..",",1,true)) then
    local s = Sprite{ fromFile = ROOT.."/aseprite/"..f }
    sprites[#sprites+1] = s
    local w = (#s.frames) * (s.width + 2) + 2
    if w > maxW then maxW = w end
    totalH = totalH + s.height + 4
  end
end
local sheet = Sprite(maxW, totalH, ColorMode.RGB)
local img = sheet.cels[1].image
local bg = app.pixelColor.rgba(64,72,96,255)
for y=0,totalH-1 do for x=0,maxW-1 do img:drawPixel(x,y,bg) end end
local y = 2
for _, s in ipairs(sprites) do
  local x = 2
  for fi = 1, #s.frames do
    local fimg = Image(s.spec)
    fimg:drawSprite(s, fi, Point(0,0))
    img:drawImage(fimg, Point(x, y))
    x = x + s.width + 2
  end
  y = y + s.height + 4
  s:close()
end
sheet:resize(maxW*SCALE, totalH*SCALE)
sheet:saveAs(app.params["out"] or (ROOT.."/scratch/preview.png"))
print("preview "..maxW.."x"..totalH.." x"..SCALE)
