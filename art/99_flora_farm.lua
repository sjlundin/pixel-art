-- Flora and farmland for Willow Meadows: four trees so a wood is not one sprite repeated, and the
-- crop tiles that make the farm read as worked land rather than bare dirt.
--
-- Trees are 32x32 (the standard exception) with the meadow oak's construction: a 1px K outline, a
-- crown lit on the top-left in three tones, and a trunk on the bottom rows so the base lines up
-- with the tile it stands on. Silhouette carries the species: round oak, drooping willow, conical
-- pine, cloud-shaped blossom.

local function mk(w, h, fn) return paint(blank(w, h), fn) end

-- A crown: an ellipse of `r` tones, lit top-left, shaded bottom-right, outlined.
-- tones = { highlight, mid, shade }
local function crown(w, h, cx, cy, rx, ry, tones, wobble)
  return mk(w, h, function(x, y)
    local dx, dy = (x - cx) / rx, (y - cy) / ry
    local a = math.atan(dy, dx)
    local k = 1 + (wobble or 0) * (math.sin(a * 5) * 0.5 + math.sin(a * 3 + 1) * 0.5)
    local d = (dx * dx + dy * dy) / (k * k)
    if d > 1 then return nil end
    if d > 0.82 then return "K" end
    local lit = (x - cx) / rx + (y - cy) / ry
    if lit < -0.75 then return tones[1] end
    if lit > 0.45 then return tones[3] end
    return tones[2]
  end)
end
local function trunk(w, h, cx, top, wide, dark, mid)
  return mk(w, h, function(x, y)
    if y < top or y >= h then return nil end
    local half = wide + math.floor((y - top) / 5)
    if math.abs(x - cx) > half then return nil end
    if y == h - 1 then return "K" end
    if math.abs(x - cx) == half then return "K" end
    if x < cx then return mid end
    return dark
  end)
end
local function over(base, top)
  local rt = {}
  for line in (top .. "\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+", ""):gsub("%s+$", "")
    if #line > 0 then rt[#rt + 1] = line end
  end
  return paint(base, function(x, y)
    local r = rt[y + 1]
    if r then
      local c = r:sub(x + 1, x + 1)
      if c ~= "" and c ~= "." then return c end
    end
  end)
end

-- ---------------------------------------------------------------- oak, a second silhouette
local oak2 = over(trunk(32, 32, 16, 20, 2, "n", "N"),
  crown(32, 32, 15, 13, 14, 12, { "G", "g", "h" }, 0.12))
oak2 = over(oak2, crown(32, 32, 22, 9, 7, 6, { "G", "g", "h" }, 0.15))

-- ---------------------------------------------------------------- blossom, for the orchard
local blossom = over(trunk(32, 32, 16, 19, 2, "n", "N"),
  crown(32, 32, 15, 14, 14, 11, { "W", "p", "P" }, 0.16))
blossom = over(blossom, crown(32, 32, 9, 9, 7, 6, { "W", "p", "P" }, 0.18))
blossom = over(blossom, crown(32, 32, 23, 11, 6, 6, { "W", "p", "P" }, 0.18))
-- a few fallen petals at the foot
blossom = paint(blossom, function(x, y, c)
  if c == "." and y >= 28 and (x * 7 + y * 5) % 17 == 0 and math.abs(x - 16) < 12 then return "p" end
end)

-- ---------------------------------------------------------------- willow, for the pond
local willow = trunk(32, 32, 16, 16, 2, "n", "N")
willow = over(willow, crown(32, 32, 16, 11, 15, 8, { "G", "g", "h" }, 0.1))
-- drooping fronds: strands falling from the crown's underside
willow = paint(willow, function(x, y, c)
  if c ~= "." then return nil end
  if y < 14 or y > 27 then return nil end
  local col = (x * 3) % 5
  local reach = 14 + math.floor(6 * math.cos((x - 16) / 15 * 1.4))
  if x >= 2 and x <= 29 and col == 0 and y <= reach + 6 then
    if y == reach + 6 then return "K" end
    return (x < 14) and "G" or "g"
  end
  if x >= 2 and x <= 29 and col == 2 and y <= reach + 3 then
    if y == reach + 3 then return "K" end
    return "g"
  end
end)

-- ---------------------------------------------------------------- pine, for the deep wood
local pine = trunk(32, 32, 16, 24, 1, "n", "N")
pine = over(pine, mk(32, 32, function(x, y)
  if y < 1 or y > 25 then return nil end
  local reach = (y - 1) * 0.58
  local step = math.floor((y - 1) / 6)
  reach = reach - step * 1.2 + 1
  local d = math.abs(x - 16)
  if d > reach then return nil end
  if d >= reach - 1 then return "K" end
  if (y - 1) % 6 == 5 then return "K" end
  if x - 16 < -reach * 0.35 then return "g" end
  if x - 16 > reach * 0.35 then return "h" end
  return "g"
end))

-- ---------------------------------------------------------------- farmland
-- Wheat: rows running north to south, gold heads over shadowed stems, 4px pitch so a field of
-- them reads as rows rather than noise.
local wheat = mk(16, 16, function(x, y)
  local c = x % 4
  if c == 0 then return "n" end
  if c == 3 then return "s" end
  if (y + x) % 3 == 0 then return "Y" end
  return "o"
end)
local wheat2 = mk(16, 16, function(x, y)
  local c = (x + 2) % 4
  if c == 0 then return "n" end
  if c == 3 then return "s" end
  if (y * 2 + x) % 3 == 0 then return "Y" end
  return "o"
end)
-- Young crop: green shoots on turned earth.
local crop_young = mk(16, 16, function(x, y)
  local c = x % 4
  if c == 0 then return "n" end
  if c == 1 then return (y % 2 == 0) and "G" or "g" end
  if c == 2 then return "N" end
  return "n"
end)
-- Ploughed: furrows running east to west, so a field beside wheat reads as a different crop.
local ploughed = mk(16, 16, function(x, y)
  local c = y % 4
  if c == 0 then return "n" end
  if c == 1 then return "N" end
  if c == 2 then return "t" end
  return "n"
end)
-- Hedge: a low dense mass, seamless left to right, with a lit top edge and a shadow at its foot.
local hedge = mk(16, 16, function(x, y)
  if y <= 1 then return ((x * 5) % 7 == 0) and "G" or "g" end
  if y >= 14 then return "K" end
  if y >= 12 then return "h" end
  local v = (x * 3 + y * 5) % 11
  if v == 0 then return "K" end
  if v < 3 then return "g" end
  if v < 5 then return "G" end
  return "h"
end)

-- ---------------------------------------------------------------- a standing stone for Kingshill
local menhir = mk(16, 32, function(x, y)
  if y < 4 then return nil end
  local half = 4 + math.floor((y - 4) / 9)
  if math.abs(x - 8) > half then return nil end
  if y >= 30 then return "K" end
  if math.abs(x - 8) == half then return "K" end
  if x < 7 then return "L" end
  if x > 9 then return "E" end
  if (y % 7) == 3 then return "E" end
  return "L"
end)
-- moss at the foot and a carved rune, so it reads as old
menhir = paint(menhir, function(x, y, c)
  if c == "L" or c == "E" then
    if y >= 25 and (x * 3 + y) % 5 == 0 then return "h" end
    if y >= 12 and y <= 16 and math.abs(x - 8) <= 2 then return (y == 14) and "c" or "k" end
  end
end)

local function one(name, g) return { name = name, frames = { g }, dur = 1 } end

return {
  { name = "tree_oak2", kind = "prop", w = 32, h = 32, anims = { one("tree", oak2) } },
  { name = "tree_blossom", kind = "prop", w = 32, h = 32, anims = { one("tree", blossom) } },
  { name = "tree_willow", kind = "prop", w = 32, h = 32, anims = { one("tree", willow) } },
  { name = "tree_pine", kind = "prop", w = 32, h = 32, anims = { one("tree", pine) } },
  { name = "menhir", kind = "prop", w = 16, h = 32, anims = { one("idle", menhir) } },
  { name = "tiles_farm", kind = "tileset", w = 16, h = 16,
    anims = { one("wheat", wheat), one("wheat2", wheat2), one("young", crop_young),
              one("ploughed", ploughed), one("hedge", hedge) } },
}
