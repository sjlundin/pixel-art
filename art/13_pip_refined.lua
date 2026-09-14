-- Approved 48px Pip, authored by tools/pip_refinement_art.py in eight layers.
-- The committed study strip is the input to the ordinary production build.
-- Rebuild it with tools/build_pip_refinement.py before changing this asset.
local dir = ROOT..'/art/prototypes/pip-refinement/'
local img = Image{fromFile=dir..'pip-48-v2.png'}
local file = assert(io.open(dir..'manifest.json', 'r'))
local meta = json.decode(file:read('a')); file:close()
assert(img.width == 720 and img.height == 48 and meta.w == 48 and meta.h == 48)
local palette = {}
for letter, hex in pairs(PAL) do
  palette[app.pixelColor.rgba(tonumber(hex:sub(1,2),16), tonumber(hex:sub(3,4),16),
    tonumber(hex:sub(5,6),16), #hex >= 8 and tonumber(hex:sub(7,8),16) or 255)] = letter
end
local frames = {}
for i = 0, 14 do
  local rows = {}
  for y = 0, 47 do
    local row = {}
    for x = 0, 47 do
      local pixel = img:getPixel(i*48+x, y)
      row[#row+1] = app.pixelColor.rgbaA(pixel) == 0 and '.' or assert(palette[pixel], 'Pip pixel outside palette')
    end
    rows[#rows+1] = table.concat(row)
  end
  frames[i] = table.concat(rows, '\n')
end
local anims = {}
for _, a in ipairs(meta.anims) do
  local grids, durations = {}, {}
  for i, f in ipairs(a.frames) do
    grids[#grids+1] = assert(frames[f]); durations[#durations+1] = a.durations[i]/1000
  end
  anims[#anims+1] = {name=a.name, frames=grids, durs=durations, dur=durations[1], loop=a.loop}
end
return {{name='pip_refined', kind='hero', w=48, h=48, pixelDensity=2, anims=anims}}
