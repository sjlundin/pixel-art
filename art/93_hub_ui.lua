-- Village hub, part 4: UI for meta progression. Stat icons (8x8) for the shrine's invest screen,
-- pips for stat levels, lock / check / cross / arrows / stars, the acorn meta currency, a gold
-- 24x24 panel (same 4px border as ui_panel so drawPanel works), and NPC speech bubbles.
-- NES rules: K outline, W bevel, Y = selected / reward, R = danger, c B = magic.

-- ---- stat icons 8x8 ----
local might = [[
...KK...
..KwWK..
..KwwK..
..KwwK..
.KKKKKK.
.KooooK.
..KNNK..
...KK...
]]
local armor = [[
.KKKKKK.
KBBBWBBK
KBBBBBBK
KBBYBBBK
.KBBBBK.
.KBbbBK.
..KbbK..
...KK...
]]
local haste = [[
........
..KKK...
..KNNK..
..KNNK..
..KNNKKK
.KKNNNNK
KnnnnnnK
KKKKKKKK
]]
haste = paint(haste, function(x, y, ch)
  if ch == "." and y >= 2 and y <= 5 and x == 0 then return "w" end   -- speed lines
end)
local luck = [[
.KK.KK..
KGGKGGK.
KGGGGGK.
.KKGKK..
KGGGGGK.
KGGKGGK.
.KK.KgK.
......K.
]]
local magnet = [[
KKKKKKKK
KwwKKwwK
KRRKKRRK
KRRKKRRK
KRRRRRRK
KRRRRRRK
.KRRRRK.
..KKKK..
]]
local greed = [[
...KK...
..KooK..
..KKKK..
.KooooK.
KooWoooK
KooooooK
KoooooOK
.KKKKKK.
]]
local cooldown = [[
KKKKKKKK
.KYYYYK.
..KYYK..
...KK...
..KwwK..
.KwYYwK.
KKKKKKKK
........
]]
local area = [[
..KKKK..
.KcWccK.
KcKKKKcK
KcK..KcK
KcK..KcK
KcKKKKcK
.KccccK.
..KKKK..
]]
local revive = [[
......K.
....KKWK
...KWWWK
..KWWWK.
.KWWWK..
KKWWK...
KwKK....
.K......
]]
local xp = [[
...K....
..KYK...
KKKYYKKK
KYYYYYYK
.KYYYYK.
..KYYK..
.KYKKYK.
.KK..KK.
]]
local amount = [[
...KK...
..KcWK..
..KKKK..
.KK.KK..
KcWKcWK.
KccKccK.
.KK.KK..
........
]]
local growth = [[
.KK..KK.
KGGKKGGK
.KGKKGK.
..KGGK..
...KK...
..KnnK..
.KnnnnK.
.KKKKKK.
]]

-- ---- pips: stat level dots ----
local pip_empty = [[
.KKKKK..
KkkkkkK.
KkkkkkK.
KkkkkkK.
KkkkkkK.
.KKKKK..
........
........
]]
local pip_full = paint(recolor(pip_empty, { k = "Y" }), function(x, y) if x == 1 and y == 1 then return "W" end end)
local pip_max  = paint(recolor(pip_empty, { k = "c" }), function(x, y) if x == 1 and y == 1 then return "W" end end)

-- ---- small glyph icons ----
local check = [[
......K.
.....KGK
....KGGK
K..KGGK.
KGKGGK..
KGGGK...
.KGK....
..K.....
]]
local cross = [[
K.....K.
KRK..KRK
.KRKKRK.
..KRRK..
..KRRK..
.KRKKRK.
KRK..KRK
K.....K.
]]
local arrow = [[
...K....
...KK...
KKKKWK..
KWWWWWK.
KKKKWK..
...KK...
...K....
........
]]
local arrow_sel = recolor(arrow, { W = "Y" })
local star_full = [[
...KK...
...KYK..
.KKKYKKK
KYYYWYYK
.KYYYYK.
..KYYYK.
.KYKKYK.
.KK...KK
]]
local star_empty = recolor(star_full, { Y = "k", W = "E" })
local plus = [[
.KKKKKK.
KkkkWkkK
KkkkWkkK
KkWWWWWK
KkkkWkkK
KkkkWkkK
.KKKKKK.
........
]]
local minus = [[
.KKKKKK.
KkkkkkkK
KkkkkkkK
KkWWWWWK
KkkkkkkK
KkkkkkkK
.KKKKKK.
........
]]

-- ---- acorn: meta currency earned per run, spent in the village ----
local acorn1 = [[
...KK...
..KnnK..
.KnnnnK.
KKKKKKKK
KttWttsK
KttttssK
.KtsssK.
..KKKK..
]]
local acorn2 = [[
...KK...
..KnnK..
.KnnnnK.
KKKKKKKK
KtttttsK
KtWtttsK
.KtsssK.
..KKKK..
]]

-- ---- lock 16x16: shown over locked heroes, loadouts and shop items ----
local lock = [[
.....KKKKKK.....
....KLLLLLLK....
...KLLKKKKLLK...
...KLLK..KLLK...
...KLLK..KLLK...
..KKKKKKKKKKKK..
..KooooooooooK..
..KoYooooooooK..
..KooooKKooooK..
..KoooKKKKoooK..
..KooooKKooooK..
..KooooKKooooK..
..KoooooooooOK..
..KOOOOOOOOOOK..
..KKKKKKKKKKKK..
................
]]
-- open lock: shackle lifted and swung left, right leg free
local lock_open = paint(lock, function(x, y, ch) if y <= 4 then return "." end end)
lock_open = paint(lock_open, function(x, y, ch)
  local shackle = {
    [0] = "..KKKKKK........",
    [1] = ".KLLLLLLK.......",
    [2] = "KLLKKKKLLK......",
    [3] = "KLLK..KLLK......",
    [4] = "KLLK...KK.......",
  }
  if shackle[y] then local c = shackle[y]:sub(x + 1, x + 1); if c ~= "." then return c end end
end)

-- ---- gold panel 24x24: 4px border like ui_panel (K, Y bevel, o, n fill) ----
local function panel(w, h)
  local rows = {}
  rows[1] = ".." .. string.rep("K", w-4) .. ".."
  rows[2] = ".K" .. string.rep("Y", w-4) .. "K."
  rows[3] = "KYY" .. string.rep("o", w-6) .. "YYK"
  for y = 4, h-3 do rows[y] = "KYo" .. string.rep("n", w-6) .. "oYK" end
  rows[h-2] = "KYY" .. string.rep("o", w-6) .. "YYK"
  rows[h-1] = ".K" .. string.rep("Y", w-4) .. "K."
  rows[h]   = ".." .. string.rep("K", w-4) .. ".."
  return table.concat(rows, "\n")
end
local panel_gold = panel(24, 24)
local panel_wood = recolor(panel_gold, { Y = "t", o = "N", n = "n" })

-- ---- speech bubbles 16x16: tail bottom-left, hovers above an NPC ----
local bubble_dots = [[
..KKKKKKKKKKK...
.KWWWWWWWWWWWK..
KWWWWWWWWWWWWWK.
KWWKKWWKKWWKKWK.
KWWKKWWKKWWKKWK.
KWWWWWWWWWWWWWK.
.KWWWWWWWWWWWK..
..KKKKWWWKKKK...
.....KWWK.......
.....KWK........
.....KK.........
................
................
................
................
................
]]
local bubble_alert = [[
..KKKKKKKKKKK...
.KWWWWWWWWWWWK..
KWWWWWKRRKWWWWK.
KWWWWWKRRKWWWWK.
KWWWWWKRRKWWWWK.
KWWWWWWKKWWWWWK.
.KWWWWKRRKWWWK..
..KKKKKKKKKKK...
.....KWWK.......
.....KWK........
.....KK.........
................
................
................
................
................
]]
local bubble_coin = paint(bubble_dots, function(x, y, ch)
  if y >= 3 and y <= 4 and (ch == "K") and x >= 3 and x <= 12 then return "W" end
end)
bubble_coin = paint(bubble_coin, function(x, y, ch)
  local coin = { [1] = "..KKKK..", [2] = ".KYYYYK.", [3] = "KYWYYYoK", [4] = "KYYYYYoK", [5] = "KYYYYooK", [6] = ".KooooK." }
  if coin[y] then local c = coin[y]:sub(x - 3, x - 3); if x >= 4 and x <= 11 and c ~= "." and c ~= "" then return c end end
end)

local function one(name, g) return { name = name, frames = { g } } end
return {
  { name = "ui_stat", kind = "ui", w = 8, h = 8, anims = {
      one("might", might), one("armor", armor), one("haste", haste), one("luck", luck),
      one("magnet", magnet), one("greed", greed), one("cooldown", cooldown), one("area", area),
      one("revive", revive), one("xp", xp), one("amount", amount), one("growth", growth),
  } },
  { name = "ui_pip", kind = "ui", w = 8, h = 8, anims = { one("empty", pip_empty), one("full", pip_full), one("max", pip_max) } },
  { name = "ui_glyph", kind = "ui", w = 8, h = 8, anims = {
      one("check", check), one("cross", cross), one("arrow", arrow), one("arrow_sel", arrow_sel),
      one("star", star_full), one("star_empty", star_empty), one("plus", plus), one("minus", minus),
  } },
  { name = "acorn", kind = "pickup", w = 8, h = 8, anims = { { name = "idle", frames = { acorn1, acorn2 }, durs = { 0.9, 0.15 } } } },
  { name = "ui_lock", kind = "ui", w = 16, h = 16, anims = { one("locked", lock), one("open", lock_open) } },
  { name = "ui_panel_gold", kind = "ui", w = 24, h = 24, anims = { one("gold", panel_gold), one("wood", panel_wood) } },
  { name = "ui_bubble", kind = "ui", w = 16, h = 16, anims = { one("dots", bubble_dots), one("alert", bubble_alert), one("coin", bubble_coin) } },
}
