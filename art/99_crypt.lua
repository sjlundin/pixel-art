-- THE CRYPT. The showcase dungeon: cool slate-blue stone, warm torchlight, teal rune and moss accents.
-- Read like an A Link to the Past palace in this game's own palette: dark wall tops, lit brick faces,
-- flat flagstone floors (mostly one colour), props outlined in K. Light comes from the top-left.
--
-- Stone ramp: w rim / L lit face / E floor + mortar on faces / k mortar + shadow / K outline.
-- Accents: O o Y R flame and gold, c B b rune, g h G moss, N n t s clay and wood, P Z u v summoning.

local function rows_of(g)
  local t = {}
  for line in (g .. "\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+", ""):gsub("%s+$", "")
    if #line > 0 then t[#t + 1] = line end
  end
  return t
end
local function mk(w, h, fn) return paint(blank(w, h), fn) end
-- over(base, top, ox, oy): paste top's opaque pixels onto base at (ox, oy)
local function over(base, top, ox, oy)
  local rt = rows_of(top)
  return paint(base, function(x, y)
    local ty, tx = y - oy + 1, x - ox + 1
    if rt[ty] and tx >= 1 and tx <= #rt[ty] then
      local c = rt[ty]:sub(tx, tx)
      if c ~= "." then return c end
    end
  end)
end
local function dots(base, pts)
  return paint(base, function(x, y)
    for _, p in ipairs(pts) do if p[1] == x and p[2] == y then return p[3] end end
  end)
end

-- ================================================================ floor
-- One 16x16 flagstone per tile: k joint on the right and bottom, a lit L lip on the top edge.
local function floorA(x, y)
  if x == 15 or y == 15 then return "k" end
  if y == 0 then return "L" end
  return "E"
end
local floor_a = dots(mk(16, 16, floorA), { {4, 9, "k"}, {11, 4, "k"}, {12, 4, "L"} })
-- variant: the same slab split into two half-slabs (joint along y = 7)
local floor_b = dots(mk(16, 16, function(x, y)
  if y == 7 then return (x == 15) and "k" or "k" end
  if y == 8 and x < 15 then return "L" end
  return floorA(x, y)
end), { {9, 11, "k"}, {3, 3, "k"} })
-- crack: a k fissure from a chipped corner, the chip itself a K pit with a lit lip
local floor_crack = over(mk(16, 16, floorA), [[
................
................
................
..........k.....
.........k......
.........k......
........kk......
.......k........
.......k..kk....
......kk....k...
.....k..........
....k...........
..kkk...........
.kKk............
kKKk............

................
]], 0, 0)
-- shadow cast by the wall face above: the top four rows one step darker
local floor_shadow = paint(floor_a, function(x, y, ch)
  if y <= 1 then return (ch == "k") and "K" or "k" end
  if y <= 3 then return (ch == "k" or x == 15) and "K" or "k" end
end)
-- rune: an inlaid ring with spokes that meet the neighbouring tiles' spokes (a lattice of circles
-- when laid 3x3), a diamond at its centre. Channels are B lit c on the top-left, b groove inside.
local floor_rune = paint(mk(16, 16, floorA), function(x, y, ch)
  local dx, dy = x - 7, y - 7
  local d = math.sqrt(dx * dx + dy * dy)
  if d >= 4.5 and d < 5.6 then return (dx + dy < -3) and "c" or "B" end
  if d >= 3.6 and d < 4.5 then return "k" end
  if (x == 7 and (y <= 2 or y >= 12)) or (y == 7 and (x <= 2 or x >= 12)) then return "b" end
  if math.abs(dx) + math.abs(dy) <= 1 then return (dx == 0 and dy == 0) and "c" or "B" end
  if math.abs(dx) == 1 and math.abs(dy) == 1 then return "k" end
end)

-- ================================================================ walls
-- wall top: dark slate blocks 8x4 in a running bond, K joints, a faint E lit edge on each block
local function wallTop(x, y)
  local course = math.floor(y / 4)
  local jx = (x + (course % 2) * 4) % 8
  if y % 4 == 3 then return "K" end
  if jx == 7 then return "K" end
  if y % 4 == 0 and jx < 3 then return "E" end
  return "k"
end
local wall_top = mk(16, 16, wallTop)
-- wall face: a w cap rim that meets the top's last K joint, the cap's underside, then three courses
-- of L brick with E mortar, a k foot where the floor shadow starts.
local function wallFace(x, y)
  if y == 0 then return "w" end
  if y == 1 then return "L" end
  if y == 2 then return "E" end
  if y == 3 then return "k" end
  if y == 15 then return "k" end
  local c = math.floor((y - 4) / 4); local r = (y - 4) % 4
  local jx = (x + (c % 2) * 4 + 2) % 8
  if r == 3 then return "E" end
  if jx == 0 then return "E" end
  if r == 0 and (jx == 1 or jx == 2) then return "w" end
  if r == 2 and jx == 7 then return "E" end
  return "L"
end
local wall_face = mk(16, 16, wallFace)
-- variant: a moss drip from the cap and a moss tuft at the foot (no crack-like mark: a secret wall's hairline must be the only one)
local wall_face_b = over(wall_face, [[
................
........gGGgg...
........hgggh...
.........hgh....
.........h.h....
.........h......
................
................
................
................
................
................
...........g....
..........ghg...
.........hgGgh..
................
]], 0, 0)

-- ================================================================ doors
-- horizontal wall (2 tiles tall): wall-top stone above, brick face below, a round arch in front
local DW, DH = 32, 32
local ACX, ACY = 15.5, 20
local function archClass(x, y)
  local dx, dy = x - ACX, y - ACY
  local d = math.sqrt(dx * dx + dy * dy)
  if (y >= ACY and x >= 8 and x <= 23) or (y < ACY and d <= 8.2) then return "in" end
  if (y < ACY and d <= 12.2) then return "ring" end
  if y >= ACY and ((x >= 4 and x <= 7) or (x >= 24 and x <= 27)) then return "jamb" end
  return "out"
end
local function doorFrame(x, y)
  local cl = archClass(x, y)
  if cl == "out" then
    if y < 16 then return wallTop(x % 16, y) end
    return wallFace(x % 16, y - 16)
  end
  if cl == "in" then return "K" end
  -- frame stone: K against the wall, k against the dark opening
  local function c(ax, ay) return archClass(ax, ay) end
  if c(x - 1, y) == "out" or c(x + 1, y) == "out" or c(x, y - 1) == "out" then return "K" end
  if c(x - 1, y) == "in" or c(x + 1, y) == "in" or c(x, y - 1) == "in" then return "k" end
  if cl == "ring" then
    -- keystone at the crown
    if x >= 14 and x <= 17 then
      if x == 14 or x == 17 then return "K" end
      if y <= 9 then return "w" end
      return "L"
    end
    -- radial joints: five voussoirs a side
    local a = math.atan(ACY - y, x - ACX)
    local seg = a / (math.pi / 6)
    if math.abs(seg - math.floor(seg + 0.5)) < 0.12 and math.floor(seg + 0.5) ~= 3 then return "E" end
    local dx, dy = x - ACX, y - ACY
    local d = math.sqrt(dx * dx + dy * dy)
    if d > 11.2 then return (dx < 0) and "w" or "L" end
    return (dx < 0) and "L" or "E"
  end
  -- jambs: 4-row courses, lit top-left, shaded right
  local r = (y - ACY) % 4
  local lx = (x >= 24) and (x - 24) or (x - 4)
  if r == 3 then return "E" end
  if lx == 3 then return "E" end
  if r == 0 then return "w" end
  return "L"
end
local door_base = mk(DW, DH, doorFrame)
door_base = over(door_base, [[
..cc
.cBb
..b.
]], 14, 9)
-- passage floor glimpsed at the bottom of the opening
local function passage(x, y, ch)
  if archClass(x, y) ~= "in" then return nil end
  if y >= 29 then return (x % 8 == 3) and "K" or "k" end
  if y == 28 then return "k" end
end
local door_dark = paint(door_base, passage)
-- portcullis: 2px bars every 4 px and two crossbars; `drop` = how far the bottom tips reach (y)
local function bars(base, drop)
  return paint(base, function(x, y, ch)
    if archClass(x, y) ~= "in" or y > drop then return nil end
    local off = 31 - drop
    local yy = y + off
    local bx = (x - 9) % 4
    local onBar = x >= 9 and x <= 22 and (bx == 0 or bx == 1)
    if (yy == 17 or yy == 18 or yy == 25 or yy == 26) and x >= 8 and x <= 23 then
      if onBar then return (bx == 0) and "w" or "L" end
      return (yy == 17 or yy == 25) and "L" or "E"
    end
    if onBar then
      if y == drop then return (bx == 0) and "E" or nil end   -- spike tip
      return (bx == 0) and "L" or "E"
    end
  end)
end
local door_open = bars(door_dark, 14)
local door_closed = bars(door_base, 31)
-- floor shadow line under the closed bars so they sit on the threshold
local door_shut1 = bars(door_dark, 19)
local door_shut2 = bars(door_dark, 25)
-- locked: oak planks banded in iron with a big gold lock plate
local door_locked = paint(door_base, function(x, y, ch)
  if archClass(x, y) ~= "in" then return nil end
  if archClass(x, y - 1) ~= "in" or archClass(x - 1, y) ~= "in" or archClass(x + 1, y) ~= "in" then return "K" end
  if y == 17 or y == 27 then return "k" end
  if y == 18 or y == 28 then return ((x - 9) % 4 == 1) and "L" or "k" end
  local px = (x - 8) % 4
  if px == 3 then return "n" end
  if px == 0 and y < 31 then return "t" end
  return "N"
end)
door_locked = over(door_locked, [[
KKKKKKKK
KYYYYYoK
KYooooaK
KYoKKosK
KYoKKosK
KYooKosK
KYoKKosK
KossssaK
KKKKKKKK
]], 12, 20)

-- vertical wall (1 tile thick), seen from above: jamb stones top and bottom, the passage between
local function vClass(x, y)
  if y >= 7 and y <= 24 then return "in" end
  if (y >= 2 and y <= 6) or (y >= 25 and y <= 29) then return "jamb" end
  return "out"
end
local function vFrame(x, y)
  local cl = vClass(x, y)
  if cl == "out" then return wallTop(x, y % 16) end
  if cl == "in" then
    if y <= 8 then return "K" end
    if x == 7 or y == 16 then return "K" end
    return "k"
  end
  if y == 2 or y == 29 or x == 0 or x == 15 then return "K" end
  if x == 7 then return "E" end
  if y == 3 or y == 25 then return "w" end
  if y == 6 or y == 28 then return "E" end
  return (x == 14 or x == 6) and "E" or "L"
end
local vdoor_base = mk(16, 32, vFrame)
local vdoor_open = vdoor_base
local vdoor_closed = paint(vdoor_base, function(x, y, ch)
  -- a dense iron grille: 2px bars with 1px gaps, two riveted straps, spiked ends in the jambs
  if vClass(x, y) ~= "in" then return nil end
  if x == 0 or x == 15 then return "K" end
  local by = (y - 7) % 3
  local onBar = by == 1 or by == 2
  if x == 3 or x == 4 or x == 11 or x == 12 then
    if onBar then return (by == 1 and (x == 3 or x == 11)) and "L" or "k" end
    return "k"
  end
  if onBar then
    if x == 1 or x == 14 then return "E" end
    return (by == 1) and "L" or "E"
  end
  return "K"
end)
local vdoor_locked = paint(vdoor_base, function(x, y, ch)
  if vClass(x, y) ~= "in" then return nil end
  if x == 0 or x == 15 or y == 7 or y == 24 then return "K" end
  if x == 3 or x == 12 then return "k" end
  if x == 4 or x == 13 then return ((y - 8) % 4 == 1) and "L" or "k" end
  local py = (y - 8) % 4
  if py == 3 then return "n" end
  if py == 0 then return "t" end
  return "N"
end)
vdoor_locked = over(vdoor_locked, [[
KKKKKK
KYYYoK
KYKKoK
KYKKsK
KoKosK
KossaK
KKKKKK
]], 5, 13)

-- ================================================================ torch (wall sconce)
local torch_base = [[
................
................
................
................
................
................
................
................
................
................
...KwLLLLLLEK...
....KEEEEEEK....
.....KkkkkK.....
......KEEK......
......KkkK......
.....KKEEKK.....
]]
local function torch(flame)
  return over(over(torch_base, flame, 0, 0), "...KOoYWWYoOK...", 0, 9)
end
local torch1 = torch([[
........R.......
.......RO.......
.......ROR......
......ROoR......
.....ROooOR.....
.....OoYYoO.....
....ROoYWYoR....
....OoYWWYoO....
....OoYWWYoO....
]])
local torch2 = torch([[
......R.........
......RR........
......ROR.......
.....ROoR.......
.....ROoOR......
....ROoYoOR.....
....OoYYWYoR....
....OoYWWYoO....
....OoYWWYoO....
]])
local torch3 = torch([[
.........o......
................
........RR......
.......ROR......
......ROoOR.....
.....ROoYoOR....
....ROoYWYoO....
....OoYWWYoO....
....OoYWWYoO....
]])

-- ================================================================ pot
local pot = [[
................
................
................
.....KKKKKK.....
....KttttttK....
...KtKKKKKKsK...
...KStttttssK...
....KnnnnnnK....
...KNtNNNNNnK...
..KNtSNNNNNNnK..
..KNtNNNNNNNnK..
..KnnnnnnnnnnK..
..KnNNNNNNNnnK..
...KnnNNNnnnK...
....KKKKKKKK....
................
]]
local pot_broken = [[
................
................
................
................
................
................
................
................
................
................
................
.....KKKK.......
....KttssK..KK..
...KNNnnK..KNnK.
..KNtNnK.KK.KK..
...KKKK.KNK.....
]]

-- ================================================================ big chest (28x20 on a 32x32 canvas)
local CX0, CX1 = 2, 29
local function chestBody(x, y)
  -- front of the box, rows 20..31
  if x < CX0 or x > CX1 then return nil end
  if x == CX0 or x == CX1 or y == 31 then return "K" end
  if y == 20 then return "K" end
  local band = (x >= 6 and x <= 8) or (x >= 23 and x <= 25)
  if y == 29 or y == 30 then return (y == 29) and "o" or "s" end
  if band then return (x == 6 or x == 23) and "Y" or ((x == 8 or x == 25) and "s" or "o") end
  if y == 21 then return "N" end
  if (y - 21) % 4 == 3 then return "D" end
  return (x == CX1 - 1) and "D" or "n"
end
local function chestLid(x, y)
  -- closed lid, rows 12..19: rounded top, lit wood, gold trim along the front edge
  if x < CX0 or x > CX1 then return nil end
  if y == 12 then return (x <= CX0 + 1 or x >= CX1 - 1) and nil or "K" end
  if (x == CX0 or x == CX1) and y == 13 then return nil end
  if x == CX0 + 1 and y == 13 or x == CX1 - 1 and y == 13 then return "K" end
  if x == CX0 or x == CX1 then return "K" end
  if y == 19 then return (x % 2 == 0) and "Y" or "o" end
  local band = (x >= 6 and x <= 8) or (x >= 23 and x <= 25)
  if band then return (x == 6 or x == 23 or y == 13) and "Y" or ((x == 8 or x == 25) and "s" or "o") end
  if y == 13 then return "t" end
  if y == 14 then return "N" end
  if y == 18 then return "n" end
  return (x == CX1 - 1) and "n" or "N"
end
local chest_closed = mk(32, 32, function(x, y)
  if y >= 20 then return chestBody(x, y) end
  if y >= 12 then return chestLid(x, y) end
end)
-- lock plate with the teal gem, straddling lid and body
chest_closed = over(chest_closed, [[
.KKKKKK.
KYYYYYoK
KYccBBsK
KYcBbbsK
KoBbbbsK
KossssaK
.KoKKsK.
..KKKK..
]], 12, 17)
-- open: the lid stands up behind (its inside, dark with gold bands), the box mouth glows
local chest_open = mk(32, 32, function(x, y)
  if y >= 20 then return chestBody(x, y) end
  if x < CX0 or x > CX1 then return nil end
  if y >= 15 then
    -- inner rim and glowing hoard
    if x == CX0 or x == CX1 then return "K" end
    if y == 15 then return (x % 2 == 0) and "Y" or "o" end
    if x == CX0 + 1 or x == CX1 - 1 then return "D" end
    -- dark box interior lit from a glowing centre
    local d = math.abs(x - 15.5) / 2 + math.abs(y - 18.5)
    if d < 2.6 then return "W" end
    if d < 4.2 then return "Y" end
    if d < 5.8 then return "o" end
    if d < 7.4 then return "O" end
    return (y == 16) and "D" or "n"
  end
  if y >= 3 then
    -- raised lid (inside face), slightly narrower at the top
    if y == 3 then return (x <= CX0 + 1 or x >= CX1 - 1) and nil or "K" end
    if x == CX0 or x == CX1 then return "K" end
    if y == 14 then return "K" end
    local band = (x >= 6 and x <= 8) or (x >= 23 and x <= 25)
    if band then return (x == 6 or x == 23) and "o" or "s" end
    if y == 4 then return "N" end
    return (y % 3 == 0) and "D" or "n"
  end
end)
chest_open = over(chest_open, [[
.KKKKKK.
KYccBBsK
KoBbbbsK
KossssaK
.KoKKsK.
..KKKK..
]], 12, 19)
-- light spilling up out of the box
chest_open = paint(chest_open, function(x, y, ch)
  -- light from the hoard washing up the inside of the raised lid
  if y >= 5 and y <= 13 and ch ~= "K" then
    local lift = { n = "N", D = "n", N = "t", o = "Y", s = "o" }
    local d = math.abs(x - 15.5)
    if d < (y - 3) * 0.9 and d < 7 then return lift[ch] end
  end
end)

-- ================================================================ guardian statue (16x32)
-- An owl-knight: ear tufts, deep eye rings (teal glints), wings folded like a cloak around a
-- sword planted point-down, standing on a mossy plinth.
local statue = [[
................
..KK........KK..
..KwKKKKKKKKEK..
.KLwLLLLLLLLLEK.
.KLLwwwLLwwwLEK.
.KLwKKwLLwKKwEK.
.KLwKcwKKwcKwEK.
.KLLwwwKKwwwLEK.
.KLLLLLLKLLLEEK.
..KLLLLLLLLLEK..
..KELLLLLLLEkK..
.KLKEwLwwLwEKkK.
KLwKELwLLwLEKkLK
KLLKEEKwwKEEKkLK
KLwKKwwwwwwKKkLK
KLLKEKKLEKKEKkLK
KLwKEEKLEKEEKkLK
KLLKEEKLEKEEKkLK
KLwKEEKLEKEEKkLK
.KLKEEKLEKEEKkK.
.KLwKEKLEKEKkkK.
..KKwKKwEKKwKK..
..KKKKKKKKKKKK..
.KwwwwwwwwwwwLK.
.KLLLLLLLLLLLEK.
.KEEEEEEEEEEEkK.
..KLLLLLLLLLEK..
..KLwLLLgLLLEK..
..KLLLLggLLLEK..
..KLLLhgGgLLEK..
.KKKKKKKKKKKKKK.
................
]]

-- ================================================================ stairs up (exit), 32x32
local stairs = mk(32, 32, function(x, y)
  -- parapets
  if x <= 4 or x >= 27 then
    if x == 0 or x == 31 or y == 31 then return "K" end
    if x == 4 or x == 27 then return "K" end
    if y == 0 then return "K" end
    local lx = (x <= 4) and x or (x - 27)
    if (y - 1) % 6 == 5 then return "E" end
    if (y - 1) % 6 == 0 then return (lx <= 2) and "w" or "L" end
    if x >= 27 then return (lx == 3) and "E" or "L" end
    return (lx == 3) and "E" or "L"
  end
  if y == 31 then return "K" end
  -- daylight beyond the top step
  if y <= 3 then
    if y == 0 then return "K" end
    return (y == 1) and "w" or "W"
  end
  -- seven steps, each a 2-row tread over a 2-row riser, brighter as they climb toward the light
  local i = math.floor((31 - y) / 4)        -- 0 = nearest (lowest)
  local r = (31 - y) % 4                    -- 0..1 riser, 2..3 tread
  local tread = { "E", "E", "E", "L", "L", "L", "w" }
  local nose  = { "L", "L", "L", "w", "w", "w", "W" }
  local riser = { "k", "k", "k", "E", "E", "E", "L" }
  i = math.min(i, 6)
  if (x + i * 5) % 11 == 0 and r >= 1 then return (r == 1) and "K" or "k" end   -- block joints
  if r == 3 then return nose[i + 1] end                                       -- lit nosing
  if r == 2 then return tread[i + 1] end
  if r == 1 then return riser[i + 1] end
  return "K"                                                                -- shadow under the nosing
end)
-- side shadow cast by the left parapet on the steps
stairs = paint(stairs, function(x, y, ch)
  if x == 5 and y > 3 and y < 31 then
    if ch == "W" or ch == "w" then return "L" elseif ch == "L" then return "E" elseif ch == "E" then return "k" end
  end
end)

-- ================================================================ overworld entrance, 32x32
-- A sunken stair cut into the meadow: a weathered lintel on two stubby pillars at the back, low
-- kerb walls either side, steps dropping north under the lintel into black. Open at the bottom:
-- the nearest step is level with the grass, so it reads as somewhere you walk into.
local function entClass(x, y)
  if y >= 2 and y <= 7 and x >= 2 and x <= 29 then return "lintel" end
  if y >= 8 and y <= 21 and ((x >= 3 and x <= 8) or (x >= 23 and x <= 28)) then return "pillar" end
  if y >= 22 and y <= 29 and ((x >= 4 and x <= 8) or (x >= 23 and x <= 27)) then return "wall" end
  if x >= 9 and x <= 22 and y >= 8 and y <= 29 then return "pit" end
  return "out"
end
local entrance = mk(32, 32, function(x, y)
  local cl = entClass(x, y)
  if cl == "out" then
    if entClass(x - 1, y) ~= "out" or entClass(x + 1, y) ~= "out" or entClass(x, y - 1) ~= "out" or entClass(x, y + 1) ~= "out" then
      if entClass(x, y - 1) == "pit" then return nil end      -- the bottom step meets the grass
      return "K"
    end
    return nil
  end
  if cl ~= "pit" then
    for _, n in ipairs({ { x - 1, y }, { x + 1, y }, { x, y - 1 }, { x, y + 1 } }) do
      local nc = entClass(n[1], n[2])
      if nc ~= cl and nc ~= "out" then return "K" end
    end
  end
  if cl == "lintel" then
    if y == 3 then return (x - 2) % 9 == 0 and "E" or "w" end
    if y == 6 then return "E" end
    if (x - 2) % 9 == 0 then return "E" end
    return "L"
  end
  if cl == "pillar" then
    local lx = (x >= 23) and (x - 23) or (x - 3)
    if y == 8 then return "E" end                   -- shadow under the lintel
    if y == 15 then return (lx <= 2) and "E" or "k" end
    if lx == 1 then return "w" end
    if lx == 4 then return "E" end
    return "L"
  end
  if cl == "wall" then
    local ry = (y - 22) % 4
    local lx = (x >= 23) and (x - 23) or (x - 4)
    if ry == 3 then return "E" end
    if ry == 0 and lx <= 2 then return "w" end
    if lx == 3 and ry ~= 0 then return "E" end
    return "L"
  end
  -- pit: darkness under the lintel, then five treads climbing toward the viewer and the light
  if y <= 13 then return "K" end
  local i = math.floor((29 - y) / 3)       -- 0 = the nearest, highest step
  local r = (29 - y) % 3                   -- 2 = lit nosing, 1..0 tread
  i = math.min(i, 4)
  local nose = { "w", "L", "E", "k", "k" }
  local tread = { "L", "E", "k", "k", "K" }
  local c = (r == 2) and nose[i + 1] or tread[i + 1]
  if r == 0 and i >= 1 then c = (i >= 3) and "K" or "k" end
  if x == 9 or x == 22 then
    local dark = { w = "L", L = "E", E = "k", k = "K", K = "K" }
    c = dark[c]
  end
  return c
end)
-- moss and grass creeping over the stone, tufts round the foot
entrance = over(entrance, [[
................................
.......................gG.......
...gGg................gGgg......
....g...................g.......
................................
................................
................................
................................
................................
..g.............................
................................
................................
................................
................................
................................
.........................h......
................................
................................
..g............................g
..G............................G
................................
................................
................................
...g............................
...G............................
................................
...............................g
....g......................g..gG
..gGg......................Gg.g.
.gGhg.......................gGg.
GgGgG.......................gGgG
.g.g........................g.g.
]], 0, 0)
-- The sealed stair (until the King falls, src/game/field.js): a plank door at the foot of the steps, two iron
-- bands, and the King's spores grown over the join as a purple crust with a keyhole, a few specks creeping out.
local entrance_sealed = over(entrance, [[
KKKKKKKKKKKKKK
KtttntttttnttK
KNNNnNNNNnNNNK
KkEEEEEEEEEEkK
KNNNnvPPvnNNNK
KNNNvPuuPvNNNK
KkEEvPuPPvEEkK
KNNNvPPKPvNNNK
KNNNnvPKvnNNNK
KNNNnNvvNnNNNK
KkEEEEEEEEEEkK
KNNNnNNNNnNNNK
KnnnnnnnnnnnnK
KKKKKKKKKKKKKK
]], 9, 8)
entrance_sealed = dots(entrance_sealed, { { 7, 12, "P" }, { 6, 13, "v" }, { 7, 14, "u" }, { 24, 10, "P" }, { 25, 9, "v" },
  { 15, 5, "P" }, { 16, 5, "u" }, { 12, 24, "v" }, { 19, 26, "P" } })

-- ================================================================ heart container (16x16)
local heart1 = [[
................
...KKK....KKK...
..KoooK..KoooK..
.KoRRRoKKoRRRoK.
.KoWWRRooRRRRoK.
KoRWSRRRRRRRRRoK
KoRWRRRRRRRRRroK
KoRRRRRRRRRRrroK
.KoRRRRRRRRrroK.
.KoRRRRRRRrrroK.
..KoRRRRRrrroK..
...KoRRRrrroK...
....KoRrrroK....
.....KorroK.....
......KooK......
.......KK.......
]]
local heart2 = paint(heart1, function(x, y, ch)
  if ch == "o" and (y <= 3 or (x <= 2 and y <= 7)) then return "Y" end
  if ch == "W" and y == 4 and x == 4 then return "W" end
end)
heart2 = dots(heart2, { {12, 4, "S"}, {4, 2, "W"} })

-- ================================================================ summoning sigil (16x16, 4 frames)
local function sig(fn) return mk(16, 16, function(x, y)
  local dx, dy = x - 7.5, y - 7.5
  return fn(x, y, dx, dy, math.sqrt(dx * dx + dy * dy), math.atan(dy, dx))
end) end
local function onLine(x, y, ax, ay, bx, by)
  -- 1px Bresenham-ish membership test
  local vx, vy = bx - ax, by - ay
  local len2 = vx * vx + vy * vy
  local t = ((x - ax) * vx + (y - ay) * vy) / len2
  if t < 0 or t > 1 then return false end
  local px, py = ax + t * vx, ay + t * vy
  return (x - px) ^ 2 + (y - py) ^ 2 <= 0.30
end
local function tri(x, y, rot)
  local p = {}
  for i = 0, 2 do
    local a = rot + i * 2 * math.pi / 3
    p[i + 1] = { 7.5 + 5 * math.cos(a), 7.5 + 5 * math.sin(a) }
  end
  return onLine(x, y, p[1][1], p[1][2], p[2][1], p[2][2]) or onLine(x, y, p[2][1], p[2][2], p[3][1], p[3][2]) or onLine(x, y, p[3][1], p[3][2], p[1][1], p[1][2])
end
local sigil1 = sig(function(x, y, dx, dy, d, a)
  if d >= 5.6 and d < 6.6 and math.floor((a + math.pi) / (math.pi / 6)) % 2 == 0 then return "v" end
  if d < 1.2 then return "v" end
end)
local sigil2 = sig(function(x, y, dx, dy, d, a)
  if d >= 6.0 and d < 7.2 then return "P" end
  if d >= 5.0 and d < 6.0 then return "v" end
  if d < 1.6 then return "P" end
end)
local sigil3 = sig(function(x, y, dx, dy, d, a)
  if d >= 6.0 and d < 7.4 then return (math.floor((a + math.pi) / (math.pi / 4)) % 2 == 0) and "Z" or "P" end
  if d >= 5.2 and d < 6.0 then return "v" end
  if tri(x, y, -math.pi / 2) or tri(x, y, math.pi / 2) then return "u" end
  if d < 1.6 then return "Z" end
end)
local sigil4 = sig(function(x, y, dx, dy, d, a)
  if d >= 6.4 and d < 7.6 then return "u" end
  if d >= 5.6 and d < 6.4 then return "Z" end
  if d < 2.2 then return "W" end
  if d < 3.4 then return "u" end
  if d < 4.6 and (math.abs(dx) < 0.6 or math.abs(dy) < 0.6) then return "Z" end
  if tri(x, y, -math.pi / 2) or tri(x, y, math.pi / 2) then return "P" end
end)

return {
  { name = "crypt_tiles", kind = "tileset", w = 16, h = 16, anims = {
      { name = "floor_a", frames = { floor_a }, dur = 1 },
      { name = "floor_b", frames = { floor_b }, dur = 1 },
      { name = "floor_crack", frames = { floor_crack }, dur = 1 },
      { name = "floor_shadow", frames = { floor_shadow }, dur = 1 },
      { name = "floor_rune", frames = { floor_rune }, dur = 1 },
      { name = "wall_top", frames = { wall_top }, dur = 1 },
      { name = "wall_face", frames = { wall_face }, dur = 1 },
      { name = "wall_face_b", frames = { wall_face_b }, dur = 1 },
  } },
  { name = "crypt_door_h", kind = "prop", w = 32, h = 32, anims = {
      { name = "open", frames = { door_open }, dur = 1 },
      { name = "closed", frames = { door_closed }, dur = 1 },
      { name = "locked", frames = { door_locked }, dur = 1 },
      { name = "shut", frames = { door_shut1, door_shut2, door_closed }, dur = 0.08, loop = false },
  } },
  { name = "crypt_door_v", kind = "prop", w = 16, h = 32, anims = {
      { name = "open", frames = { vdoor_open }, dur = 1 },
      { name = "closed", frames = { vdoor_closed }, dur = 1 },
      { name = "locked", frames = { vdoor_locked }, dur = 1 },
  } },
  { name = "crypt_torch", kind = "prop", w = 16, h = 16, anims = {
      { name = "burn", frames = { torch1, torch2, torch3 }, dur = 0.12 },
  } },
  { name = "crypt_pot", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { pot }, dur = 1 },
      { name = "broken", frames = { pot_broken }, dur = 1 },
  } },
  { name = "crypt_bigchest", kind = "prop", w = 32, h = 32, anims = {
      { name = "closed", frames = { chest_closed }, dur = 1 },
      { name = "open", frames = { chest_open }, dur = 1 },
  } },
  { name = "crypt_statue", kind = "prop", w = 16, h = 32, anims = {
      { name = "idle", frames = { statue }, dur = 1 },
  } },
  { name = "crypt_stairs", kind = "prop", w = 32, h = 32, anims = {
      { name = "idle", frames = { stairs }, dur = 1 },
  } },
  { name = "crypt_entrance", kind = "prop", w = 32, h = 32, anims = {
      { name = "idle", frames = { entrance }, dur = 1 },
      { name = "sealed", frames = { entrance_sealed }, dur = 1 },
  } },
  { name = "crypt_heart", kind = "pickup", w = 16, h = 16, anims = {
      { name = "idle", frames = { heart1, heart2 }, dur = 0.4 },
  } },
  { name = "crypt_sigil", kind = "fx", w = 16, h = 16, anims = {
      { name = "rise", frames = { sigil1, sigil2, sigil3, sigil4 }, dur = 0.1, loop = false },
  } },
}
