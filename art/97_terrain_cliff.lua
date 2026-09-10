-- Structural terrain for the realm: the cliff set (Castle Lumen's shelf, rock walls, mountains)
-- and the canopy set (the woodland that carves the meadows into rooms). Both are autotile sets
-- generated procedurally, because sixty hand-typed 16x16 grids would never stay consistent.
--
-- Two kinds of tile in each set:
--
--  * plan tiles `t0`..`t15` plus `in_ne`..`in_nw`, for the top of the mass seen from above. The
--    mask is N=1 E=2 S=4 W=8 and a set bit means "open ground on that side". The inner corners
--    are used when a diagonal is open but both of its cardinals are closed.
--  * face tiles `ft` `fm` `fb`, stacked down the SOUTH side of a mass deep enough to show its
--    height: the top course carries the lip, any number of `fm` courses repeat below it, and `fb`
--    is where the shadow pools on the ground. `fm` tiles seamlessly against itself.
--
-- Height reads through a light-to-dark ramp down the face, never through outlines:
--     top surface (mid) -> 1px lip (lightest) -> face (dark) -> base shadow (darkest)
-- North, east and west boundaries get only a 1px rim, because you look at the mass from the south
-- and those edges turn away from you.

local function mk(fn) return paint(blank(16, 16), fn) end
local function has(m, b) return m % (b * 2) >= b end

local LIP, TOP, CRACK, FACE, DEEP, BASE = "w", "L", "E", "E", "k", "K"

-- ---------------------------------------------------------------- cliff (grey rock)
local function rockTop(x, y)
  if (x * 5 + y * 11) % 19 == 0 then return CRACK end
  if (x * 7 + y * 3) % 31 == 0 then return LIP end
  if (x * 13 + y * 5) % 41 == 0 then return CRACK end
  return TOP
end
-- The body of the face. Columns of shadow run its full height so that three stacked courses read
-- as one wall; the horizontal variation repeats every four rows so `fm` tiles against itself.
local function rockBody(x, y)
  -- Calm stone: a mid slate wall with broken cracks and the odd lit ledge. Busy striations read
  -- as a fence at this size, so the pattern stays sparse.
  if (x % 9) == 2 and (y % 6) < 4 then return DEEP end
  if (x % 9) == 3 and (y % 6) < 4 then return BASE end
  if (x % 11) == 7 and (y % 5) < 3 then return DEEP end
  if (x % 5) == 0 and (y % 4) == 2 then return TOP end
  return FACE
end

-- ---------------------------------------------------------------- canopy (woodland from above)
-- Treetops are three overlapping crowns per tile, each lit on its top-left, with forest-dark gaps.
local function leafAt(ox, oy)
  local crowns = { { 4 + ox, 4 + oy }, { 12 + ox, 6 - oy }, { 8 - ox, 13 + oy } }
  return function(x, y)
    local best, bd = nil, 99
    for _, c in ipairs(crowns) do
      local dx, dy = x - c[1], y - c[2]
      local d = dx * dx + dy * dy
      if d < bd then bd = d; best = { dx, dy } end
    end
    if bd <= 26 then
      if bd >= 12 and bd <= 22 and best[1] + best[2] <= -3 then return "g" end   -- lit top-left rim
      if bd >= 23 then return "K" end                                            -- shaded far rim
      return "h"
    end
    return "K"                                                                   -- gaps to the floor
  end
end
local leaf = leafAt(0, 0)

-- the wall of leaves and trunks you see looking into the wood from the south
local function leafBody(x, y)
  if (x % 6) == 0 then return "K" end
  if (x % 6) == 2 then return (y % 5 < 3) and "n" or "K" end
  if (x % 6) == 3 then return "K" end
  if (x % 7) == 5 and (y % 4) == 2 then return "g" end
  return "h"
end
local function grass(x, y)
  if (x * 7 + y * 5) % 23 == 0 then return "g" end
  return "G"
end

-- ---------------------------------------------------------------- generators
local function plan(top, rim)
  local set = {}
  for m = 0, 15 do
    local n, e, s, w = has(m, 1), has(m, 2), has(m, 4), has(m, 8)
    set[m] = mk(function(x, y)
      if n and y <= 1 then return grass(x, y) end
      if e and x >= 14 then return grass(x, y) end
      if w and x <= 1 then return grass(x, y) end
      if n and y == 2 then return rim end
      if e and x == 13 then return rim end
      if w and x == 2 then return rim end
      if s and y == 15 then return rim end
      return top(x, y)
    end)
  end
  local inner, corners = {}, { ne = { 15, 0 }, se = { 15, 15 }, sw = { 0, 15 }, nw = { 0, 0 } }
  for name, c in pairs(corners) do
    inner[name] = mk(function(x, y)
      local d = math.abs(x - c[1]) + math.abs(y - c[2])
      if d <= 2 then return grass(x, y) end
      if d == 3 then return rim end
      return top(x, y)
    end)
  end
  return set, inner
end

local function faceSet(top, body, lip, deep, base)
  return {
    ft = mk(function(x, y)                     -- top course: a strip of the surface, then the lip
      if y <= 1 then return top(x, y) end
      if y == 2 then return lip end
      return body(x, y - 3)
    end),
    fm = mk(function(x, y) return body(x, y) end),
    fb = mk(function(x, y)                     -- bottom course: shadow pooling on the ground
      if y >= 14 then return base end
      if y >= 12 then return deep end
      return body(x, y)
    end),
  }
end

local cliff, cliffIn = plan(rockTop, DEEP)
local canopy, canopyIn = plan(leaf, "h")
local cliffFace = faceSet(rockTop, rockBody, LIP, DEEP, BASE)
local canopyFace = faceSet(leaf, leafBody, "g", "K", "K")

local function anims(set, inner, fc, extra)
  local a = {}
  for m = 0, 15 do a[#a + 1] = { name = "t" .. m, frames = { set[m] }, dur = 1 } end
  for k, g in pairs(extra or {}) do a[#a + 1] = { name = k, frames = { g }, dur = 1 } end
  for _, n in ipairs({ "ne", "se", "sw", "nw" }) do
    a[#a + 1] = { name = "in_" .. n, frames = { inner[n] }, dur = 1 }
  end
  for _, n in ipairs({ "ft", "fm", "fb" }) do
    a[#a + 1] = { name = n, frames = { fc[n] }, dur = 1 }
  end
  return a
end

return {
  { name = "tiles_cliff", kind = "tileset", w = 16, h = 16, anims = anims(cliff, cliffIn, cliffFace) },
  { name = "tiles_canopy", kind = "tileset", w = 16, h = 16, anims = anims(canopy, canopyIn, canopyFace,
      { t0b = mk(leafAt(3, -2)), t0c = mk(leafAt(-3, 3)) }) },
}
