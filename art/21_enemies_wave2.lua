-- Enemy roster, wave 2. All 16x16, 3/4 view facing right (flip in engine for left).
-- crab (sideways scuttler), cactus (stationary), stormcloud (flyer, ranged),
-- beetle (tank), imp (fire, hopper).

-- local helper: read a pixel from a grid (0-based)
local function rows_of(g)
  local t = {}
  for line in (g.."\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+",""):gsub("%s+$","")
    if #line > 0 then t[#t+1] = line end
  end
  return t
end
-- mixcols(a, b, pred): take columns where pred(x) is true from b, others from a
local function mixcols(a, b, pred)
  local rb = rows_of(b)
  return paint(a, function(x, y, ch) if pred(x) then return rb[y+1]:sub(x+1, x+1) end end)
end

-- Krabbo: cranky orange crab. Scuttles sideways, claws up.
local crab1 = [[
................
................
..KK........KK..
.KOOK......KOOK.
.KOKOK....KOKOK.
.KOOKKKKKKKKOOK.
.KKKOOOOOOOOKKK.
..KOOKWOOKWOOK..
..KOOKKOOKKOOK..
..KOOOOOOOOOOK..
..KOOOKKKKOORK..
..KROOOOOOORRK..
..KKRRRRRRRRKK..
.KRK.KRK.KRK.KRK
.KRK.KRK.KRK.KRK
.KKK.KKK.KKK.KKK
]]
local crab2 = replace_rows(shift(crab1, 0, 1), 14, [[
KRK.KRK..KRK.KRK
KKK.KKK..KKK.KKK
]])

-- Prickle: scowling cactus. Stationary; "walk" is an arm wiggle.
local cactus1 = [[
.....KKKKKK.....
...WKGGGGGGKW...
...KGGWGGGGGK...
.KKKGWGGGGGGKKK.
KGGKGGGGGGGGKGgK
KGGKGKKGGGKKGGgK
KGGKGKWGGGKWGGgK
KGGKGKKGGGKKGGgK
KGGGGGGGGGGGGGgK
KGGGGGGKKKKGGGgK
KKKKGGGGGGGGKKKK
...KGGGGGGGgK...
..WKGGGGGGGgK...
...KGGGGGGGgKW..
...KgGGGGGGggK..
...KKKKKKKKKK...
]]
-- arms up 1px (columns 0-2 and 13-15 shifted up); row 15 keeps the base
local cactus2 = mixcols(cactus1, shift(cactus1, 0, -1), function(x) return x <= 2 or x >= 13 end)

-- Grumblenimbus: storm cloud, flyer. Frame 2 flickers a bolt beneath (ranged telegraph).
local cloud1 = [[
...KKK...KKKK...
..KwwwKKKwwwwK..
.KwWwwwwwwwwwwK.
KwWwwwwwwwwwwwwK
KwwwwwwwwwwwwwwK
KwwwKKwwwwKKwwwK
KwwwKWwwwwKWwwLK
KwwwKKwwwwKKwwLK
KLwwwwwwwwwwwLLK
.KLLwwwKKKwwLLK.
..KKLLLLLLLLKK..
....KKKKKKKK....
................
................
................
................
]]
local cloud2 = replace_rows(cloud1, 13, [[
.......KYK......
......KYK.......
.......KYK......
]])

-- Ironback: armoured beetle, tank. Navy shell with a seam, head peeks out right.
local beetle1 = [[
................
................
....KKKKKK......
..KKbbbbbbKK....
.KbBBbbkbbbbK...
.KbBbbbkbbbbbK..
KbbbbbbkbbbbbbK.
KbbbbbbkbbbbbbKK
KbbbbbbkbbbbKkkK
KbbbbbbkbbbKkKWK
KbbbbbbkbbkKkKKK
.KbbbbbkkkkKkkkK
..KKKKKKKKKKKKKK
.KEK.KEK.KEK....
.KEK.KEK.KEK....
.KKK.KKK.KKK....
]]
local beetle2 = replace_rows(shift(beetle1, 0, 1), 15, [[
...KEK.KEK.KEK..
...KKK.KKK.KKK..
]])

-- Cinder: giddy fire imp. Flame hair flickers, hops.
local imp1 = [[
........KK......
.......KYOK.....
......KOYYOK....
.....KOYWYOOK...
....KOOOYYOOOK..
...KKOOOOOOOOKK.
..KRRRRRRRRRRRRK
.KRRRKWRRRRKWRRK
.KRRRKKRRRRKKRRK
.KRRRRRRRRRRRRrK
.KRRKKWKKWKKRrrK
K.KRRRRRRRRRrrK.
KK.KRKRRRRRRKRK.
.KKKKKRRRRRRKK..
.....KrrK.KrrK..
.....KKKK.KKKK..
]]
local imp2 = shift(imp1, 0, -1)
imp2 = paint(imp2, function(x, y, ch)
  if y <= 4 then if ch == "O" then return "Y" elseif ch == "Y" then return "O" end end
end)
imp2 = replace_rows(imp2, 15, [[
....KrrK...KrrK.
....KKKK...KKKK.
]])

return {
  { name="crab",       kind="enemy", w=16, h=16, anims={ { name="walk", frames={crab1, crab2}, dur=0.14 } } },
  { name="cactus",     kind="enemy", w=16, h=16, anims={ { name="walk", frames={cactus1, cactus2}, dur=0.4 } } },
  { name="stormcloud", kind="enemy", w=16, h=16, anims={ { name="walk", frames={cloud1, cloud2}, dur=0.25 } } },
  { name="beetle",     kind="enemy", w=16, h=16, anims={ { name="walk", frames={beetle1, beetle2}, dur=0.3 } } },
  { name="imp",        kind="enemy", w=16, h=16, anims={ { name="walk", frames={imp1, imp2}, dur=0.15 } } },
}
