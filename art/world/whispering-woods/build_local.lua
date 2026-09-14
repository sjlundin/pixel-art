-- build.lua : turns text-grid sprite definitions in ../art/*.lua into .aseprite files
-- Run:  aseprite -b --script tools/build.lua   (from C:/dev/pixel-art)
local ROOT = "C:/dev/pixel-art"
local ART, OUT = ROOT.."/art", "C:/dev/pixel-art/art/world/whispering-woods/aseprite"

-- Shared NES/SNES-flavoured palette (Endesga-32 based). One letter = one colour.
PAL = {
  K="181425", k="3a4466", E="5a6988", L="8b9bb4", w="c0cbdc", W="ffffff",
  R="e43b44", r="a22633", p="f6757a",
  O="f77622", o="feae34", Y="fee761",
  G="63c74d", g="3e8948", h="265c42",
  c="2ce8f5", B="0099db", b="124e89",
  P="b55088", v="68386c", u="c98ee6",
  N="b86f50", n="743f39", t="e4a672",
  S="f5cba0", s="d9a066",
  D="5e3a4c", -- dusk maroon (shadow on reds/pinks)
  Z="ff0044", -- hot pink / magenta accent
  a="18142566", -- soft shadow (alpha)
  A="ffffff80", -- soft glow (alpha)
}


-- ---- grid helpers available to art files ----
local function torows(grid)
  local rows = {}
  for line in (grid.."\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+",""):gsub("%s+$","")
    if #line > 0 then rows[#rows+1] = line end
  end
  return rows
end
-- shift(grid, dx, dy): move pixels, filling with transparent
function shift(grid, dx, dy)
  local rows = torows(grid); local h = #rows; local w = #rows[1]
  local out = {}
  for y = 1, h do
    local sy = y - dy
    local src = (sy >= 1 and sy <= h) and rows[sy] or string.rep(".", w)
    if dx > 0 then src = string.rep(".", dx) .. src:sub(1, w - dx)
    elseif dx < 0 then src = src:sub(1 - dx) .. string.rep(".", -dx) end
    out[y] = src
  end
  return table.concat(out, "\n")
end
-- flipx(grid): mirror horizontally
function flipx(grid)
  local rows = torows(grid); local out = {}
  for i, r in ipairs(rows) do out[i] = r:reverse() end
  return table.concat(out, "\n")
end
-- recolor(grid, map): swap letters, e.g. {G="B", g="b"}
function recolor(grid, map)
  return (grid:gsub(".", function(ch) return map[ch] or ch end))
end
-- replace_rows(grid, fromRow(1-based), newRowsString)
function replace_rows(grid, from, newrows)
  local rows = torows(grid); local nr = torows(newrows)
  for i, r in ipairs(nr) do rows[from + i - 1] = r end
  return table.concat(rows, "\n")
end

-- rot90(grid): rotate a square grid 90 degrees clockwise
function rot90(grid)
  local rows = torows(grid); local h = #rows; local w = #rows[1]
  local out = {}
  for y = 1, w do
    local t = {}
    for x = 1, h do t[x] = rows[h - x + 1]:sub(y, y) end
    out[y] = table.concat(t)
  end
  return table.concat(out, "\n")
end
function blank(w, h)
  local r = string.rep(".", w); local t = {}
  for i = 1, h do t[i] = r end
  return table.concat(t, "\n")
end
-- paint(grid, fn): fn(x, y, ch) -> new ch or nil (0-based coords)
function paint(grid, fn)
  local rows = torows(grid)
  for y, row in ipairs(rows) do
    local out = {}
    for x = 1, #row do
      local ch = row:sub(x, x); local n = fn(x - 1, y - 1, ch); out[x] = n or ch
    end
    rows[y] = table.concat(out)
  end
  return table.concat(rows, "\n")
end
function disc(grid, cx, cy, r, ch)
  return paint(grid, function(x, y) local dx, dy = x - cx, y - cy; if dx*dx + dy*dy <= r*r then return ch end end)
end
function ring(grid, cx, cy, r0, r1, ch)
  return paint(grid, function(x, y) local dx, dy = x - cx, y - cy; local d = dx*dx + dy*dy; if d >= r0*r0 and d <= r1*r1 then return ch end end)
end
-- outline(grid, ch): draw ch on transparent pixels that touch (4-neighbour) an opaque pixel
function outline(grid, ch)
  ch = ch or "K"
  local rows = torows(grid); local h = #rows; local w = #rows[1]
  local function at(x, y) if x < 0 or y < 0 or x >= w or y >= h then return "." end return rows[y+1]:sub(x+1, x+1) end
  return paint(grid, function(x, y, c)
    if c ~= "." then return nil end
    if at(x-1,y) ~= "." or at(x+1,y) ~= "." or at(x,y-1) ~= "." or at(x,y+1) ~= "." then return ch end
  end)
end
-- overlay(base, top): top's non-transparent pixels over base
function overlay(base, top)
  local t = torows(top)
  return paint(base, function(x, y, c) local ch = t[y+1]:sub(x+1, x+1); if ch ~= "." then return ch end end)
end

local function hex2color(hex)
  local r = tonumber(hex:sub(1,2),16)
  local g = tonumber(hex:sub(3,4),16)
  local b = tonumber(hex:sub(5,6),16)
  local a = #hex >= 8 and tonumber(hex:sub(7,8),16) or 255
  return app.pixelColor.rgba(r,g,b,a)
end

local function rows_of(grid, w, h, ctx)
  local rows = {}
  for line in (grid.."\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+",""):gsub("%s+$","")
    if #line > 0 then rows[#rows+1] = line end
  end
  if #rows ~= h then error(ctx..": expected "..h.." rows, got "..#rows) end
  for i,row in ipairs(rows) do
    if #row ~= w then error(ctx..": row "..i.." has width "..#row.." (want "..w..")\n"..row) end
  end
  return rows
end

local manifest = {}

function build(def)
  local w, h = def.w, def.h
  local pal = {}
  for k,v in pairs(PAL) do pal[k] = v end
  for k,v in pairs(def.colors or {}) do pal[k] = v end
  local cache = {}
  local function col(ch)
    if ch == "." then return nil end
    if cache[ch] then return cache[ch] end
    local hex = pal[ch]
    if not hex then error(def.name..": unknown colour letter '"..ch.."'") end
    cache[ch] = hex2color(hex); return cache[ch]
  end

  local spr = Sprite(w, h, ColorMode.RGB)
  local layer = spr.layers[1]
  layer.name = def.name
  local frameIndex = 0
  local tags = {}
  local anims = {}
  for _, anim in ipairs(def.anims) do
    local from = frameIndex + 1
    for fi, grid in ipairs(anim.frames) do
      frameIndex = frameIndex + 1
      if frameIndex > 1 then spr:newEmptyFrame() end
      local rows = rows_of(grid, w, h, def.name.."/"..anim.name.."#"..fi)
      local img = Image(w, h, ColorMode.RGB)
      for y, row in ipairs(rows) do
        for x = 1, w do
          local c = col(row:sub(x,x))
          if c then img:drawPixel(x-1, y-1, c) end
        end
      end
      local cel = spr.cels[frameIndex]
      if cel then cel.image:drawImage(img, Point(0,0)) else spr:newCel(layer, frameIndex, img, Point(0,0)) end
      spr.frames[frameIndex].duration = (anim.durs and anim.durs[fi]) or anim.dur or def.dur or 0.12
    end
    local tag = spr:newTag(from, frameIndex)
    tag.name = anim.name
    anims[#anims+1] = { name = anim.name, from = from-1, to = frameIndex-1, dur = math.floor(((anim.dur or def.dur or 0.12)*1000)+0.5), loop = anim.loop ~= false }
  end
  -- Adding frames at the end of a tag can expand it in Aseprite. Restore the
  -- authored ranges once all frames exist, before saving/exporting the sheet.
  for i, an in ipairs(anims) do
    spr.tags[i].fromFrame = spr.frames[an.from + 1]
    spr.tags[i].toFrame = spr.frames[an.to + 1]
  end
  for i, a in ipairs(anims) do
    spr.tags[i].fromFrame = a.from + 1
    spr.tags[i].toFrame = a.to + 1
  end
  local path = OUT.."/"..def.name..".aseprite"
  spr:saveAs(path)
  spr:close()
  manifest[#manifest+1] = { name = def.name, w = w, h = h, frames = frameIndex, anims = anims, kind = def.kind or "sprite" }
  print(string.format("  built %-14s %2dx%-2d  %2d frames", def.name, w, h, frameIndex))
end

-- collect definition files
local files = {"99_whispering_woods.lua"}
table.sort(files)
for _, f in ipairs(files) do
  if f:match("%.lua$") then
    print("[" .. f .. "]")
    local defs = dofile(ART.."/"..f)
    for _, d in ipairs(defs) do build(d) end
  end
end

-- manifest (json) for the demo / engines
local function q(s) return '"'..s..'"' end
local out = {"[\n"}
for i, m in ipairs(manifest) do
  local a = {}
  for _, an in ipairs(m.anims) do
    a[#a+1] = string.format('{"name":%s,"from":%d,"to":%d,"dur":%d,"loop":%s}', q(an.name), an.from, an.to, an.dur, tostring(an.loop))
  end
  out[#out+1] = string.format('  {"name":%s,"kind":%s,"w":%d,"h":%d,"frames":%d,"anims":[%s]}%s\n',
    q(m.name), q(m.kind), m.w, m.h, m.frames, table.concat(a,","), i < #manifest and "," or "")
end
out[#out+1] = "]\n"
local fh = io.open("C:/dev/pixel-art/art/world/whispering-woods/sheets/manifest.json", "w"); fh:write(table.concat(out)); fh:close()
print("manifest written, "..#manifest.." sprites")
