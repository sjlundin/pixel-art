-- Village hub, part 2: buildings (32x32) and the cart (32x16).
-- Shops share one body (roof + wall + door + windows + hanging sign) so the village reads as one
-- place; each shop swaps roof colour, wall material and sign icon. Landmarks (shrine, portal,
-- market stall, well, windmill) are hand-drawn. Doors sit at the bottom centre so an NPC can
-- stand in front; row 31 is the base outline that meets the ground tile.

local function rows_of(g)
  local t = {}
  for line in (g.."\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+",""):gsub("%s+$","")
    if #line > 0 then t[#t+1] = line end
  end
  return t
end
-- blit(base, top, x, y): paste top's opaque pixels onto base at offset
local function blit(base, top, ox, oy)
  local rt = rows_of(top)
  return paint(base, function(x, y)
    local ty, tx = y - oy + 1, x - ox + 1
    if rt[ty] and tx >= 1 and tx <= #rt[ty] then
      local c = rt[ty]:sub(tx, tx); if c ~= "." then return c end
    end
  end)
end

-- ---- shared parts ----
-- Roof: rows 4..14. Ridge 14 wide, eave full width. mid = base tile colour, dark = right slope
-- and eave underside, light = one highlight run top-left.
local function roof(light, mid, dark)
  return paint(blank(32, 32), function(x, y)
    if y < 4 or y > 14 then return nil end
    if y == 4 then if x >= 9 and x <= 22 then return "K" end return nil end
    if y == 14 then return "K" end
    local pad = 13 - y
    if x < pad or x > 31 - pad then return nil end
    if x == pad or x == 31 - pad then return "K" end
    if y == 13 then return dark end
    if x >= (18 + y) - 4 then return dark end
    if y == 5 and x >= 9 and x <= 12 then return light end
    if y == 6 and x >= 8 and x <= 9 then return light end
    return mid
  end)
end
-- Wall: rows 15..30 between x=1 and x=30 outlines, base outline row 31.
local function wall(fill)
  return paint(blank(32, 32), function(x, y)
    if y < 15 or y > 31 then return nil end
    if y == 31 then if x >= 1 and x <= 30 then return "K" end return nil end
    if x == 1 or x == 30 then return "K" end
    if x < 1 or x > 30 then return nil end
    return fill(x, y)
  end)
end
local function plaster(x, y)
  if y == 15 then return "n" end
  if x == 9 or x == 22 then return "n" end
  if x == 29 or y == 30 then return "s" end
  return "t"
end
local function stone(x, y)
  if x == 29 or y == 30 then return "E" end
  if y % 4 == 3 then return "E" end
  if (x + math.floor(y / 4) * 4) % 8 == 2 then return "E" end
  return "L"
end
local function wood(x, y)
  if x == 29 then return "n" end
  if y % 4 == 2 then return "n" end
  if y % 4 == 3 and x % 8 == 3 then return "t" end
  return "N"
end
-- Door 8x8 (rows 23..30), arched, brass knob
local door = [[
..KKKK..
.KnNNnK.
KnNNNNnK
KnNNNNnK
KnNNNNnK
KnNNNoNK
KnNNNNnK
KnNNNNnK
]]
local door_wide = [[
..KKKKKKKK..
.KnNNNNNNnK.
KnNNNKKNNNnK
KnNNNKKNNNnK
KnNNNKKNNNnK
KnNNoKKoNNnK
KnNNNKKNNNnK
KnNNNKKNNNnK
]]
-- Window 6x6, glass with a top-left glint; lit variant for the tavern flicker
local window = [[
KKKKKK
KWcKcK
KccKBK
KccKBK
KcBKBK
KKKKKK
]]
local window_lit = recolor(window, { c = "Y", B = "o", W = "W" })
local window_round = [[
.KKKK.
KWccBK
KccKBK
KccKBK
KcBBBK
.KKKK.
]]
-- Hanging sign 12x8: two chain links, pale board, 10x5 icon area at (1,2). Icons carry their
-- own K outline so they pop against the board.
local function sign(icon)
  local board = [[
..K......K..
KKKKKKKKKKKK
KttttttttttK
KttttttttttK
KttttttttttK
KttttttttttK
KttttttttttK
KKKKKKKKKKKK
]]
  return blit(board, icon, 1, 2)
end
local icon_anvil = [[
.KKKKKKKK.
KLLLLLLEEK
.KKKLEEKK.
...KLEK...
..KKKKKK..
]]
local icon_potion = [[
....KK....
...KGGK...
..KGWGGK..
..KGGGGK..
...KKKK...
]]
local icon_mug = [[
..KWWWKK..
..KYYYKoK.
..KYYYKoK.
..KYYYKK..
..KKKKK...
]]
local icon_scroll = [[
.KKKKKKKK.
KNKWWWWKNK
KNKWkkWKNK
KNKWWWWKNK
.KKKKKKKK.
]]
local icon_coin = [[
...KKKK...
..KYWYoK..
..KYYYoK..
..KYYooK..
...KKKK...
]]
local icon_shield = [[
..KKKKKK..
..KBBYBK..
..KBYYYK..
...KBYK...
....KK....
]]
-- Chimney 5x7 with a 2-frame smoke puff above it
local chimney = [[
.....
.....
KKKKK
KLLEK
KLLEK
KLLEK
KLLEK
]]
local smoke1 = [[
.....
..ww.
.wLw.
..w..
]]
local smoke2 = [[
.ww..
wLLw.
.ww..
.....
]]

local function body(roof_grid, wall_grid)
  return overlay(wall_grid, roof_grid)
end

-- ---- Smithy: slate roof, stone wall, forge-lit windows, anvil sign, smoking chimney ----
local smithy = body(roof("w", "L", "E"), wall(stone))
smithy = blit(smithy, door_wide, 10, 23)
smithy = blit(smithy, recolor(window, { c = "O", B = "R", W = "Y" }), 3, 17)
smithy = blit(smithy, recolor(window, { c = "O", B = "R", W = "Y" }), 23, 17)
smithy = blit(smithy, sign(icon_anvil), 10, 15)
smithy = blit(smithy, chimney, 24, 1)
local smithy1 = blit(smithy, smoke1, 24, 0)
local smithy2 = blit(smithy, smoke2, 24, 0)

-- ---- Apothecary: plum roof, half-timbered plaster, round window, potion sign ----
local apothecary = body(roof("u", "P", "v"), wall(plaster))
apothecary = blit(apothecary, door, 12, 23)
apothecary = blit(apothecary, window_round, 3, 17)
apothecary = blit(apothecary, window, 23, 17)
apothecary = blit(apothecary, sign(icon_potion), 10, 15)
-- herbs drying under the eave
apothecary = blit(apothecary, [[
G.G
gGg
.g.
]], 26, 15)

-- ---- Tavern: red roof, wood planks, two lit windows that flicker, mug sign ----
local tavern = body(roof("p", "R", "r"), wall(wood))
tavern = blit(tavern, door, 12, 23)
tavern = blit(tavern, sign(icon_mug), 10, 15)
tavern = blit(tavern, chimney, 5, 1)
local tavern1 = blit(blit(tavern, window_lit, 3, 17), window_lit, 23, 17)
local tavern2 = blit(blit(tavern, recolor(window_lit, { Y = "o" }), 3, 17), recolor(window_lit, { Y = "o" }), 23, 17)
tavern1 = blit(tavern1, smoke1, 5, 0)
tavern2 = blit(tavern2, smoke2, 5, 0)

-- ---- Library / scroll house: blue roof, stone wall, tall arched windows, book sign ----
local library = body(roof("c", "B", "b"), wall(stone))
library = blit(library, door, 12, 23)
library = blit(library, window_round, 3, 16)
library = blit(library, window_round, 23, 16)
library = blit(library, [[
KKKKKK
KcBBBK
KKKKKK
]], 3, 21)
library = blit(library, [[
KKKKKK
KcBBBK
KKKKKK
]], 23, 21)
library = blit(library, sign(icon_scroll), 10, 15)

-- ---- Hero hall: green roof, stone wall, wide door, banners, a flag on the ridge ----
local hall = body(roof("G", "g", "h"), wall(stone))
hall = blit(hall, door_wide, 10, 23)
hall = blit(hall, sign(icon_shield), 10, 15)
-- banners either side of the door
local banner_small = [[
KKKKKK
KRRRRK
KRRYRK
KRYYYK
KRRYRK
KRRRRK
KrKKrK
KK..KK
]]
hall = blit(hall, banner_small, 3, 16)
hall = blit(hall, recolor(banner_small, { R = "B", r = "b" }), 23, 16)
-- flag pole on the ridge
hall = blit(hall, [[
.KKKK..
KYYYYK.
KYYYYYK
KYYYYK.
.KKKK..
..K....
..K....
]], 14, 0)
local hall1 = hall
local hall2 = blit(hall, [[
.KKK...
KYYYK..
KYYYYK.
KYYYK..
.KKK...
]], 14, 0)
hall2 = paint(hall2, function(x, y, ch) if y <= 4 and x == 20 then return "." end end)

-- ---- Shrine: stat altar. Stone pediment, two pillars, floating gem that pulses ----
local shrine1 = [[
................................
................................
...............KK...............
..............KLLK..............
.............KLLwLK.............
............KLLLLLEK............
...........KLLLLLLLEK...........
..........KLLLLLLLLLEK..........
.........KLLLLLLLLLLLEK.........
........KLLLLLLLLLLLLLEK........
.......KKKKKKKKKKKKKKKKKK.......
.......KLLLLLLLLLLLLLLLEK.......
.......KKKKKKKKKKKKKKKKKK.......
........KwLEK......KwLEK........
........KwLEK......KwLEK........
........KwLEK..KK..KwLEK........
........KwLEK.KcWK.KwLEK........
........KwLEKKccBBKKwLEK........
........KwLEKKcBBbKKwLEK........
........KwLEK.KBbK.KwLEK........
........KwLEK..KK..KwLEK........
........KwLEK......KwLEK........
........KwLEK......KwLEK........
........KwLEK......KwLEK........
.......KKwLEKK....KKwLEKK.......
.....KKKKKKKKKKKKKKKKKKKKKK.....
.....KLLLLLLLLLLLLLLLLLLLEK.....
.....KEEEEEEEEEEEEEEEEEEEEK.....
..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..
..KLLLLLLLLLLLLLLLLLLLLLLLLLEK..
..KEEEEEEEEEEEEEEEEEEEEEEEEEEK..
..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..
]]
local shrine2 = replace_rows(shrine1, 15, [[
........KwLEK.KcWK.KwLEK........
........KwLEKKcWBBKKwLEK........
........KwLEKKccBbKKwLEK........
........KwLEK.KBbK.KwLEK........
........KwLEK..KK..KwLEK........
........KwLEK......KwLEK........
]])
-- ---- Portal gate: stone arch with swirling magic; frame 2 shifts the swirl ----
local arch = [[
................................
................................
...........KKKKKKKKKK...........
.........KKLLLLLLLLLLKK.........
.......KKLLLLLLLLLLLLLLKK.......
......KLLLLLLLLLLLLLLLLLEK......
.....KLLLLYLLLLLLLLLLYLLLEK.....
....KLLLLLLKKKKKKKKKKLLLLEEK....
...KLLLLLKKuuuuuuuuuuKKLLLEEK...
...KLLLLKuuuuuuuuuuuuuuKLEEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLYLKuuuuuuuuuuuuuuuuKLYEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLYLKuuuuuuuuuuuuuuuuKLYEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
...KLLLKuuuuuuuuuuuuuuuuKLEEK...
..KKLLLKuuuuuuuuuuuuuuuuKLEEKK..
..KLLLLKuuuuuuuuuuuuuuuuKLEEEK..
..KEEEEKuuuuuuuuuuuuuuuuKEEEEK..
..KKKKKK................KKKKKK..
]]
local function swirl(phase)
  return paint(arch, function(x, y, ch)
    if ch ~= "u" then return nil end
    local dx, dy = x - 15.5, y - 20
    local d = math.sqrt(dx * dx + dy * dy)
    local ang = math.atan(dy, dx)
    local band = math.floor(d * 0.7 + ang * 1.2 + phase) % 4
    if d < 2.2 then return "W" end
    if band == 0 then return "c" elseif band == 1 then return "B" elseif band == 2 then return "b" else return "u" end
  end)
end
local portal1, portal2 = swirl(0), swirl(1)
local portal3 = swirl(2)

-- ---- Market stall: striped awning, posts, counter with goods ----
local stall = [[
................................
................................
................................
................................
................................
................................
..KKKKKKKKKKKKKKKKKKKKKKKKKKKK..
.KRRWWRRWWRRWWRRWWRRWWRRWWRRWWK.
KKRRWWRRWWRRWWRRWWRRWWRRWWRRWWKK
KWRRWWRRWWRRWWRRWWRRWWRRWWRRWWRK
KrrwwrrwwrrwwrrwwrrwwrrwwrrwwrrK
.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
..KNnK....................KNnK..
.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.
KttttttttttttttttttttttttttttttK
KNNNNNNNNNNNNNNNNNNNNNNNNNNNNnnK
KNNNNNNNNNNNNNNNNNNNNNNNNNNNNnnK
KnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnK
KNNNNNNNNNNNNNNNNNNNNNNNNNNNNnnK
KNNNNNNNNNNNNNNNNNNNNNNNNNNNNnnK
KNNNNNNNNNNNNNNNNNNNNNNNNNNNNnnK
KnnnnnnnnnnnnnnnnnnnnnnnnnnnnnnK
.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.
]]
local apple = [[
.Kg.
KRWK
KRRK
.KK.
]]
local loaf = [[
.KKKK.
KYYYoK
KooooK
.KKKK.
]]
local bottle = [[
.KK.
KccK
KcBK
KcBK
.KK.
]]
stall = blit(stall, apple, 7, 18)
stall = blit(stall, apple, 11, 18)
stall = blit(stall, loaf, 15, 18)
stall = blit(stall, bottle, 22, 17)
stall = blit(stall, recolor(bottle, { c = "p", B = "R" }), 25, 17)
-- scalloped awning edge: notch every 4th pixel of the underside
stall = paint(stall, function(x, y, ch)
  if y == 11 and x >= 2 and x <= 29 and x % 4 == 1 then return "." end
  if y == 10 and x >= 2 and x <= 29 and x % 4 == 1 then return "K" end
end)

-- ---- Well: wooden roof, posts, rope and bucket, stone ring ----
local well = [[
................................
................................
................................
................................
............KKKKKKKK............
..........KKNNNNNNNNKK..........
........KKNNNNNNNNNNNNKK........
......KKNNNNNNNNNNNNNNNNKK......
....KKNNNNNNNNNNNNNNNNNNNNKK....
..KKNNNNNNNNNNNNNNNNNNNNNNNNKK..
.KnnnnnnnnnnnnnnnnnnnnnnnnnnnnK.
.KKKKKKKKKKKKKKKKKKKKKKKKKKKKKK.
.......KNnK....n.....KNnK.......
.......KNnK....n.....KNnK.......
.......KNnK....n.....KNnK.......
.......KNnK....n.....KNnK.......
.......KNnK....n.....KNnK.......
.......KNnK...KKKK...KNnK.......
.......KNnK..KNtNNK..KNnK.......
.......KNnK..KNNNnK..KNnK.......
.....KKKKKKKKKKKKKKKKKKKKKK.....
....KLLLLLLLLLLLLLLLLLLLLLLK....
...KLLLKKBBBBBBBBBBBBBKKLLLEK...
...KLLLKBBBcBBBBBBcBBBKLLLEEK...
...KLLLLKKKKKKKKKKKKKKKLLLEEK...
...KLLLLLLLLLLLLLLLLLLLLLEEEK...
...KLLLELLLLELLLLELLLLELLEEEK...
...KLLLLLLLLLLLLLLLLLLLLLEEEK...
...KLELLLLELLLLELLLLELLLLEEEK...
...KLLLLLLLLLLLLLLLLLLLLLEEEK...
...KEEEEEEEEEEEEEEEEEEEEEEEEK...
...KKKKKKKKKKKKKKKKKKKKKKKKKK...
]]
-- roof shading: right half of the wooden roof darker
well = paint(well, function(x, y, ch)
  if y >= 5 and y <= 9 and ch == "N" and x >= 20 then return "n" end
  if y == 5 and (x == 12 or x == 13) then return "t" end
end)

-- ---- Windmill: tapered stone tower, 4 blades, 2 frames (+ and x) ----
local tower = paint(blank(32, 32), function(x, y)
  if y < 14 or y > 31 then return nil end
  if y == 31 then if x >= 4 and x <= 27 then return "K" end return nil end
  local halfw = 6 + math.floor((y - 14) / 3)      -- 6 .. 11
  local left, right = 16 - halfw, 15 + halfw
  if x < left or x > right then return nil end
  if x == left or x == right then return "K" end
  if y == 14 then return "K" end
  if x >= right - 3 then return "E" end
  if y % 5 == 4 then return "E" end
  if (x + math.floor(y / 5) * 3) % 7 == 0 then return "E" end
  return "L"
end)
tower = blit(tower, door, 12, 24)
tower = blit(tower, [[
KKKK
KcBK
KKKK
]], 14, 17)
-- one blade pointing up from the canvas centre (hub at 15.5,15.5), then rot90 x3 for the cross
local blade_up = paint(blank(32, 32), function(x, y)
  if y >= 4 and y <= 14 and x >= 15 and x <= 16 then
    if y == 4 then return "N" end
    if y % 3 == 2 then return "N" end
    return (x == 15) and "t" or "N"
  end
end)
local cross = blade_up
for _ = 1, 3 do blade_up = rot90(blade_up); cross = overlay(cross, blade_up) end
cross = shift(cross, 0, -4)                               -- hub now at rows 11..12
cross = outline(cross)
local xblades = paint(blank(32, 32), function(x, y)
  local hx = (x >= 16) and 16 or 15
  local hy = (y >= 12) and 12 or 11
  local k, j = math.abs(x - hx), math.abs(y - hy)
  if k >= 2 and k <= 10 and (j == k or j == k - 1) then
    if j == k - 1 then return "N" end
    return (k % 3 == 1) and "N" or "t"
  end
end)
xblades = outline(xblades)
local hub = [[
KKKK
KnNK
KNnK
KKKK
]]
local windmill1 = blit(overlay(tower, cross), hub, 14, 10)
local windmill2 = blit(overlay(tower, xblades), hub, 14, 10)

-- ---- Cart 32x16: wooden wagon full of hay, two wheels, shafts to the right ----
local cart = [[
................................
...........KKKKKKK..............
.........KKYYYYYYYKK............
.......KKYYYYYYoYYYYK...........
......KYYYYYYYYYYYYooK..........
..KKKKKKKKKKKKKKKKKKKKKKKKK.....
.KNNNNNNNNNNNNNNNNNNNNNNNNKKKK..
.KNtNNNNNNNNNNNNNNNNNNNNnNKnnK..
.KNNNNKNNNNNNKNNNNNNKNNNnNKKK...
.KnnnnnnnnnnnnnnnnnnnnnnnnK.....
..KKKKKKKKKKKKKKKKKKKKKKKK......
................................
................................
................................
................................
................................
]]
local wheel = [[
.KKKK.
KnNNnK
KNnnNK
KNnnNK
KnNNnK
.KKKK.
]]
cart = blit(cart, wheel, 4, 10)
cart = blit(cart, wheel, 18, 10)

local function one(name, g) return { name = name, frames = { g }, dur = 1 } end
local function two(name, a, b, d) return { name = name, frames = { a, b }, dur = d } end
return {
  { name = "smithy",     kind = "building", w = 32, h = 32, anims = { two("idle", smithy1, smithy2, 0.5) } },
  { name = "apothecary", kind = "building", w = 32, h = 32, anims = { one("idle", apothecary) } },
  { name = "tavern",     kind = "building", w = 32, h = 32, anims = { two("idle", tavern1, tavern2, 0.35) } },
  { name = "library",    kind = "building", w = 32, h = 32, anims = { one("idle", library) } },
  { name = "hero_hall",  kind = "building", w = 32, h = 32, anims = { two("idle", hall1, hall2, 0.4) } },
  { name = "shrine",     kind = "building", w = 32, h = 32, anims = { { name = "idle", frames = { shrine1, shrine2 }, durs = { 0.8, 0.3 } } } },
  { name = "portal",     kind = "building", w = 32, h = 32, anims = { { name = "idle", frames = { portal1, portal2, portal3 }, dur = 0.15 } } },
  { name = "market_stall", kind = "building", w = 32, h = 32, anims = { one("idle", stall) } },
  { name = "well",       kind = "building", w = 32, h = 32, anims = { one("idle", well) } },
  { name = "windmill",   kind = "building", w = 32, h = 32, anims = { two("spin", windmill1, windmill2, 0.3) } },
  { name = "cart",       kind = "building", w = 32, h = 16, anims = { one("idle", cart) } },
}
