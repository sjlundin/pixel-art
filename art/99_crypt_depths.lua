-- THE CRYPT, DEEPER. Art batch 1 for the two-floor rebuild (docs/features/CRYPT_DEPTHS.md).
-- B2 "the Drowned Vaults": the same masons, a floor further down. Where the upper crypt is warm slate and
-- torchlight, the vaults are wet: the stone sits one step darker (k body, K joints, E lit lips), forest and
-- moss green (h g) creeps along every joint, and standing water (b B c) glints teal. Light is still top-left,
-- ground tiles carry no outline, props and landmarks are outlined in K.
--
-- Stone ramp for the vaults: E lit lip / k body / K joint and shadow. Wet: h damp and moss, g moss highlight,
-- b B c water. The upper-crypt tiles stay in 99_crypt.lua; this file reuses its wall face for the cracked wall.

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
-- dashes(base, list, dx, dy): horizontal runs {x, y, len, ch}, wrapping at 16 so water tiles seamlessly
local function dashes(base, list, dx, dy)
  return paint(base, function(x, y)
    for _, d in ipairs(list) do
      if y == (d[2] + (dy or 0)) % 16 and (x - d[1] - (dx or 0)) % 16 < d[3] then return d[4] end
    end
  end)
end
-- the upper crypt's tiles, for the shared cracked wall
local UPPER = dofile(ROOT .. "/art/99_crypt.lua")
local function upperFrame(sheet, anim)
  for _, d in ipairs(UPPER) do
    if d.name == sheet then
      for _, a in ipairs(d.anims) do if a.name == anim then return a.frames[1] end end
    end
  end
  error("99_crypt.lua has no " .. sheet .. "/" .. anim)
end

-- ================================================================ B2 floor
-- One 16x16 flagstone per tile: K joint on the right and bottom, an E lit lip on the top edge, a body that
-- is a step darker than the upper crypt's, with damp h pooled at the joints and a few moss dapples.
local function floorA(x, y)
  if x == 15 or y == 15 then return "K" end
  if y == 0 then return "E" end
  return "k"
end
local floor_a = dots(mk(16, 16, floorA), {
  { 4, 9, "K" }, { 11, 4, "K" }, { 12, 4, "E" },
  { 13, 14, "h" }, { 14, 14, "h" }, { 14, 13, "h" }, { 1, 14, "h" }, { 2, 14, "h" },
  { 6, 5, "h" }, { 7, 5, "h" } })
-- variant: two half-slabs (joint along y = 7), the damp on the other side
local floor_b = dots(mk(16, 16, function(x, y)
  if y == 7 then return "K" end
  if y == 8 and x < 15 then return "E" end
  return floorA(x, y)
end), { { 9, 11, "K" }, { 3, 3, "K" }, { 13, 6, "h" }, { 14, 6, "h" }, { 14, 5, "h" }, { 2, 13, "h" }, { 3, 13, "h" },
  { 10, 12, "h" } })
-- crack: a K fissure from a chipped corner, the chip a K pit with a lit lip, damp creeping up the crack
local floor_crack = over(mk(16, 16, floorA), [[
................
................
................
..........K.....
.........K......
.........K......
........KK......
.......K..h.....
.......K..KK....
......KK.h..K...
.....K..hh......
....K...h.......
..KKK...........
.KKK............
KKKK............
................
]], 0, 0)
-- shadow cast by the wall face above: the top four rows one step darker
local floor_shadow = paint(floor_a, function(x, y, ch)
  if y <= 2 then return "K" end
  if y == 3 then return (ch == "K" or x == 15) and "K" or "k" end
end)
-- drained basin floor: the cistern's bed once the water is gone. The same slab, but a step darker all over (no
-- lit lip: it was under water), with damp h pooled in the joints, so the basin reads as sunken after draining.
local drained = dots(mk(16, 16, function(x, y)
  if x == 15 or y == 15 then return "K" end
  return "k"
end), { { 3, 3, "K" }, { 10, 6, "K" }, { 11, 6, "K" }, { 6, 11, "K" },
  { 1, 14, "h" }, { 2, 14, "h" }, { 3, 14, "h" }, { 13, 14, "h" }, { 14, 13, "h" }, { 14, 14, "h" },
  { 5, 4, "h" }, { 6, 4, "h" }, { 12, 10, "h" }, { 8, 8, "h" } })
-- wet floor: a small dark puddle in the slab: b body, one B glint, no cyan (cyan stays the magic colour)
local function puddle(base, rows, ox, oy) return over(base, rows, ox, oy) end
local wet_floor = puddle(drained, [[
.bbbb.
bBBBBb
.bbbb.
]], 5, 6)
wet_floor = dots(wet_floor, { { 6, 7, "W" } })
local wet_floor_b = puddle(drained, [[
.bbb.
bBBbb
.bbb.
]], 8, 3)
local wet_floor_c = dots(puddle(puddle(drained, [[
bbb
bBb
]], 3, 9), [[
.bb.
bBBb
]], 9, 10), { { 4, 10, "W" } })

-- ================================================================ B2 walls
-- wall top: near-black blocks 8x4 in a running bond, K joints, green-dark h damp and a faint k lit edge
local function wallTop(x, y)
  local course = math.floor(y / 4)
  local jx = (x + (course % 2) * 4) % 8
  if y % 4 == 3 then return "K" end
  if jx == 7 then return "K" end
  if y % 4 == 0 then return "k" end
  if (x * 3 + y * 5 + course) % 41 == 0 then return "h" end
  return "K"
end
local wall_top = mk(16, 16, wallTop)
-- wall face: an E cap rim, then three courses of E brick with k mortar, h at the foot where the damp climbs
local function wallFace(x, y)
  if y == 0 then return "L" end
  if y == 1 then return "E" end
  if y == 2 then return "k" end
  if y == 3 then return "K" end
  if y == 15 then return "K" end
  local c = math.floor((y - 4) / 4); local r = (y - 4) % 4
  local jx = (x + (c % 2) * 4 + 2) % 8
  if r == 3 then return "k" end
  if jx == 0 then return "k" end
  if r == 0 and (jx == 1 or jx == 2) then return "L" end
  if r == 2 and jx == 7 then return "k" end
  -- damp wicking up from the floor: h on the lowest course
  if y >= 12 and (x * 7 + y) % 5 < 2 then return "h" end
  return "E"
end
local wall_face = mk(16, 16, wallFace)
-- variant: a water stain pouring from the cap, glinting, and damp moss at the foot (no crack-like mark: the secret's hairline stays the only one)
local wall_face_b = over(wall_face, [[
................
.......hhh......
.......hbh......
........bB......
........hb......
........hb......
........hc......
........hb......
.......hbb......
................
................
................
................
............h...
...........hgh..
..........hhghh.
]], 0, 0)
-- cracked wall: the plain face with a hairline fissure, an E-bright line against the mortar's k so a
-- watchful eye finds it. A K line (the darkest mark on B2's walls), a lit L chip beside it, damp crumbs at the foot.
local function crackOver(face)
  return over(face, [[
................
................
................
................
.......K........
.......KK.......
........K.......
........K.......
.......K........
.......KK.......
........K.......
.......K........
.......K........
........K.......
................
................
]], 0, 0)
end
local cracked_wall = dots(crackOver(wall_face), { { 9, 5, "L" }, { 9, 9, "L" }, { 6, 7, "k" }, { 9, 12, "k" }, { 6, 14, "h" }, { 9, 14, "h" } })

-- ================================================================ water
-- Deep water, seamless. Ripples are B dashes with a K shade just under, glints are c, a few h smudges.
local water_base = dashes(mk(16, 16, function() return "b" end), {
  { 1, 2, 4, "B" }, { 9, 5, 3, "B" }, { 4, 8, 5, "B" }, { 12, 11, 3, "B" }, { 0, 13, 3, "B" },
  })
local water1 = dashes(water_base, { { 2, 2, 1, "c" }, { 10, 5, 1, "W" }, { 6, 8, 1, "c" }, { 13, 11, 1, "c" } })
local water2 = dashes(mk(16, 16, function() return "b" end), {
  { 1, 2, 4, "B" }, { 9, 5, 3, "B" }, { 4, 8, 5, "B" }, { 12, 11, 3, "B" }, { 0, 13, 3, "B" },
  }, 5, 1)
water2 = dashes(water2, { { 2, 2, 1, "c" }, { 10, 5, 1, "W" }, { 6, 8, 1, "c" }, { 13, 11, 1, "c" } }, 5, 1)
water1 = dots(water1, { { 14, 1, "h" }, { 7, 12, "h" }, { 8, 12, "h" } })
water2 = dots(water2, { { 3, 3, "h" }, { 12, 13, "h" }, { 13, 13, "h" } })
-- shore: the stone kerb above (lit lip E, face k, shadow K), foam where the water laps it, then deep water.
-- Place it on the north bank of a pool, so the tile above is floor and the tile below is water.
local function shore(water)
  return paint(water, function(x, y, ch)
    if y == 0 then return "E" end
    if y == 1 then return (x == 15) and "K" or "E" end
    if y == 2 then return "k" end
    if y == 3 then return "K" end
    if y == 4 then return ((x * 5) % 7 < 4) and "c" or "B" end
    if y == 5 then return ((x * 5) % 7 < 2) and "B" or nil end
  end)
end
local water_edge = shore(water1)
-- shallow water: the cistern as it drains. The bed's slabs show through a thin sheet, the ripples run faster.
local function shallow(dx, dy)
  local bed = paint(drained, function(x, y, ch) if ch == "h" then return "b" end if (x * 3 + y * 5) % 11 < 7 then return "b" end end)
  return dashes(bed, { { 2, 3, 3, "B" }, { 10, 6, 2, "B" }, { 5, 10, 4, "B" }, { 12, 13, 2, "B" }, { 3, 3, 1, "c" }, { 6, 10, 1, "c" } }, dx, dy)
end
local water_low1, water_low2 = shallow(0, 0), shallow(6, 2)

-- ================================================================ pit
-- Open drop: pure K, the far floor a few k specks away.
local pit = dots(mk(16, 16, function() return "K" end), {
  { 3, 4, "k" }, { 12, 9, "k" }, { 6, 13, "k" } })
-- its north edge: the lit lip of the floor, the pit's inner wall (E brick, k mortar, h damp) dropping into black
local pit_edge = paint(pit, function(x, y, ch)
  if y == 0 then return "E" end
  if y == 1 then return "k" end
  if y == 2 then return (x % 4 == 3) and "K" or "E" end
  if y == 3 then return "k" end
  if y == 4 then return (x % 8 == 1) and "K" or "k" end
  if y == 5 then return (x % 5 < 2) and "h" or "K" end
  if y == 6 then return (x % 7 == 2) and "h" or "K" end
end)

-- ================================================================ crumbling floor (3 frames)
-- Four shards cut out of a flagstone (nearest-seed cells). Cracked: the slab whole, a K web, damp in the cracks.
-- Breaking: the shards drift apart and sag, grit in the gaps. Gone: black, with chipped rim crumbs.
local SEEDS = { { 4, 4 }, { 11, 3 }, { 3, 11 }, { 12, 12 } }
local function cellOf(x, y)
  if x < 0 or x > 15 or y < 0 or y > 15 then return nil end
  local best, bi = 1e9, 1
  for i, s in ipairs(SEEDS) do
    local d = (x - s[1]) ^ 2 + (y - s[2]) ^ 2
    if d < best then best, bi = d, i end
  end
  return bi
end
local function cellEdge(x, y)
  local c = cellOf(x, y)
  return cellOf(x + 1, y) ~= c or cellOf(x, y + 1) ~= c or cellOf(x - 1, y) ~= c or cellOf(x, y - 1) ~= c
end
local crumble1 = paint(floor_a, function(x, y, ch)
  if x < 15 and y < 15 and cellEdge(x, y) and cellOf(x + 1, y) and cellOf(x, y + 1) then
    if cellOf(x + 1, y) ~= cellOf(x, y) or cellOf(x, y + 1) ~= cellOf(x, y) then return "K" end
  end
  if x > 0 and y > 0 and cellEdge(x, y) and (x * 3 + y) % 3 == 0 then return "h" end
end)
local OFF = { { -1, 1 }, { 1, 1 }, { -1, 2 }, { 1, 2 } }
local crumble2 = mk(16, 16, function(x, y)
  local out = nil
  for i = 1, 4 do
    local sx, sy = x - OFF[i][1], y - OFF[i][2]
    if cellOf(sx, sy) == i then
      -- the shard's own face, K along its rim, E lit on the top-left rim
      local c = floorA(sx, sy)
      if sx == 15 or sy == 15 then c = "k" end
      if cellOf(sx + 1, sy) ~= i or cellOf(sx, sy + 1) ~= i then c = "K" end
      if (cellOf(sx - 1, sy) ~= i or cellOf(sx, sy - 1) ~= i) and c ~= "K" then c = "E" end
      out = c
    end
  end
  return out or "K"
end)
crumble2 = dots(crumble2, { { 7, 7, "w" }, { 8, 8, "L" }, { 6, 9, "L" }, { 9, 6, "w" }, { 5, 7, "E" }, { 10, 9, "E" },
  { 7, 13, "w" }, { 4, 15, "E" }, { 12, 0, "L" }, { 15, 7, "E" } })
local crumble3 = dots(mk(16, 16, function(x, y)
  -- the rim crumbs left clinging to the tile edge
  local d = math.max(math.abs(x - 7.5), math.abs(y - 7.5))
  if d >= 7 and ((x * 7 + y * 3) % 4 == 0) then return "K" end
  return "K"
end), { { 0, 0, "k" }, { 1, 0, "E" }, { 0, 1, "k" }, { 15, 15, "k" }, { 14, 15, "k" }, { 15, 14, "k" },
  { 15, 0, "k" }, { 0, 15, "k" }, { 6, 7, "k" }, { 10, 11, "k" }, { 4, 12, "h" } })

-- ================================================================ B1 cracked wall (the upper crypt's secret)
-- The upper crypt's wall face with a hairline fissure: a K line against the L brick (the darkest mark on the wall,
-- nothing else on B1's walls is K), a w chip lit beside it where it is widest, loose grit at the foot.
local wall_face_up = upperFrame("crypt_tiles", "wall_face")
local function upperCrack(face)
  local c = over(face, [[
................
................
.......K........
.......K........
......KK........
......K.........
......KK........
.......K........
.......K........
......KK........
......K.........
......K.........
.......K........
.......K........
................
................
]], 0, 0)
  return dots(c, { { 8, 4, "w" }, { 7, 6, "w" }, { 8, 9, "w" }, { 5, 5, "k" }, { 8, 12, "k" }, { 5, 14, "E" }, { 9, 14, "E" } })
end
local cracked_b1 = upperCrack(wall_face_up)
local cracked_b2 = cracked_wall

-- ================================================================ stairs down, 32x32
-- The upper crypt's stairs turned over: the same parapets, but the treads fall away to the north and the
-- light fades with them until the stair vanishes into black. Each 4-row step is [gap][lit lip][tread][tread].
local sdown = mk(32, 32, function(x, y)
  -- parapets
  if x <= 4 or x >= 27 then
    if x == 0 or x == 31 or y == 31 then return "K" end
    if x == 4 or x == 27 then return "K" end
    if y == 0 then return "K" end
    local lx = (x <= 4) and x or (x - 27)
    if (y - 1) % 6 == 5 then return "E" end
    if (y - 1) % 6 == 0 then return (lx <= 2) and "w" or "L" end
    return (lx == 3) and "E" or "L"
  end
  if y == 31 or y <= 3 then return "K" end
  local u = 30 - y
  local i = math.floor(u / 4)
  local r = u % 4                         -- 0,1 tread; 2 lip; 3 gap
  -- the shaft narrows as it falls: past the second step each side gains a stone wedge
  local inset = math.max(0, i - 1)
  if x < 5 + inset or x > 26 - inset then
    if x == 5 + inset - 1 or x == 26 - inset + 1 then return "K" end
    return (x < 16) and ((r == 2) and "E" or "k") or "k"
  end
  local lip   = { "w", "L", "L", "E", "E", "k", "k" }
  local tread = { "L", "L", "E", "E", "k", "k", "K" }
  i = math.min(i, 6)
  if (x + i * 5) % 11 == 0 and r <= 1 then return (i < 3) and "E" or "k" end    -- block joints
  if r == 3 then return "K" end
  if r == 2 then return lip[i + 1] end
  return tread[i + 1]
end)
-- side shadow from the left parapet on the first treads, damp creeping up the nearest step
sdown = paint(sdown, function(x, y, ch)
  if x == 5 and y > 3 and y < 31 then
    if ch == "w" then return "L" elseif ch == "L" then return "E" elseif ch == "E" then return "k" end
  end
end)
sdown = dots(sdown, { { 6, 29, "h" }, { 7, 29, "h" }, { 7, 30, "h" }, { 24, 30, "h" }, { 25, 29, "h" }, { 25, 30, "h" },
  { 2, 22, "h" }, { 3, 22, "h" }, { 29, 14, "g" }, { 29, 15, "h" }, { 1, 8, "h" }, { 1, 9, "g" }, { 2, 9, "h" } })

-- ================================================================ altar (landmark, 32x32)
-- The Chapel's altar: a squat stone block on a plinth with the great rune cut in its top, a carved front.
-- Closed it is solid. Open the top slab has ground aside and a stair mouth drops into black.
local function altarPart(x, y)
  if y >= 25 and y <= 30 and x >= 1 and x <= 30 then return "plinth" end
  if y >= 18 and y <= 24 and x >= 3 and x <= 28 then return "front" end
  if y >= 7 and y <= 17 and x >= 3 and x <= 28 then return "top" end
  return nil
end
local function altarEdge(x, y)
  local p = altarPart(x, y)
  if not p then return false end
  return not (altarPart(x - 1, y) and altarPart(x + 1, y) and altarPart(x, y - 1) and altarPart(x, y + 1))
end
local function runeRing(x, y)
  local dx, dy = (x - 15.5) / 9, (y - 12.5) / 4.2
  local d = math.sqrt(dx * dx + dy * dy)
  if d >= 0.78 and d < 1.0 then return ((x - 15.5) / 9 + (y - 12.5) / 4.2 < -0.3) and "c" or "B" end
  if d >= 0.52 and d < 0.62 then return "b" end
  if math.abs(x - 15.5) <= 1 and math.abs(y - 12.5) <= 1 then return "c" end
  if math.abs(x - 15.5) <= 2.4 and y >= 11 and y <= 14 and math.abs(x - 15.5) + math.abs(y - 12.5) * 1.6 <= 3 then return "B" end
  return nil
end
local function altarBase(x, y)
  local p = altarPart(x, y)
  if not p then return nil end
  if altarEdge(x, y) then return "K" end
  if p == "top" then
    if y == 8 then return "w" end
    if x == 4 then return "w" end
    if x == 27 or y == 17 then return "E" end
    local r = runeRing(x, y)
    if r then return r end
    return "L"
  end
  if p == "front" then
    if y == 18 then return "k" end                -- shadow under the slab's lip
    if x == 4 then return "L" end
    if x == 27 then return "k" end
    -- three carved panels
    local px = (x - 5) % 8
    if y == 19 then return "E" end
    if y == 24 then return "k" end
    if px == 0 then return "k" end
    if (y == 20 or y == 23) and px >= 1 and px <= 6 then return "k" end
    if (px == 1 or px == 6) and y >= 20 and y <= 23 then return "k" end
    return "E"
  end
  -- plinth
  if y == 25 then return (x <= 3) and "w" or "L" end
  if y == 28 then return "k" end
  if x == 2 then return "L" end
  if x == 29 then return "k" end
  return "E"
end
local altar_closed = mk(32, 32, altarBase)
-- the carved gem on the front, centre
altar_closed = over(altar_closed, [[
.KK.
KccB
KcBb
.KK.
]], 14, 20)
altar_closed = dots(altar_closed, { { 5, 28, "h" }, { 6, 28, "h" }, { 6, 29, "h" }, { 25, 29, "h" }, { 26, 29, "h" },
  { 4, 26, "g" }, { 4, 27, "h" }, { 27, 26, "h" } })
-- open: the altar's top has ground aside and the whole footprint is the stair: crypt_stairs_down with the slab shoved
-- onto its far (north-east) corner, so the 2x2 mouth reads as treads falling into black, not a box with a hole.
local function slabPx(x, y)
  if (y == 0 or y == 9) then return (x >= 1 and x <= 12) and "K" or nil end
  if x == 0 or x == 13 then return "K" end
  if y == 1 then return "w" end
  if y >= 2 and y <= 5 then
    if x == 12 then return "E" end
    if (x == 6 or x == 7) and (y == 3 or y == 4) then return "c" end
    return "L"
  end
  if y == 6 then return "k" end
  if y == 8 then return "k" end
  return "E"
end
local slab = mk(14, 10, slabPx)
local altar_open = over(sdown, slab, 18, 1)
-- the slab's shadow on the treads and the scrape where it slid
local shadow = {}
for x = 19, 26 do shadow[#shadow + 1] = { x, 11, "K" } end
for x = 13, 17 do shadow[#shadow + 1] = { x, 5 + (x % 2), "K" } end
altar_open = dots(altar_open, shadow)

-- ================================================================ statue variants (16x32), beside crypt_statue's owl
-- warden: a knight in a plumed great helm, visor slit with two teal glints, hands crossed on a planted greatsword.
-- Drawn as a left half and mirrored, the right half one tone darker (light is top-left).
local SHADE = { w = "L", L = "E", E = "k" }
local function mirror(left)
  local out = {}
  for _, row in ipairs(rows_of(left)) do
    local r = ""
    for i = #row, 1, -1 do local c = row:sub(i, i); r = r .. (SHADE[c] or c) end
    out[#out + 1] = row .. r
  end
  return table.concat(out, "\n")
end
local owlRows = rows_of(upperFrame("crypt_statue", "idle"))
local plinth = table.concat({ table.unpack(owlRows, 23, 32) }, "\n")
local knight = mirror([[
........
.......K
......Kw
.....KwL
....KwLL
....KLKK
....KLcK
....KLLK
....KLLL
.....KLL
..KKKKLE
.KwwLLLL
KwLLLKLL
KLLKELLc
KLLKELLc
KLwKEELL
KLLKKKKw
.KLKEEKw
.KLKEEKw
.KLKEEKw
..KKELKw
..KKKKKw
]]) .. "\n" .. plinth
local statue_warden = knight

-- broken: the owl-knight snapped off at the hip, a jagged break, rubble on the plinth
local owl = owlRows
local breakY = { 14, 13, 13, 12, 14, 15, 13, 12, 13, 15, 14, 13, 12, 13, 14, 15 }
local statue_broken = mk(16, 32, function(x, y)
  local c = owl[y + 1]:sub(x + 1, x + 1)
  if c == "." then return nil end
  if y >= breakY[x + 1] then return c end
  if y == breakY[x + 1] - 1 and owl[breakY[x + 1] + 1]:sub(x + 1, x + 1) ~= "." then return (x % 3 == 0) and "w" or "K" end
  return nil
end)
statue_broken = over(statue_broken, [[
.KK.
KLEK
KEkK
]], 1, 19)
statue_broken = over(statue_broken, [[
..KK.
.KLEK
KwLEK
]], 10, 19)
statue_broken = dots(statue_broken, { { 8, 20, "K" }, { 7, 21, "k" }, { 3, 18, "g" }, { 12, 18, "h" }, { 13, 18, "g" } })

-- grave: a headstone on a mound, a cross cut in its face, three lines of worn lettering; earth heaped at the foot
local stone = mirror([[
........
........
........
........
........
........
........
........
........
........
........
........
......KK
....KKww
...KwwLL
..KwLLLL
..KLLLLL
..KLLLLk
..KLLkkk
..KLLLLk
..KLLLLk
..KLLLLk
..KLLLLL
..KLkkLL
..KLLLLL
..KLkkkL
..KLLLLL
.KKKKKKK
KhgLLLLL
KkkEkgEk
KKkkkkkk
........
]])
local statue_grave = stone

-- ================================================================ BATCH 2a: the mechanism props (B1)
-- Iron is the ramp w L E k K read one step darker than the stone around it; stone props stay on the L/E/k ramp of
-- the upper crypt. Light is top-left. Every prop carries a K outline except the floor plates and the lowered pegs,
-- which are floor: they are cut into the slab and shaded by an inset, not outlined.

-- ---------------------------------------------------------------- brazier (16x32)
-- A standing iron bowl on a stepped foot. Cold: a mound of grey ash with a few black cinders, nothing glowing.
-- Burning: the bed glows red-orange and a flame stands out of the bowl (three frames, three different tongues).
local function bowlGrid(content)
  -- rim ellipse + a round belly, drawn by formula, then the K outline; content(x, y) paints the bed inside the rim
  local cx, cy = 7.5, 14.2
  local g = mk(16, 32, function(x, y)
    local dx = x - cx
    local rim = (dx / 7.1) ^ 2 + ((y - cy) / 3.2) ^ 2
    if rim <= 1 then
      local inner = (dx / 5.3) ^ 2 + ((y - cy - 0.4) / 2.0) ^ 2
      if inner <= 1 then return content(x, y) end
      return (dx + (y - cy) < -1.5) and "w" or ((dx + (y - cy) > 4) and "E" or "L")
    end
    if y > cy then
      local hw = 7.1 * math.sqrt(math.max(0, 1 - ((y - cy) / 6.6) ^ 2))
      if math.abs(dx) <= hw and y <= 20 then
        if dx < -hw * 0.45 then return "L" end
        if dx > hw * 0.35 then return "k" end
        return "E"
      end
    end
    return nil
  end)
  return outline(g, "K")
end
local brazier_foot = [[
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
................
................
................
................
................
................
................
................
................
.....KKEEKK.....
......KLEK......
.....KLLEEK.....
......KLEK......
......KLkK......
......KLkK......
......KLkK......
.....KLLEEkK....
....KLLEEEkK....
...KLEEEEEEkK...
..KLLEEEEEEEkK..
..KKKKKKKKKKKK..
]]
local function ashBed(x, y)
  local n = (x * 7 + y * 13) % 9
  if y <= 13 then return (n == 0) and "k" or "K" end                 -- the far inside wall in shadow
  if n == 1 then return "K" end                                      -- a cinder
  if n >= 4 and y >= 14 then return "L" end                          -- pale ash
  return (y >= 15) and "E" or "k"
end
local brazier_cold = over(bowlGrid(ashBed), brazier_foot, 0, 0)
brazier_cold = dots(brazier_cold, { { 6, 15, "D" }, { 9, 14, "D" } })
local function coalBed(x, y)
  local n = (x * 5 + y * 11) % 7
  if y <= 13 then return (n < 3) and "r" or "D" end
  if n == 0 then return "Y" end
  if n < 3 then return "o" end
  if n < 5 then return "O" end
  return "R"
end
local brazier_lit = over(bowlGrid(coalBed), brazier_foot, 0, 0)
-- a flame is a few tongues; each is a teardrop of half-width bw rising from the bowl to `top`, bending by `sway`.
-- colour by how deep a pixel sits inside the tongue: R skin, O, o, Y body, W hot core low in the main tongue.
local function flame(tongues)
  return mk(16, 32, function(x, y)
    local best, bestMain
    for ti, tg in ipairs(tongues) do
      local cx, top, bw, sway = tg[1], tg[2], tg[3], tg[4]
      if y >= top and y <= 13 then
        local t = (y - top) / (13 - top)
        local hw = bw * math.sin(math.pi * 0.5 * math.min(1, t ^ 0.7 + 0.05))
        if t < 0.08 then hw = hw * 0.4 end
        local c = cx + sway * (1 - t) ^ 1.6
        local d = (hw - math.abs(x - c)) / math.max(hw, 0.01)
        if hw >= 0.35 and d > 0 and (not best or d > best) then
          best = d
          bestMain = (ti == 1) and t or nil
        end
      end
    end
    if not best then return nil end
    if best < 0.3 then return "R" end
    if best < 0.55 then return "O" end
    if best < 0.8 then return (bestMain and bestMain > 0.35) and "Y" or "o" end
    if bestMain and bestMain > 0.4 then return "W" end
    return "Y"
  end)
end
local function burn(f)
  local b = over(brazier_lit, f, 0, 0)
  return dots(b, { { 2, 14, "O" }, { 13, 14, "R" }, { 3, 13, "o" }, { 12, 13, "O" } })
end
local brazier_burn1 = burn(flame({ { 7.5, 1, 3.3, -0.6 }, { 4.2, 6, 1.5, -1 }, { 11, 7, 1.3, 0.5 } }))
local brazier_burn2 = burn(flame({ { 8, 2, 3.4, 0.7 }, { 4.6, 8, 1.6, 0 }, { 11.2, 5, 1.6, 1 } }))
local brazier_burn3 = burn(flame({ { 7.5, 0, 3.0, 0 }, { 4.4, 5, 1.5, -0.8 }, { 10.8, 7, 1.7, 0 } }))
brazier_burn3 = dots(brazier_burn3, { { 5, 0, "o" } })

-- ---------------------------------------------------------------- plate (16x16), floor
-- A square slab set in a K groove. Up: proud of the floor, lit on its top-left edge, the rune cut dull. Down: sunk
-- (the shadow falls on the top-left inside the groove), and the rune burns teal. Transparent beyond the groove, so
-- any crypt floor tile shows through.
local RUNE = [[
..kk..
.kEEk.
kEEEEk
kEEEEk
.kEEk.
..kk..
]]
local RUNE_ON = [[
..BB..
.BccB.
BcWWcB
BcWWcB
.BccB.
..BB..
]]
local RUNE_UP = [[
..bb..
.bEEb.
bEEEEb
bEEEEb
.bEEb.
..bb..
]]
local function plate(down)
  local g = mk(16, 16, function(x, y)
    if x < 1 or x > 14 or y < 1 or y > 14 then return nil end
    if x == 1 or x == 14 or y == 1 or y == 14 then return "K" end     -- groove
    if not down then
      if y == 2 then return "w" end
      if x == 2 then return "L" end
      if y == 13 or x == 13 then return "k" end
      return "E"
    end
    if y == 2 or x == 2 then return "K" end
    if y == 13 or x == 13 then return "E" end
    return "k"
  end)
  return over(g, down and RUNE_ON or RUNE_UP, 5, 5)
end
local plate_up = plate(false)
local plate_down = dots(plate(true), { { 3, 3, "K" }, { 12, 12, "L" } })

-- ---------------------------------------------------------------- sarcophagus (16x24)
-- A stone tomb block: a tile of face under a half-tile of lid, standing tall. The lid slab has the coffin's shape
-- cut in its top with a cross at the head; the face has two niches either side of a carved skull; iron pull-rings
-- sit in the corner posts and the foot is scuffed pale where it has been dragged: it is meant to be shoved.
local sarcophagus = [[
................
..KKKKKKKKKKKK..
.KwwwwwwwwwwwwK.
.KwLLkkkkkkLLEK.
.KwLkLLLLLLkLEK.
.KwkLLLLLLLLkEK.
.KLkLLLLLLLLkEK.
.KLLkLLLLLLkLEK.
.KLLLkkkkkkLLEK.
.KkEEEEEEEEEEkK.
.KKKKKKKKKKKKKK.
.KwLLLLLLLLLLEK.
.KLkkkkkkkkkkEK.
.KLkEEEwLEEEkEK.
.KLkEEEwLEEEkEK.
.KLkEwwwLLLEkEK.
.KLkEEEwLEEEkEK.
.KLkEEEwLEEEkEK.
.KLkEEEwLEEEkEK.
.KLkkkkkkkkkkEK.
.KLLLLLLLLLLEEK.
.KkEEEEEEEEEEkK.
.KKKKKKKKKKKKKK.
................
]]
sarcophagus = dots(sarcophagus, {
  -- the cross cut in the lid, a head-end mark
  { 6, 4, "w" }, { 6, 5, "w" }, { 6, 6, "w" }, { 6, 7, "w" }, { 5, 5, "w" }, { 7, 5, "w" }, { 7, 6, "L" }, { 7, 7, "L" },
  -- iron pull rings in the corner posts either side of the recess
  { 2, 14, "w" }, { 2, 15, "k" }, { 2, 16, "K" }, { 13, 14, "L" }, { 13, 15, "k" }, { 13, 16, "K" },
  -- drag scuffs along the foot
  { 3, 20, "w" }, { 4, 20, "w" }, { 10, 20, "w" }, { 11, 20, "w" }, { 12, 20, "w" } })

-- ---------------------------------------------------------------- orb (16x16)
-- A faceted crystal on a short stone pedestal. Red and blue: the colour is the state the Bell Hall pegs are in.
local orb_red = [[
.......KK.......
......KppK......
.....KpRRrK.....
....KpRRRRrK....
...KpRWRRRRrK...
...KpWRRRrRrK...
...KRRRRrRrrK...
....KRRRRrrK....
.....KRrrrK.....
....KKKKKKKK....
....KwLLLLEK....
.....KLEEkK.....
.....KLEEkK.....
....KLLEEEkK....
...KLEEEEEEkK...
...KKKKKKKKKK...
]]
local orb_blue = recolor(orb_red, { R = "B", p = "c", r = "b" })

-- ---------------------------------------------------------------- peg (16x16)
-- Raised: a post in the floor under a flat cap; red is a square cap, blue a cut-corner round one (so the two read
-- apart without the colour). Lowered: the cap sunk flush, a dull disc in a bevelled socket: floor, walkable.
local peg_red_up = [[
................
.KKKKKKKKKKKKKK.
.KpppRRRRRRRRrK.
.KpRRRRRRRRRRrK.
.KpRRRRRRRRRRrK.
.KRRRRRRRRRRRrK.
.KKKKKKKKKKKKKK.
.KrRRRRRRRRRrrK.
.KrrrrrrrrrrrDK.
..KKKKKKKKKKKK..
....KRRRrrDK....
....KRRRrrDK....
....KRRRrrDK....
...KKKKKKKKKK...
..KLLEEEEEEEkK..
..KKKKKKKKKKKK..
]]
local peg_blue_up = recolor([[
................
....KKKKKKKK....
..KKpppBBBBbKK..
.KppBBBBBBBBBbK.
.KpBBBBBBBBBBbK.
.KBBBBBBBBBBBbK.
..KKKKKKKKKKKK..
..KbBBBBBBBBbK..
..KbbbbbbbbbDK..
...KKKKKKKKKK...
....KBBBbbDK....
....KBBBbbDK....
....KBBBbbDK....
...KKKKKKKKKK...
..KLLEEEEEEEkK..
..KKKKKKKKKKKK..
]], { p = "c" })
-- lowered discs
local function pegDown(body, deep, lit)
  return mk(16, 16, function(x, y)
    local dx, dy = (x - 7.5) / 6.4, (y - 8.5) / 4.2
    local d = dx * dx + dy * dy
    if d > 1 then return nil end
    if d > 0.72 then                                   -- the bevelled socket: shaded top-left, lit bottom-right
      if dx + dy < 0 then return "K" end
      return "E"
    end
    if d > 0.5 then return deep end
    if (x == 6 or x == 7) and y == 7 then return lit end
    return body
  end)
end
local peg_red_down = pegDown("D", "K", "r")   -- dusk maroon: flat and dull, nothing like a raised red peg
local peg_blue_down = pegDown("b", "K", "B")

-- ---------------------------------------------------------------- blade (16x16)
-- The armory's trap: a round iron blade with eight teeth, four long and four short, a sleeping eye in the hub.
-- idle: the lid is shut. glint: the eye opens and flashes, a star of light beside it (the tell: 0.25 s).
-- spin: the eye is wide, the teeth turned by a half-step each frame (the slide).
local function blade(theta0, eye)
  local g = mk(16, 16, function(x, y)
    local dx, dy = x - 7.5, y - 7.5
    local d = math.sqrt(dx * dx + dy * dy)
    local t = math.atan(dy, dx) - theta0
    local long = math.max(0, math.cos(4 * t)) ^ 5
    local short = math.max(0, math.cos(4 * (t - math.pi / 4))) ^ 5
    local R = 4.0 + 2.8 * long + 1.7 * short
    if d > R then return nil end
    -- iron: lit top-left, shadow bottom-right, the tooth tips bright
    local sh = (dx + dy) / 7
    if d > 4.5 then return (sh < 0) and "w" or "L" end
    if d > 3.6 then return (sh < -0.15) and "L" or ((sh > 0.2) and "k" or "E") end
    if d > 2.8 then return (sh < 0) and "E" or "k" end
    return "E"
  end)
  g = outline(g, "K")
  -- the eye socket and what sits in it
  local function eyeAt(x, y)
    local ex, ey = (x - 7.5) / 3.1, (y - 7.5) / 2.2
    return ex * ex + ey * ey
  end
  g = paint(g, function(x, y, ch)
    local e = eyeAt(x, y)
    if e > 1.05 then return nil end
    if eye == "shut" then
      if y == 7 then return "K" end
      if y == 8 then return (x >= 5 and x <= 10) and "k" or nil end
      return nil
    end
    if e > 0.62 then return "K" end
    if eye == "glint" then
      if (x == 7 or x == 8) and y == 7 then return "W" end
      return (e > 0.3) and "R" or "Y"
    end
    if (x == 7 or x == 8) and y == 7 then return "W" end
    return (e > 0.3) and "O" or "Y"
  end)
  return g
end
local blade_idle = blade(0, "shut")
local blade_glint = dots(blade(0, "glint"), {
  { 1, 0, "w" }, { 0, 1, "w" }, { 1, 1, "W" }, { 2, 1, "w" }, { 1, 2, "w" } })   -- the star
local blade_spin1 = blade(0, "open")
local blade_spin2 = blade(math.pi / 8, "open")

-- ---------------------------------------------------------------- lever (16x16)
-- A stone plinth with a slot cut in its top and an iron lever in it. Up: standing, the red knob raised (not yet
-- thrown). Down: thrown over to the right, the knob green (done).
local lever_base = [[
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
...KKKKKKKKKK...
..KwLLLLLLLLEK..
..KLLKKKKKKELK..
..KLLEEEEEEEEK..
..KLEEEEEEEEkK..
..KKKKKKKKKKKK..
]]
-- a 2px iron shaft from (x0,y0) to (x1,y1), a round knob, then the outline
local function leverArm(x0, y0, x1, y1, knob, kr)
  local g = mk(16, 16, function() return nil end)
  local pts = {}
  for i = 0, 20 do
    local f = i / 20
    pts[#pts + 1] = { math.floor(x0 + (x1 - x0) * f + 0.5), math.floor(y0 + (y1 - y0) * f + 0.5) }
  end
  g = paint(g, function(x, y)
    for _, p in ipairs(pts) do
      if y == p[2] and x == p[1] then return "E" end
      if y == p[2] and x == p[1] + 1 then return "k" end
    end
  end)
  local kx, ky = x1 + 0.5, y1 + 0.5
  g = paint(g, function(x, y, ch)
    local dx, dy = x - kx, y - ky
    local d = dx * dx + dy * dy
    if d <= kr * kr then
      if dx + dy < -1.9 then return knob[1] end
      if dx + dy > 1.4 then return knob[3] end
      return knob[2]
    end
  end)
  return outline(g, "K")
end
local lever_up = over(lever_base, leverArm(7, 12, 7, 5, { "W", "R", "r" }, 2.4), 0, -1)
local lever_down = over(lever_base, leverArm(8, 12, 13, 9, { "W", "G", "g" }, 2.4), 0, 0)
-- the pivot: a dark iron boss in the slot
lever_up = dots(lever_up, { { 7, 11, "K" }, { 8, 11, "K" }, { 7, 12, "w" }, { 8, 12, "L" } })
lever_down = dots(lever_down, { { 7, 11, "K" }, { 8, 11, "K" }, { 7, 12, "w" }, { 8, 12, "L" } })

-- ---------------------------------------------------------------- tablet (16x32)
-- A carved slate tablet standing in a mossy plinth: a flame cut above four lines of runes (the legend's hint
-- that fire wakes the chapel), a single ember pixel in the flame.
local function tabletBody(x, y)
  if y >= 1 and y <= 25 then
    local x0, x1 = 2, 13
    if y == 1 then x0, x1 = 5, 10 elseif y == 2 then x0, x1 = 4, 11 elseif y == 3 then x0, x1 = 3, 12 end
    if x < x0 or x > x1 then return nil end
    if x == x0 or x == x1 or y == 1 then return "K" end
    if y == 2 then return (x == 5) and "w" or "L" end
    if x == x0 + 1 then return "w" end
    if x == x1 - 1 then return "E" end
    if y == 25 then return "k" end
    return "L"
  end
  if y >= 26 and y <= 30 then
    if x < 1 or x > 14 then return nil end
    if y == 30 or x == 1 or x == 14 then return "K" end
    if y == 26 then return "K" end
    if y == 27 then return (x <= 3) and "w" or "L" end
    if x == 2 then return "L" end
    if x == 13 then return "k" end
    if y == 29 then return "k" end
    return "E"
  end
  return nil
end
local tablet = mk(16, 32, tabletBody)
tablet = over(tablet, [[
...k..
..kk..
..kkk.
.kkkkk
kkkokk
kkkkkk
.kkkk.
]], 5, 4)
-- a baseline groove under the flame, then the runes
tablet = over(tablet, [[
kkkkkkkk
]], 4, 12)
tablet = over(tablet, [[
k.kk.kkk
kkk..k.k
........
.kk.k.kk
k.kkkk..
........
kk..kk.k
.kkk.kk.
........
k.kkk.k.
kk..kkkk
]], 4, 14)
tablet = dots(tablet, { { 3, 28, "g" }, { 4, 28, "h" }, { 3, 29, "h" }, { 11, 28, "h" }, { 12, 28, "g" }, { 12, 29, "h" } })

-- ================================================================ BATCH 2b: icons and room decor (B1)
-- Wood is the n N t ramp (dark, mid, lit), bronze o Y O, bone w L W. Decor props carry the K outline; bones are
-- floor litter and have none (a soft `a` shadow under the pile instead). Light is top-left.

-- cv(w, h): a tiny canvas, last write wins; grid() turns it into a sprite grid
local function cv(w, h)
  local px, c = {}, {}
  function c.set(x, y, ch) if x >= 0 and x < w and y >= 0 and y < h then px[y * w + x] = ch end end
  function c.rect(x0, y0, x1, y1, ch) for y = y0, y1 do for x = x0, x1 do c.set(x, y, ch) end end end
  function c.pts(ch, list) for _, p in ipairs(list) do c.set(p[1], p[2], ch) end end
  function c.grid() return mk(w, h, function(x, y) return px[y * w + x] end) end
  return c
end

-- ---------------------------------------------------------------- crypt_map (16x16 item icon)
-- A sheet of parchment between two rolled ends, tiny rooms inked on it and a red X where the prize lies.
local crypt_map = [[
................
.KKKKKKKKKKKKKK.
KSSSSSSSSSSSSSsK
KsNNNNNNNNNNNNsK
.KSSSSSSSSSSSSK.
.KSnnnnSSSSSSSK.
.KSnSSnSSnnnnSK.
.KSnSSnnnnSSnSK.
.KSnnnnSSSSSnSK.
.KSSSnSSSRSRSSK.
.KSSSnnnnnRSSSK.
.KSSSSSSSRSRSSK.
KSSSSSSSSSSSSSsK
KsNNNNNNNNNNNNsK
.KKKKKKKKKKKKKK.
................
]]

-- ---------------------------------------------------------------- crypt_compass (16x16 item icon)
-- A brass pocket compass: bail ring on top, a glass face, the needle laid to the north-east, red tip.
local function compassG()
  local cx, cy = 7.5, 9.0
  local g = mk(16, 16, function(x, y)
    local dx, dy = x - cx, y - cy
    local d = math.sqrt(dx * dx + dy * dy)
    if d > 6.6 then return nil end
    if d > 5.2 then
      local sh = (dx + dy) / 6.6
      if sh < -0.5 then return "Y" elseif sh < 0.1 then return "o" elseif sh < 0.6 then return "O" end
      return "N"
    end
    if d > 4.4 then return (dx + dy < 0) and "n" or "E" end   -- the inner lip: shadowed top-left, lit bottom-right
    return (dx + dy < -2.0) and "E" or "k"                     -- a dark glass face with a sheen up in the corner
  end)
  -- the bail
  g = paint(g, function(x, y, ch)
    local dx, dy = x - 7.5, y - 1.5
    local d = math.sqrt(dx * dx + dy * dy)
    if y <= 2 and d <= 2.3 and d >= 1.1 then return (dx < 0) and "Y" or "o" end
  end)
  g = outline(g, "K")
  -- the four marks, then the needle (red head to the north-east, pale tail), the pin
  g = dots(g, { { 7, 6, "w" }, { 8, 6, "w" }, { 7, 12, "L" }, { 8, 12, "L" }, { 4, 9, "L" }, { 4, 8, "L" }, { 11, 9, "L" }, { 11, 8, "L" },
    { 9, 8, "R" }, { 10, 7, "R" }, { 10, 8, "r" }, { 11, 6, "R" }, { 9, 7, "R" }, { 10, 6, "p" }, { 9, 9, "r" },
    { 6, 9, "w" }, { 5, 10, "w" }, { 6, 10, "L" }, { 5, 11, "L" }, { 7, 10, "L" },
    { 7, 9, "Y" }, { 8, 9, "o" }, { 7, 8, "o" }, { 8, 8, "R" } })
  return g
end
local crypt_compass = compassG()

-- ---------------------------------------------------------------- crypt_rack (16x16)
-- A wooden weapon rack: two posts, a top and a lower rail in front, a spear, a sword and a bardiche racked behind.
local function rack()
  local c = cv(16, 16)
  c.rect(1, 3, 2, 13, "n"); c.rect(1, 3, 1, 13, "N"); c.rect(13, 3, 14, 13, "n"); c.rect(13, 3, 13, 13, "N")
  -- spear
  c.pts("W", { { 4, 0 } }); c.pts("w", { { 4, 1 }, { 4, 2 } }); c.pts("L", { { 3, 1 }, { 5, 1 } }); c.rect(4, 3, 4, 12, "t")
  -- sword: blade, a short iron guard, grip, pommel
  c.rect(7, 0, 7, 7, "W"); c.rect(8, 1, 8, 7, "L"); c.pts("w", { { 8, 0 } }); c.rect(6, 8, 9, 8, "E"); c.pts("k", { { 6, 9 }, { 9, 9 } })
  c.rect(7, 9, 8, 12, "n"); c.pts("o", { { 7, 12 }, { 8, 12 } })
  -- bardiche
  c.rect(11, 3, 11, 12, "t"); c.pts("W", { { 11, 1 }, { 11, 2 } }); c.pts("w", { { 12, 1 }, { 12, 2 }, { 12, 3 } }); c.pts("L", { { 13, 1 }, { 13, 2 }, { 13, 3 }, { 12, 4 } })
  c.pts("E", { { 14, 2 }, { 14, 3 }, { 13, 4 } })
  -- rails in front, then the foot
  c.rect(1, 5, 14, 5, "N"); c.rect(1, 6, 14, 6, "n")
  c.rect(1, 10, 14, 10, "N"); c.rect(1, 11, 14, 11, "n")
  c.rect(0, 13, 15, 13, "N"); c.rect(0, 14, 15, 14, "n")
  return outline(c.grid(), "K")
end
local crypt_rack = rack()

-- ---------------------------------------------------------------- crypt_bones (16x16, floor litter, no outline)
-- Three piles. a: a skull with a thigh bone and a few ribs. b: a spilled ribcage and a spine. c: two skulls, one
-- chipped, a bone across them. Each sits in a soft shadow so it reads on the slate.
local function bonePile(variant)
  local c = cv(16, 16)
  for y = 0, 15 do for x = 0, 15 do
      local dx, dy = (x - 8) / 6.5, (y - 10) / 3.6
      if dx * dx + dy * dy <= 1 then c.set(x, y, "a") end
  end end
  local function skull(x, y)   -- top-left of a 5x4 skull on a jaw
    c.rect(x + 1, y, x + 3, y, "w"); c.rect(x, y + 1, x + 4, y + 2, "w"); c.pts("W", { { x + 1, y }, { x, y + 1 }, { x + 2, y } })
    c.pts("K", { { x + 1, y + 2 }, { x + 3, y + 2 } }); c.pts("L", { { x + 4, y + 1 }, { x + 4, y + 2 } })
    c.rect(x + 1, y + 3, x + 3, y + 3, "L"); c.pts("K", { { x + 2, y + 3 } })
  end
  local function bone(x0, y0, x1, y1)   -- a straight bone, knobbed at both ends
    local n = math.max(math.abs(x1 - x0), math.abs(y1 - y0))
    for i = 0, n do
      local x, y = math.floor(x0 + (x1 - x0) * i / n + 0.5), math.floor(y0 + (y1 - y0) * i / n + 0.5)
      c.set(x, y, "w"); c.set(x, y + 1, "L")
    end
    for _, e in ipairs({ { x0, y0 }, { x1, y1 } }) do c.set(e[1], e[2] - 1, "W"); c.set(e[1], e[2] + 1, "w"); c.set(e[1] + (e[1] == x0 and -1 or 1), e[2], "w") end
  end
  local function ribcage(cx, y)   -- spine down the middle, three curved ribs either side
    for i = 0, 8 do c.set(cx, y + i, i % 2 == 0 and "w" or "L") end
    for k = 0, 2 do
      local yy = y + 1 + k * 3
      local dx = 3 - (k == 1 and 0 or 1)
      for s = -1, 1, 2 do
        c.set(cx + s, yy, "w"); c.set(cx + s * 2, yy, "w"); c.set(cx + s * 3, yy + 1, "L")
        if dx == 3 then c.set(cx + s * 3, yy, "w"); c.set(cx + s * 4, yy + 1, "L"); c.set(cx + s * 4, yy + 2, "L") end
        c.set(cx + s * 2, yy + 1, "L")
      end
    end
  end
  if variant == "a" then   -- skull over two crossed thigh bones
    bone(2, 14, 13, 8); bone(2, 8, 13, 14); skull(5, 4)
  elseif variant == "b" then   -- a spilled ribcage and a stray bone
    ribcage(7, 3); bone(10, 13, 14, 11); c.pts("w", { { 2, 13 }, { 3, 13 }, { 3, 12 } })
  else   -- two skulls, one on its side, a bone beside them
    skull(2, 4); skull(8, 7); c.pts("K", { { 11, 8 } }); bone(1, 12, 8, 13); c.pts("L", { { 13, 5 }, { 14, 5 } })
  end
  return c.grid()
end
local bones_a, bones_b, bones_c = bonePile("a"), bonePile("b"), bonePile("c")

-- ---------------------------------------------------------------- crypt_pew (16x16)
-- A chapel bench seen from the nave: a slatted backrest, the seat's top lit, a dark apron and stubby legs. It runs
-- the full width of the tile and is open at both ends so a row of them joins into one long pew; the end posts show
-- where one section stops.
local function pew()
  local c = cv(16, 16)
  c.rect(0, 2, 15, 2, "t"); c.rect(0, 3, 15, 5, "N"); c.rect(0, 6, 15, 6, "n")
  for x = 3, 15, 4 do c.rect(x, 3, x, 5, "n") end
  c.rect(0, 7, 15, 7, "K")
  c.rect(0, 8, 15, 9, "t"); c.rect(0, 10, 15, 10, "N"); c.rect(0, 11, 15, 12, "n")
  c.rect(0, 8, 0, 14, "N"); c.rect(15, 8, 15, 14, "n"); c.rect(0, 2, 0, 6, "t"); c.rect(15, 2, 15, 6, "n")
  c.rect(1, 13, 2, 14, "n"); c.rect(13, 13, 14, 14, "n"); c.rect(1, 13, 1, 13, "N")
  return outline(c.grid(), "K")
end
local crypt_pew = pew()

-- ---------------------------------------------------------------- crypt_banner (16x32, wall)
-- A hanging cloth banner on a wooden rod, swallow-tailed, gold-trimmed, with a gold flame on a red field. Drawn over
-- a wall face (the rod sits against the wall's lip, the cloth hangs down the face).
local function banner()
  local c = cv(16, 32)
  c.rect(1, 6, 14, 6, "N"); c.rect(1, 7, 14, 7, "n"); c.pts("o", { { 1, 6 }, { 14, 6 } }); c.pts("Y", { { 0, 6 }, { 15, 6 }, { 0, 7 }, { 15, 7 } })
  c.rect(2, 8, 13, 26, "R"); c.rect(12, 8, 13, 26, "r"); c.rect(2, 8, 2, 26, "p")
  for y = 9, 26, 1 do if y % 3 ~= 0 then c.set(7, y, "r") end end
  c.rect(2, 9, 13, 9, "o"); c.rect(2, 10, 13, 10, "O")
  c.rect(2, 24, 13, 24, "O"); c.rect(2, 25, 13, 25, "o")
  c.rect(5, 26, 10, 26, "R"); c.rect(10, 26, 13, 26, "r")
  -- swallow tail
  for y = 27, 30 do
    local k = y - 26
    c.rect(2, y, 6 - k, y, "R"); c.rect(9 + k, y, 13, y, "r")
  end
  -- the flame: a gold teardrop with a hot heart
  c.pts("Y", { { 8, 13 }, { 8, 14 }, { 7, 15 }, { 8, 15 }, { 7, 16 }, { 8, 16 }, { 9, 16 }, { 6, 17 }, { 7, 17 }, { 8, 17 }, { 9, 17 },
    { 6, 18 }, { 7, 18 }, { 8, 18 }, { 9, 18 }, { 7, 19 }, { 8, 19 } })
  c.pts("o", { { 9, 15 }, { 10, 17 }, { 10, 18 }, { 9, 19 }, { 6, 19 } }); c.pts("W", { { 7, 18 }, { 8, 18 } }); c.pts("O", { { 7, 20 }, { 8, 20 }, { 9, 20 }, { 6, 20 }, { 10, 19 } })
  return outline(c.grid(), "K")
end
local crypt_banner = banner()

-- ---------------------------------------------------------------- crypt_shelf (16x16)
-- A dark wood reliquary shelf, two tiers. Candles (a flame that flickers) over clay urns; the `skulls` variant holds
-- the ossuary's skulls and a long bone instead.
local function shelfFrame(c)
  c.rect(1, 1, 14, 14, "n"); c.rect(1, 1, 14, 1, "N"); c.rect(1, 1, 1, 14, "N")
  c.rect(3, 3, 12, 6, "K"); c.rect(3, 9, 12, 12, "K")
  c.rect(1, 7, 14, 8, "N"); c.rect(1, 8, 14, 8, "n"); c.rect(1, 13, 14, 14, "n"); c.rect(1, 13, 14, 13, "N")
  c.pts("t", { { 2, 7 }, { 3, 7 }, { 4, 7 }, { 2, 13 }, { 3, 13 } })
end
local function shelfCandles(flicker)
  local c = cv(16, 16); shelfFrame(c)
  local fl = flicker and "o" or "Y"
  for _, p in ipairs({ { 4, 4 }, { 8, 3 }, { 11, 5 } }) do
    c.rect(p[1], p[2] + 1, p[1], 6, "w"); c.set(p[1], p[2], fl); c.set(p[1] + 1, p[2] + 1, "L")
  end
  -- urns: clay, banded, one pale
  c.rect(4, 10, 6, 12, "N"); c.pts("n", { { 6, 11 }, { 6, 12 }, { 5, 12 } }); c.pts("t", { { 4, 10 }, { 4, 11 } }); c.rect(4, 9, 6, 9, "K"); c.rect(5, 9, 5, 9, "n")
  c.rect(9, 10, 11, 12, "w"); c.pts("L", { { 11, 11 }, { 11, 12 }, { 10, 12 } }); c.pts("W", { { 9, 10 }, { 9, 11 } }); c.pts("K", { { 10, 10 } })
  return outline(c.grid(), "K")
end
local function shelfSkulls()
  local c = cv(16, 16); shelfFrame(c)
  local function sk(x, y)
    c.rect(x, y, x + 2, y + 1, "w"); c.set(x + 3, y, "L"); c.set(x + 3, y + 1, "L"); c.set(x, y, "W")
    c.set(x, y + 1, "K"); c.set(x + 2, y + 1, "K"); c.rect(x, y + 2, x + 2, y + 2, "L"); c.set(x + 1, y + 2, "k")
  end
  sk(4, 4); sk(9, 4)
  c.rect(3, 12, 12, 12, "w"); c.rect(4, 11, 4, 11, "w"); c.rect(11, 11, 11, 11, "w"); c.pts("L", { { 5, 12 }, { 8, 12 } }); c.pts("W", { { 3, 12 } })
  c.rect(5, 10, 6, 10, "w"); c.rect(8, 10, 10, 10, "L"); c.set(5, 10, "W")
  return outline(c.grid(), "K")
end
local function shelfUrns()
  local c = cv(16, 16); shelfFrame(c)
  -- top tier: a small gilded casket between two tall urns
  c.rect(6, 4, 9, 6, "o"); c.rect(6, 4, 9, 4, "Y"); c.rect(6, 6, 9, 6, "O"); c.pts("K", { { 7, 5 }, { 8, 5 } })
  c.rect(4, 3, 4, 6, "t"); c.rect(5, 4, 5, 6, "n"); c.rect(11, 3, 11, 6, "t"); c.rect(12, 4, 12, 6, "n")
  -- bottom tier: three clay urns, the middle one pale
  c.rect(4, 10, 5, 12, "N"); c.pts("t", { { 4, 10 }, { 4, 11 } }); c.pts("n", { { 5, 12 }, { 5, 11 } })
  c.rect(7, 9, 8, 12, "w"); c.pts("W", { { 7, 9 }, { 7, 10 } }); c.pts("L", { { 8, 11 }, { 8, 12 } }); c.pts("K", { { 8, 9 } })
  c.rect(10, 10, 11, 12, "N"); c.pts("t", { { 10, 10 }, { 10, 11 } }); c.pts("n", { { 11, 12 }, { 11, 11 } })
  return outline(c.grid(), "K")
end
local crypt_shelf_a, crypt_shelf_b, crypt_shelf_skulls, crypt_shelf_urns = shelfCandles(false), shelfCandles(true), shelfSkulls(), shelfUrns()

-- ---------------------------------------------------------------- crypt_bell (16x16)
-- A bronze bell hung in a timber A-frame: two posts, a crossbeam, the bell on its yoke, the clapper below the lip.
local function bell()
  local c = cv(16, 16)
  -- an iron A-frame: lit left edges, shaded right edges
  c.rect(2, 3, 3, 13, "E"); c.rect(2, 3, 2, 13, "L"); c.rect(12, 3, 13, 13, "E"); c.rect(13, 3, 13, 13, "k")   -- a pixel in from the edge: the K outline closes round the whole frame
  c.rect(1, 1, 14, 1, "L"); c.rect(1, 2, 14, 2, "E"); c.rect(1, 3, 14, 3, "k")
  c.rect(1, 14, 14, 14, "E")
  c.pts("k", { { 7, 4 }, { 8, 4 } })
  local rows = { [5] = { 7, 8 }, [6] = { 6, 9 }, [7] = { 5, 10 }, [8] = { 5, 10 }, [9] = { 5, 10 }, [10] = { 4, 11 }, [11] = { 4, 11 }, [12] = { 3, 12 } }
  for y, r in pairs(rows) do
    for x = r[1], r[2] do
      local u = (x - r[1]) / (r[2] - r[1])
      c.set(x, y, u < 0.2 and "o" or u < 0.55 and "N" or u < 0.85 and "n" or "K")
    end
  end
  c.rect(3, 12, 12, 12, "n"); c.rect(3, 12, 5, 12, "N"); c.pts("o", { { 3, 12 } })   -- the lip
  c.pts("Y", { { 6, 6 }, { 6, 7 }, { 6, 8 }, { 5, 10 }, { 5, 11 } })
  c.pts("K", { { 7, 13 }, { 8, 13 } }); c.pts("o", { { 7, 14 }, { 8, 14 } })
  return outline(c.grid(), "K")
end
local crypt_bell = bell()

-- ================================================================ output
return {
  { name = "crypt2_tiles", kind = "tileset", w = 16, h = 16, anims = {
      { name = "floor_a", frames = { floor_a }, dur = 1 },
      { name = "floor_b", frames = { floor_b }, dur = 1 },
      { name = "floor_crack", frames = { floor_crack }, dur = 1 },
      { name = "floor_shadow", frames = { floor_shadow }, dur = 1 },
      { name = "wall_top", frames = { wall_top }, dur = 1 },
      { name = "wall_face", frames = { wall_face }, dur = 1 },
      { name = "wall_face_b", frames = { wall_face_b }, dur = 1 },
      { name = "water", frames = { water1, water2 }, dur = 0.5 },
      { name = "water_edge", frames = { water_edge }, dur = 1 },
      { name = "water_low", frames = { water_low1, water_low2 }, dur = 0.22 },
      { name = "pit", frames = { pit }, dur = 1 },
      { name = "pit_edge", frames = { pit_edge }, dur = 1 },
      { name = "crumble", frames = { crumble1, crumble2, crumble3 }, dur = 0.3, loop = false },
      { name = "cracked_wall", frames = { cracked_wall }, dur = 1 },
      { name = "wet_floor", frames = { wet_floor }, dur = 1 },
      { name = "wet_floor_b", frames = { wet_floor_b }, dur = 1 },
      { name = "wet_floor_c", frames = { wet_floor_c }, dur = 1 },
      { name = "drained", frames = { drained }, dur = 1 },
  } },
  { name = "crypt_cracked", kind = "tileset", w = 16, h = 16, anims = {
      { name = "b1", frames = { cracked_b1 }, dur = 1 },
      { name = "b2", frames = { cracked_b2 }, dur = 1 },
  } },
  { name = "crypt_stairs_down", kind = "prop", w = 32, h = 32, anims = {
      { name = "idle", frames = { sdown }, dur = 1 },
  } },
  { name = "crypt_statue_b", kind = "prop", w = 16, h = 32, anims = {
      { name = "warden", frames = { statue_warden }, dur = 1 },
      { name = "broken", frames = { statue_broken }, dur = 1 },
      { name = "grave", frames = { statue_grave }, dur = 1 },
  } },
  { name = "crypt_altar", kind = "prop", w = 32, h = 32, anims = {
      { name = "closed", frames = { altar_closed }, dur = 1 },
      { name = "open", frames = { altar_open }, dur = 1 },
  } },
  { name = "crypt_brazier", kind = "prop", w = 16, h = 32, anims = {
      { name = "cold", frames = { brazier_cold }, dur = 1 },
      { name = "burn", frames = { brazier_burn1, brazier_burn2, brazier_burn3 }, dur = 0.12 },
  } },
  { name = "crypt_plate", kind = "prop", w = 16, h = 16, anims = {
      { name = "up", frames = { plate_up }, dur = 1 },
      { name = "down", frames = { plate_down }, dur = 1 },
  } },
  { name = "crypt_sarcophagus", kind = "prop", w = 16, h = 24, anims = {
      { name = "idle", frames = { sarcophagus }, dur = 1 },
  } },
  { name = "crypt_orb", kind = "prop", w = 16, h = 16, anims = {
      { name = "red", frames = { orb_red }, dur = 1 },
      { name = "blue", frames = { orb_blue }, dur = 1 },
  } },
  { name = "crypt_peg", kind = "prop", w = 16, h = 16, anims = {
      { name = "red_up", frames = { peg_red_up }, dur = 1 },
      { name = "red_down", frames = { peg_red_down }, dur = 1 },
      { name = "blue_up", frames = { peg_blue_up }, dur = 1 },
      { name = "blue_down", frames = { peg_blue_down }, dur = 1 },
  } },
  { name = "crypt_blade", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { blade_idle }, dur = 1 },
      { name = "glint", frames = { blade_glint }, dur = 1 },
      { name = "spin", frames = { blade_spin1, blade_spin2 }, dur = 0.05 },
  } },
  { name = "crypt_lever", kind = "prop", w = 16, h = 16, anims = {
      { name = "up", frames = { lever_up }, dur = 1 },
      { name = "down", frames = { lever_down }, dur = 1 },
  } },
  { name = "crypt_tablet", kind = "prop", w = 16, h = 32, anims = {
      { name = "idle", frames = { tablet }, dur = 1 },
  } },
  { name = "crypt_map", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crypt_map }, dur = 1 },
  } },
  { name = "crypt_compass", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crypt_compass }, dur = 1 },
  } },
  { name = "crypt_rack", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crypt_rack }, dur = 1 },
  } },
  { name = "crypt_bones", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { bones_a }, dur = 1 },
      { name = "b", frames = { bones_b }, dur = 1 },
      { name = "c", frames = { bones_c }, dur = 1 },
  } },
  { name = "crypt_pew", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crypt_pew }, dur = 1 },
  } },
  { name = "crypt_banner", kind = "prop", w = 16, h = 32, anims = {
      { name = "idle", frames = { crypt_banner }, dur = 1 },
  } },
  { name = "crypt_shelf", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crypt_shelf_a, crypt_shelf_b }, dur = 0.35 },
      { name = "skulls", frames = { crypt_shelf_skulls }, dur = 1 },
      { name = "urns", frames = { crypt_shelf_urns }, dur = 1 },
  } },
  { name = "crypt_bell", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crypt_bell }, dur = 1 },
  } },
}
