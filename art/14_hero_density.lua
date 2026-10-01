-- Fern and Violet's authored 48px studies, promoted to the playable-hero standard.
-- Regenerate the source strips with tools/build_character_density.py.
local dir = ROOT..'/art/prototypes/character-density/'
local file = assert(io.open(dir..'manifest.json', 'r'))
local metadata = json.decode(file:read('a')); file:close()
local palette, definitions = {}, {}
for letter, hex in pairs(PAL) do
  palette[app.pixelColor.rgba(tonumber(hex:sub(1,2),16), tonumber(hex:sub(3,4),16),
    tonumber(hex:sub(5,6),16), #hex >= 8 and tonumber(hex:sub(7,8),16) or 255)] = letter
end
for _, meta in ipairs(metadata) do
  if meta.name == 'fern' or meta.name == 'violet' then
    local img = Image{fromFile=dir..meta.name..'-48.png'}
    assert(meta.w == 48 and meta.h == 48 and img.width == 432 and img.height == 48)
    local frames, anims = {}, {}
    for i = 0, 8 do
      local rows = {}
      for y = 0, 47 do
        local row = {}
        for x = 0, 47 do
          local pixel = img:getPixel(i*48+x, y)
          row[#row+1] = app.pixelColor.rgbaA(pixel) == 0 and '.' or assert(palette[pixel], 'Hero pixel outside palette')
        end
        rows[#rows+1] = table.concat(row)
      end
      frames[i] = table.concat(rows, '\n')
    end
    for _, a in ipairs(meta.anims) do
      local grids, durations = {}, {}
      for i, f in ipairs(a.frames) do
        grids[#grids+1] = assert(frames[f]); durations[#durations+1] = a.durations[i]/1000
      end
      anims[#anims+1] = {name=a.name, frames=grids, durs=durations, dur=durations[1], loop=a.name ~= 'hurt'}
    end
    definitions[#definitions+1] = {name=meta.name..'_density', kind='hero', w=48, h=48, pixelDensity=2, anims=anims}
  end
end
return definitions
