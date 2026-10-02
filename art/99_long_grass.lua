-- LONG GRASS. A Link to the Past style cuttable grass for the meadow: dense clumps of tall blades,
-- darker and more saturated than the meadow ground (g body, G lit tips, h roots) with a soft a
-- shadow at their feet so they stand up out of the ground. Each tile holds two rows of clumps that
-- keep a 1px margin, so ground shows between neighbours and patches of any shape tile without seams;
-- three variants place the clumps differently to hide the grid. `stubble` is what a cut leaves.

local function mk(w, h, fn) return paint(blank(w, h), fn) end

-- deterministic little generator per variant
local function rng(seed)
  local s = seed
  return function(n) s = (s * 1103515245 + 12345) % 2147483648; return math.floor(s / 65536) % n end
end

-- one clump: a fan of pointed blades out of a narrow root at (cx, by). Blades are g with a G point
-- (left-hand blades catch the light further down), right-hand blades shade to h toward the root.
-- The whole clump is ringed in h so overlapping clumps stay separate shapes, not noise.
local FANS = {
  [false] = { { -3, 6 }, { -1, 8 }, { 1, 7 }, { 3, 5 } },
  [true]  = { { -4, 5 }, { -2, 8 }, { 0, 9 }, { 2, 7 }, { 4, 5 } },
}
local function clump(px, cx, by, r, wide)
  local mine = {}
  for y = 0, 15 do mine[y] = {} end
  for i, bl in ipairs(FANS[wide and true or false]) do
    local off, tall = bl[1], bl[2] - r(2)
    for k = 0, tall - 1 do
      local t = k / (tall - 1)
      local x = cx + math.floor(off * (0.3 + 0.7 * t) + 0.5)
      local y = by - k
      if y >= 0 and x >= 0 and x <= 15 then
        local c = "g"
        if k == tall - 1 then c = "G"
        elseif off < 0 and k == tall - 2 then c = "G"
        elseif off > 0 and k < tall - 3 then c = "h"
        elseif k <= 1 then c = "h" end
        mine[y][x] = c
      end
    end
  end
  -- h ring around the clump (not over an earlier clump's blades: this one sits in front)
  for y = 0, 15 do for x = 0, 15 do
    if mine[y][x] == nil then
      local n = (mine[y][x - 1] or mine[y][x + 1] or (y > 0 and mine[y - 1][x]) or (y < 15 and mine[y + 1][x]))
      if n and y > by - 5 then px[y][x] = "h" end
    end
  end end
  for y = 0, 15 do for x = 0, 15 do if mine[y][x] then px[y][x] = mine[y][x] end end end
  for dx = -2, 2 do                                   -- soft shadow at the root
    local x = cx + dx
    if x >= 0 and x <= 15 and by + 1 <= 15 and px[by + 1][x] == nil then px[by + 1][x] = "a" end
  end
end

local function tuft(seed, spots)
  local px = {}
  for y = 0, 15 do px[y] = {} end
  local r = rng(seed)
  table.sort(spots, function(a, b) return a[2] < b[2] end)   -- back row first (3/4 view)
  for _, s in ipairs(spots) do clump(px, s[1], s[2], r, s[3]) end
  return mk(16, 16, function(x, y) return px[y][x] end)
end

local tuft_a = tuft(11, { { 4, 8, true }, { 12, 7 }, { 8, 14, true }, { 2, 14 }, { 14, 13 } })
local tuft_b = tuft(23, { { 3, 7 }, { 10, 8, true }, { 5, 14, true }, { 12, 14 } })
local tuft_c = tuft(37, { { 7, 7, true }, { 13, 9 }, { 2, 10 }, { 10, 14, true }, { 4, 14 } })

-- what a cut leaves: a lighter scuff of ground, short stalks with pale cut tops
local stubble = [[
................
................
................
...G.G..........
..GhGgG.........
...GGG..........
................
................
................
......G...G.....
...G..g.G.g..G..
...h.GhGgGhG.h..
..GGGGGGhGGGGG..
...GGgGGGGGgG...
................
................
]]
stubble = mk(16, 16, function(x, y)
  local rows = {}
  for line in (stubble .. "\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+", ""):gsub("%s+$", "")
    if #line > 0 then rows[#rows + 1] = line end
  end
  local c = rows[y + 1] and rows[y + 1]:sub(x + 1, x + 1) or "."
  if c == "" then c = "." end
  return (c ~= ".") and c or nil
end)

return {
  { name = "long_grass", kind = "tileset", w = 16, h = 16, anims = {
      { name = "tuft_a", frames = { tuft_a }, dur = 1 },
      { name = "tuft_b", frames = { tuft_b }, dur = 1 },
      { name = "tuft_c", frames = { tuft_c }, dur = 1 },
      { name = "stubble", frames = { stubble }, dur = 1 },
  } },
}
