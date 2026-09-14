-- CASTLE LUMEN. The landmark the whole realm is arranged around: you start outside its Great Gate
-- and the endgame is getting in. These pieces are larger than the project's usual 32x32 cap, which
-- is the deliberate exception for landmark architecture (see docs/design/ART_DIRECTION.md section 1).
--
-- Everything is composed from shared masonry, crenellation and roof functions rather than typed by
-- hand, so a hundred-and-forty-pixel keep keeps the same stone as a sixteen-pixel wall segment.
--
-- Palette: pale ashlar (w highlight, L face, E mortar, k shadow, K outline), blue-slate roofs
-- (c ridge, B field, b shadow), gold finials and seals (Y o), red banners (R r).
-- Light comes from the top-left, so every block is lit on its top edge and shadowed on its right.

local function rows_of(g)
  local t = {}
  for line in (g .. "\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+", ""):gsub("%s+$", "")
    if #line > 0 then t[#t + 1] = line end
  end
  return t
end
local function mk(w, h, fn) return paint(blank(w, h), fn) end
-- over(base, top, ox, oy): paste top's opaque pixels onto base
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

-- ---------------------------------------------------------------- shared stone
-- Coursed ashlar: 4px courses, joints offset each course, lit on the top-left of every block.
local function ashlar(x, y)
  local course = math.floor(y / 4)
  local jx = (x + course * 3) % 8
  if y % 4 == 3 then return "E" end
  if jx == 0 then return "E" end
  if y % 4 == 0 and jx == 1 then return "w" end
  if (x * 7 + y * 13) % 31 == 0 then return "k" end
  if (x * 5 + y * 3) % 37 == 0 then return "w" end
  return "L"
end
-- the same stone in shadow, for recessed walls and the insides of arches
local function ashlarDark(x, y)
  local c = ashlar(x, y)
  if c == "w" then return "L" end
  if c == "L" then return "E" end
  return "k"
end
-- A battlemented top: merlons `mw` wide separated by `gw` gaps, `hh` tall, on a string course.
-- Returns a function to use inside mk(): transparent above the gaps.
local function battlement(mw, gw, hh, stone)
  local p = mw + gw
  return function(x, y)
    if y >= hh then return nil end
    if (x % p) >= mw then return nil end
    if y == 0 then return "K" end
    if (x % p) == 0 then return "K" end
    if (x % p) == mw - 1 then return "E" end
    return stone(x, y + 4)
  end
end
-- a steep conical roof `w` wide and `h` tall, blue slate, ridge highlight on the left slope
-- a steep conical roof `w` wide and `h` tall in blue slate, laid in courses, lit from the left
local function cone(w, h)
  return mk(w, h, function(x, y)
    local half = (w - 1) / 2
    local reach = half * (y + 1) / h
    local d = x - half
    if math.abs(d) > reach then return nil end
    if math.abs(d) >= reach - 1 then return "K" end
    if y >= h - 2 then return "b" end
    if y % 3 == 2 then return "b" end
    if (x + math.floor(y / 3) * 2) % 5 == 0 and y % 3 == 1 then return "b" end
    if d < -reach * 0.45 then return "c" end
    if d > reach * 0.45 then return "b" end
    return "B"
  end)
end
-- an arched window `w` x `h`. lit = a warm pane, else cold glass.
local function window(w, h, lit)
  return mk(w, h, function(x, y)
    local half = (w - 1) / 2
    local d = math.abs(x - half)
    local arch = (y < half) and (half - math.sqrt(math.max(0, half * half - (half - y) * (half - y)))) or 0
    if d > half - arch then return nil end
    if d >= half - arch - 1 or y == h - 1 then return "K" end
    if lit then
      if y >= h - 3 then return "o" end
      return (x + y) % 3 == 0 and "Y" or "o"
    end
    if y >= h - 2 then return "K" end
    return (x + y) % 4 == 0 and "b" or "k"
  end)
end
-- a hanging banner, `w` x `h`, with a gold band and a swallow tail
local function banner(w, h, main, dark)
  local cx, cy = (w - 1) / 2, math.floor(h * 0.45)
  return mk(w, h, function(x, y)
    if y == 0 then return "K" end
    if y == 1 then return "o" end                          -- the rail it hangs from
    if y >= h - 3 then                                     -- the swallow tail
      local d = math.abs(x - cx)
      if d < (h - 1 - y) then return nil end
    end
    if x == 0 or x == w - 1 then return "K" end
    local d = math.abs(x - cx) + math.abs(y - cy)
    if d <= 1 then return "Y" end                          -- a gold diamond, dead centre
    if d == 2 then return "o" end
    if x >= w - 2 then return dark end
    if x == 1 then return main end
    return main
  end)
end

-- ================================================================ curtain wall (16 x 48)
-- Tiles seamlessly left to right: 8px battlement period, 16px wall = two merlons per segment.
local WALL_W, WALL_H = 16, 48
local wall = mk(WALL_W, WALL_H, function(x, y)
  if y < 10 then return nil end
  if y < 12 then                                      -- the wall walk, a pale string course
    if y == 10 then return "K" end
    return (x % 4 == 0) and "E" or "w"
  end
  if y >= WALL_H - 4 then                             -- the plinth, battered and shadowed
    if y == WALL_H - 1 then return "K" end
    if x == 0 or x == WALL_W - 1 then return "K" end
    return (y >= WALL_H - 2) and "k" or "E"
  end
  if x == 0 then return "E" end
  return ashlar(x, y)
end)
wall = over(wall, mk(WALL_W, 10, battlement(5, 3, 10, ashlar)), 0, 0)
-- an arrow slit on every second segment, so the run of wall is not uniform
local wall_slit = over(wall, mk(2, 8, function(x, y)
  if y == 0 or y == 7 then return "K" end
  return x == 0 and "K" or "k"
end), 7, 22)

-- ================================================================ tower (32 x 80)
local TOW_W, TOW_H = 32, 80
local tower = mk(TOW_W, TOW_H, function(x, y)
  if y < 24 or y >= TOW_H then return nil end
  local inset = (y < 30) and 0 or 2                    -- the machicolated head oversails the shaft
  if x < inset or x >= TOW_W - inset then return nil end
  if y >= TOW_H - 3 then
    if y == TOW_H - 1 then return "K" end
    return "k"
  end
  if y == 24 then return "K" end
  if y >= 28 and y <= 29 then                          -- corbels under the head
    return (x % 4 < 2) and "E" or "k"
  end
  if x == inset or x == TOW_W - 1 - inset then return "K" end
  if x == inset + 1 then return "w" end
  if x >= TOW_W - 3 - inset then return "E" end        -- the shaft curves away on the right
  return ashlar(x, y)
end)
tower = over(tower, mk(TOW_W, 14, battlement(5, 3, 14, ashlar)), 0, 12)
tower = over(tower, cone(24, 16), 4, 0)
tower = over(tower, mk(3, 5, function(x, y)            -- the finial and its pennant
  if x == 1 then return "o" end
  if y < 3 and x == 2 then return "R" end
  return nil
end), 15, -3)
tower = over(tower, window(6, 10, true), 13, 36)
tower = over(tower, window(6, 10, false), 13, 54)

-- ================================================================ the Great Gate (80 x 96)
local GW, GH = 80, 96
local gate = mk(GW, GH, function(x, y)
  if y < 16 then return nil end
  -- two square flanking towers, a lower curtain between them
  local inTower = x < 24 or x >= GW - 24
  local top = inTower and 16 or 34
  if y < top then return nil end
  if y >= GH - 4 then
    if y == GH - 1 then return "K" end
    return "k"
  end
  if y == top then return "K" end
  if x == 0 or x == GW - 1 then return "K" end
  if not inTower and (x == 24 or x == GW - 25) then return "E" end
  if x == 1 or x == 25 then return "w" end
  return ashlar(x, y)
end)
-- battlements: the towers stand higher than the curtain between them
gate = over(gate, mk(24, 14, battlement(5, 3, 14, ashlar)), 0, 4)
gate = over(gate, mk(24, 14, battlement(5, 3, 14, ashlar)), GW - 24, 4)
gate = over(gate, mk(32, 12, battlement(5, 3, 12, ashlar)), 24, 24)
-- machicolations over the arch, then the arch itself, sealed
gate = over(gate, mk(32, 4, function(x, y)
  if y == 0 then return "K" end
  return (x % 4 < 2) and "E" or "k"
end), 24, 34)
local ARCH_W, ARCH_H = 26, 44
local arch = mk(ARCH_W, ARCH_H, function(x, y)
  local half = (ARCH_W - 1) / 2
  local d = math.abs(x - half)
  local rise = (y < half) and (half - math.sqrt(math.max(0, half * half - (half - y) * (half - y)))) or 0
  if d > half - rise then return nil end
  if d >= half - rise - 2 then return "k" end          -- the voussoirs, in shadow
  -- the sealed doors: banded timber with a crown seal
  if y > 10 then
    if x == math.floor(half) then return "n" end
    if (y % 8 == 0) then return "n" end
    if (y % 8 == 1) then return "N" end
    return (x + y) % 5 == 0 and "n" or "N"
  end
  return "K"
end)
arch = over(arch, mk(10, 8, function(x, y)             -- the crown seal on the doors
  if y == 0 then return (x % 3 == 1) and "Y" or nil end
  if y == 1 then return "Y" end
  if y >= 2 and y <= 4 then return (x == 0 or x == 9) and "K" or "o" end
  if y == 5 then return "Y" end
  if y == 6 then return "o" end
  return "K"
end), 8, 22)
gate = over(gate, arch, 27, GH - 4 - ARCH_H)
gate = over(gate, banner(9, 22, "R", "r"), 11, 32)
gate = over(gate, banner(9, 22, "R", "r"), GW - 20, 32)
gate = over(gate, window(6, 10, true), 8, 22)
gate = over(gate, window(6, 10, true), GW - 14, 22)

-- ================================================================ the keep (144 x 128)
local KW, KH = 144, 128
local keep = mk(KW, KH, function(x, y)
  local turret = x < 28 or x >= KW - 28
  local body = x >= 20 and x < KW - 20
  local top = turret and 26 or 46
  if not (turret or body) then return nil end
  if y < top then return nil end
  if y >= KH - 3 then
    if y == KH - 1 then return "K" end
    return "k"
  end
  if y == top then return "K" end
  if (turret and (x == 0 or x == KW - 1)) or (body and not turret and false) then return "K" end
  if x == 20 and not turret then return "E" end
  if x == KW - 21 and not turret then return "E" end
  if x == 1 or x == 21 then return "w" end
  if x >= KW - 4 then return "E" end
  return ashlar(x, y)
end)
keep = over(keep, mk(28, 16, battlement(5, 3, 16, ashlar)), 0, 12)
keep = over(keep, mk(28, 16, battlement(5, 3, 16, ashlar)), KW - 28, 12)
keep = over(keep, cone(26, 18), 1, -4)
keep = over(keep, cone(26, 18), KW - 27, -4)
-- the great hall roof: a long gable across the body
keep = over(keep, mk(KW - 40, 26, function(x, y)
  local w = KW - 40
  local half = (w - 1) / 2
  local reach = half * (y + 3) / 26
  local d = x - half
  if math.abs(d) > reach then return nil end
  if math.abs(d) >= reach - 1 then return "K" end
  if y >= 24 then return "b" end
  if y % 3 == 2 then return "b" end
  if (x + math.floor(y / 3) * 2) % 5 == 0 and y % 3 == 1 then return "b" end
  if d < -reach * 0.5 then return "c" end
  if d > reach * 0.4 then return "b" end
  return "B"
end), 20, 24)
-- the great arched window over the hall, and two rows of lit windows
keep = over(keep, window(20, 30, true), (KW - 20) / 2, 56)
for i = 0, 4 do
  keep = over(keep, window(9, 14, i % 3 ~= 1), 30 + i * 18, 94)
end
keep = over(keep, window(6, 10, true), 8, 60)
keep = over(keep, window(6, 10, false), KW - 14, 60)
keep = over(keep, banner(9, 18, "B", "b"), (KW - 9) / 2 - 22, 58)
keep = over(keep, banner(9, 18, "B", "b"), (KW - 9) / 2 + 22, 58)

-- ================================================================ spire (32 x 112)
local SW, SH = 32, 112
local spire = mk(SW, SH, function(x, y)
  if y < 34 then return nil end
  local inset = 6
  if x < inset or x >= SW - inset then return nil end
  if y >= SH - 3 then
    if y == SH - 1 then return "K" end
    return "k"
  end
  if y == 34 then return "K" end
  if x == inset or x == SW - 1 - inset then return "K" end
  if x == inset + 1 then return "w" end
  if x >= SW - inset - 3 then return "E" end
  return ashlar(x, y)
end)
spire = over(spire, mk(20, 12, battlement(4, 3, 12, ashlar)), 6, 24)
spire = over(spire, cone(20, 26), 6, 0)
spire = over(spire, mk(3, 6, function(x, y)
  if x == 1 then return "o" end
  if y < 3 and x == 2 then return "B" end
  return nil
end), 15, -5)
spire = over(spire, window(6, 12, true), 13, 48)
spire = over(spire, window(6, 12, false), 13, 70)

-- ================================================================ bastion (48 x 64)
local BW, BH = 48, 64
local bastion = mk(BW, BH, function(x, y)
  if y < 18 then return nil end
  -- a splayed, battered spur: wider at the foot than at the head
  local batter = math.floor((y - 18) / 10)
  local inset = 6 - batter
  if x < inset or x >= BW - inset then return nil end
  if y >= BH - 3 then
    if y == BH - 1 then return "K" end
    return "k"
  end
  if y == 18 then return "K" end
  if x == inset or x == BW - 1 - inset then return "K" end
  if x == inset + 1 then return "w" end
  if x >= BW - inset - 3 then return "E" end
  return ashlar(x, y)
end)
bastion = over(bastion, mk(36, 14, battlement(5, 3, 14, ashlar)), 6, 6)

-- ================================================================ town gate (48 x 48)
local TGW, TGH = 48, 48
local town_gate = mk(TGW, TGH, function(x, y)
  if y < 10 then return nil end
  local pier = x < 14 or x >= TGW - 14
  if not pier and y < 18 then return nil end
  if y >= TGH - 3 then
    if y == TGH - 1 then return "K" end
    return "k"
  end
  if (pier and y == 10) or (not pier and y == 18) then return "K" end
  if x == 0 or x == TGW - 1 then return "K" end
  if x == 1 then return "w" end
  if x >= TGW - 3 then return "E" end
  if not pier and y > 22 then return nil end           -- the road runs through
  return ashlar(x, y)
end)
town_gate = over(town_gate, mk(14, 10, battlement(4, 3, 10, ashlar)), 0, 0)
town_gate = over(town_gate, mk(14, 10, battlement(4, 3, 10, ashlar)), TGW - 14, 0)
town_gate = over(town_gate, banner(5, 14, "G", "g"), 4, 24)
town_gate = over(town_gate, banner(5, 14, "G", "g"), TGW - 9, 24)
-- the same gate with its portcullis down: the run has begun and there is no walking back
local town_gate_shut = over(town_gate, mk(20, 26, function(x, y)
  if y >= 24 then return "K" end
  if x % 4 == 0 or y % 5 == 0 then return (x + y) % 8 < 4 and "E" or "k" end
  return nil
end), 14, 20)

-- ================================================================ the Grand Stair (16 x 16, tiles)
-- Treads run east-west and tile vertically; the flanking piece carries a balustrade.
local stair = mk(16, 16, function(x, y)
  if y % 4 == 0 then return "E" end
  if y % 4 == 1 then return "w" end
  if (x * 7 + y * 5) % 23 == 0 then return "E" end
  return "L"
end)
local stair_rail = over(stair, mk(4, 16, function(x, y)
  if x == 0 or x == 3 then return "K" end
  if y % 6 == 0 then return "w" end
  return "L"
end), 0, 0)

-- ================================================================ the falls (16 x 64)
local FALL_H = 64
local fall1 = mk(16, FALL_H, function(x, y)
  local s = (x * 3 + y * 5) % 11
  if x == 0 or x == 15 then return (y % 5 == 0) and "c" or "B" end
  if y >= FALL_H - 6 then                              -- the plunge pool, churning white
    return ((x + y) % 3 == 0) and "W" or "c"
  end
  if s == 0 then return "W" end
  if s < 3 then return "c" end
  if s < 7 then return "B" end
  return "b"
end)
local fall2 = paint(shift(fall1, 0, 3), function(x, y, c) if c == "." then return "c" end end)

return {
  { name = "castle_wall", kind = "landmark", w = WALL_W, h = WALL_H,
    anims = { { name = "plain", frames = { wall }, dur = 1 }, { name = "slit", frames = { wall_slit }, dur = 1 } } },
  { name = "castle_tower", kind = "landmark", w = TOW_W, h = TOW_H,
    anims = { { name = "idle", frames = { tower }, dur = 1 } } },
  { name = "castle_gate", kind = "landmark", w = GW, h = GH,
    anims = { { name = "sealed", frames = { gate }, dur = 1 } } },
  { name = "castle_keep", kind = "landmark", w = KW, h = KH,
    anims = { { name = "idle", frames = { keep }, dur = 1 } } },
  { name = "castle_spire", kind = "landmark", w = SW, h = SH,
    anims = { { name = "idle", frames = { spire }, dur = 1 } } },
  { name = "castle_bastion", kind = "landmark", w = BW, h = BH,
    anims = { { name = "idle", frames = { bastion }, dur = 1 } } },
  { name = "town_gate", kind = "landmark", w = TGW, h = TGH,
    anims = { { name = "open", frames = { town_gate }, dur = 1 },
              { name = "shut", frames = { town_gate_shut }, dur = 1 } } },
  { name = "tiles_stair", kind = "tileset", w = 16, h = 16,
    anims = { { name = "tread", frames = { stair }, dur = 1 }, { name = "rail", frames = { stair_rail }, dur = 1 } } },
  { name = "waterfall", kind = "landmark", w = 16, h = FALL_H,
    anims = { { name = "flow", frames = { fall1, fall2 }, dur = 0.22 } } },
}
