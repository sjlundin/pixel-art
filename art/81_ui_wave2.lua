-- UI, wave 2: 4x6 digit font, weapon-slot rarity frames (16x16), title logo (96x32).
-- The logo is the one deliberate exception to "no text in sprites".

local function rows_of(g)
  local t = {}
  for line in (g.."\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+",""):gsub("%s+$","")
    if #line > 0 then t[#t+1] = line end
  end
  return t
end
-- scale2(grid): nearest-neighbour 2x
local function scale2(g)
  local out = {}
  for _, r in ipairs(rows_of(g)) do
    local d = r:gsub(".", function(c) return c..c end)
    out[#out+1] = d; out[#out+1] = d
  end
  return table.concat(out, "\n")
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

-- ---- 3x5 glyphs inside 4x6 cells (1px spacing right and below) ----
local glyphs = {
  ["0"] = "WWW W.W W.W W.W WWW", ["1"] = ".W. WW. .W. .W. WWW", ["2"] = "WWW ..W WWW W.. WWW",
  ["3"] = "WWW ..W WWW ..W WWW", ["4"] = "W.W W.W WWW ..W ..W", ["5"] = "WWW W.. WWW ..W WWW",
  ["6"] = "WWW W.. WWW W.W WWW", ["7"] = "WWW ..W ..W .W. .W.", ["8"] = "WWW W.W WWW W.W WWW",
  ["9"] = "WWW W.W WWW ..W WWW", x = "... W.W .W. W.W ...", slash = "..W ..W .W. W.. W..",
  colon = "... .W. ... .W. ...", plus = "... .W. WWW .W. ...", minus = "... ... WWW ... ...",
  percent = "W.W ..W .W. W.. W.W", dot = "... ... ... ... .W.",
}
local function glyph(spec)
  local out = {}
  for part in spec:gmatch("%S+") do out[#out+1] = part .. "." end
  out[#out+1] = "...."
  return table.concat(out, "\n")
end
local digit_order = { "0","1","2","3","4","5","6","7","8","9","x","slash","colon","plus","minus","percent","dot" }
local digit_anims = {}
for _, k in ipairs(digit_order) do digit_anims[#digit_anims+1] = { name = k, frames = { glyph(glyphs[k]) }, dur = 1 } end

-- ---- weapon-slot rarity frames: hollow 16x16, 1px K, 2px coloured bevel (light TL, dark BR) ----
local function slot2(dark, light)
  return paint(blank(16, 16), function(x, y)
    local edge = math.min(x, y, 15 - x, 15 - y)
    if edge == 0 or edge == 3 then return "K" end
    if edge == 1 or edge == 2 then
      local top = (y == edge) and (x < 15 - edge)
      local left = (x == edge) and (y < 15 - edge)
      if top or left then return light end
      return dark
    end
  end)
end
local slot_common    = slot2("L", "w")
local slot_rare      = slot2("B", "c")
local slot_epic      = slot2("v", "u")
local slot_legendary = slot2("o", "Y")

-- ---- title logo 96x32 ----
-- 5x7 caps for the big word, 4x5 caps for the small word.
local big = {
  M = "W...W WW.WW W.W.W W.W.W W...W W...W W...W",
  E = "WWWWW W.... W.... WWWW. W.... W.... WWWWW",
  A = ".WWW. W...W W...W WWWWW W...W W...W W...W",
  D = "WWWW. W...W W...W W...W W...W W...W WWWW.",
  O = ".WWW. W...W W...W W...W W...W W...W .WWW.",
  W = "W...W W...W W...W W.W.W W.W.W WW.WW W...W",
}
local small = {
  S = ".WWW W... .WW. ...W WWW.",
  U = "W..W W..W W..W W..W .WW.",
  R = "WWW. W..W WWW. W.W. W..W",
  V = "W..W W..W W..W .WW. .WW.",
  I = "WWWW ..W. ..W. ..W. WWWW",
  O = ".WW. W..W W..W W..W .WW.",
}
local function render_word(word, font, gw, gh, gap)
  local n = #word
  local W = n * gw + (n - 1) * gap
  local g = blank(W, gh)
  for i = 1, n do
    local ch = word:sub(i, i)
    local rows = {}
    for part in font[ch]:gmatch("%S+") do rows[#rows+1] = part end
    g = blit(g, table.concat(rows, "\n"), (i - 1) * (gw + gap), 0)
  end
  return g
end
-- two-tone fill: top rows light, bottom rows dark
local function two_tone(g, light, dark, split)
  return paint(g, function(x, y, ch) if ch == "W" then return (y < split) and light or dark end end)
end
local meadow = scale2(render_word("MEADOW", big, 5, 7, 1))          -- 70x14
meadow = two_tone(meadow, "G", "g", 8)
meadow = paint(meadow, function(x, y, ch) if ch == "G" and y <= 1 then return "Y" end end)
local survivors = scale2(render_word("SURVIVORS", small, 4, 5, 1))  -- 88x10
survivors = two_tone(survivors, "R", "r", 6)
survivors = paint(survivors, function(x, y, ch) if ch == "R" and y <= 1 then return "p" end end)

local logo = blank(96, 32)
logo = blit(logo, meadow, 13, 3)
logo = blit(logo, survivors, 4, 19)
logo = outline(logo)
-- 1px drop shadow down-right in k
local shadow = paint(shift(logo, 1, 1), function(x, y, ch) if ch ~= "." then return "k" end end)
logo = overlay(shadow, logo)

return {
  { name="ui_digits", kind="ui", w=4,  h=6,  anims=digit_anims },
  { name="ui_slot",   kind="ui", w=16, h=16, anims={
      { name="common", frames={slot_common} }, { name="rare", frames={slot_rare} },
      { name="epic", frames={slot_epic} }, { name="legendary", frames={slot_legendary} } } },
  { name="ui_logo",   kind="ui", w=96, h=32, anims={ { name="logo", frames={logo} } } },
}
