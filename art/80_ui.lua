-- UI bits: hearts, panel frame, xp bar pieces, icons, cursor

local heart_full = [[
........
.KK..KK.
KRRKKRRK
KRWRRRRK
KRRRRRRK
.KRRRRK.
..KRRK..
...KK...
]]
local heart_half = [[
........
.KK..KK.
KRRKKkkK
KRWRKkkK
KRRRKkkK
.KRRKkK.
..KRKK..
...KK...
]]
local heart_empty = recolor(heart_full, {R="k", W="E"})

-- 24x24 panel (9-slice friendly, 3px border)
local function panel(w, h)
  local rows = {}
  rows[1] = ".." .. string.rep("K", w-4) .. ".."
  rows[2] = ".K" .. string.rep("W", w-4) .. "K."
  rows[3] = "KWW" .. string.rep("k", w-6) .. "WWK"
  for y = 4, h-3 do rows[y] = "KWk" .. string.rep("b", w-6) .. "kWK" end
  rows[h-2] = "KWW" .. string.rep("k", w-6) .. "WWK"
  rows[h-1] = ".K" .. string.rep("W", w-4) .. "K."
  rows[h]   = ".." .. string.rep("K", w-4) .. ".."
  return table.concat(rows, "\n")
end
local panel24 = panel(24, 24)
local panel24_sel = recolor(panel24, {W="Y", b="B"})

local bar_left = [[
........
.KKKKKKK
KKkkkkkk
KKkkkkkk
KKkkkkkk
KKkkkkkk
.KKKKKKK
........
]]
local bar_mid = [[
........
KKKKKKKK
kkkkkkkk
kkkkkkkk
kkkkkkkk
kkkkkkkk
KKKKKKKK
........
]]
local bar_right = flipx(bar_left)
local bar_fill = [[
........
KKKKKKKK
cccccccc
BBBBBBBB
BBBBBBBB
bbbbbbbb
KKKKKKKK
........
]]

local skull = [[
..KKKK..
.KWWWWK.
KWKWWKWK
KWWWWWWK
.KKWKWK.
..KKKK..
........
........
]]
local clock = [[
..KKKK..
.KWWWWK.
KWWKWWWK
KWWKWWWK
KWWKKKWK
KWWWWWWK
.KWWWWK.
..KKKK..
]]
local cursor1 = [[
.K......
.KK.....
.KYK....
.KYYK...
.KYYYK..
.KYYK...
.KYK....
.KK.....
]]
local cursor2 = shift(cursor1, 1, 0)

return {
  { name="ui_heart",  kind="ui", w=8,  h=8,  anims={ { name="full", frames={heart_full} }, { name="half", frames={heart_half} }, { name="empty", frames={heart_empty} } } },
  { name="ui_panel",  kind="ui", w=24, h=24, anims={ { name="normal", frames={panel24} }, { name="selected", frames={panel24_sel} } } },
  { name="ui_bar",    kind="ui", w=8,  h=8,  anims={ { name="left", frames={bar_left} }, { name="mid", frames={bar_mid} }, { name="right", frames={bar_right} }, { name="fill", frames={bar_fill} } } },
  { name="ui_icons",  kind="ui", w=8,  h=8,  anims={ { name="skull", frames={skull} }, { name="clock", frames={clock} } } },
  { name="ui_cursor", kind="ui", w=8,  h=8,  anims={ { name="bounce", frames={cursor1, cursor2}, dur=0.25 } } },
}
