-- Realm props (2.0): gates that wall the regions of the realm off from each other, the vault's rune gate,
-- beacons that open the vaults, and two 8x8 shrine icons (reroll, arsenal).
-- `gate`: 16x16 thorn bramble with a golden lock (`closed`, solid) and drawn back to the sides (`open`).
local gate_closed = [[
..KK..KKKK..KK..
.KhhKKhgghKKhhK.
KhghhhgghhghhghK
KhhhhKKKKKKhhhhK
KhnhKoKKKKoKhnhK
KhhhKoKhhKoKhhhK
KhghKooooooKhghK
KhhhKoYooooKhhhK
KhnhKooKKooKhnhK
KhhhKoooKoooKhhK
KhghKooooooKhghK
KhhhhKKKKKKhhhhK
KhnhhhghhhghhnhK
KhhghhhhgghhhhhK
.KhhKhhKKhhKhhK.
..KK.KK..KK.KK..
]]
local gate_open = [[
.KK..........KK.
KhhK........KhhK
KghhK......KhhgK
KhhhK......KhhhK
KhnhK......KhnhK
KhhhK......KhhhK
KghhK......KhhgK
KhhhK......KhhhK
KhhhK......KhhhK
KhnhK......KhnhK
KhhhK......KhhhK
KghhK......KhhgK
KhhhK......KhhhK
KhnhK......KhnhK
KhhK........KhhK
.KK..........KK.
]]
-- rune gate: the same shape in stone with cyan runes (seals a region's treasure vault)
local rune_closed = recolor(gate_closed, { h = "E", g = "L", n = "k", o = "c", Y = "W" })
local rune_open = recolor(gate_open, { h = "E", g = "L", n = "k" })

-- beacon: stone brazier. `unlit` = cold coals, `lit` = 2-frame flame.
local brazier = [[
................
................
................
................
....KKKKKKKK....
...KLwwwwwwLK...
...KLkkkkkkLK...
....KLkkkkLK....
.....KLLLLK.....
......KEEK......
......KEEK......
......KEEK......
.....KLEELK.....
....KLLEELLK....
...KEEEEEEEEK...
....KKKKKKKK....
]]
local flame1 = replace_rows(brazier, 1, [[
.......K........
......KOK.......
.....KOoOK......
....KOoYoOK.....
....KOoYYoK.....
...KOoYYYYoOK...
...KLooYYooLK...
....KLooooLK....
]])
local flame2 = replace_rows(brazier, 1, [[
................
.......K........
......KOK.......
.....KoYoK......
....KOoYYOK.....
...KOooYYoOK....
...KLoooooOLK...
....KLooooLK....
]])

-- 8x8 shrine icons for the two new blessings
local reroll = [[
..KKKK..
.KccccK.
KcK..KcK
KcK..KKK
KKK..KcK
KcK..KcK
.KccccK.
..KKKK..
]]
local arsenal = [[
..KKKK..
.KnKKnK.
KNNNNNNK
KNoooNNK
KNNNNNNK
KNNoNNNK
KNNNNNNK
.KKKKKK.
]]

return {
  { name = "gate", kind = "prop", w = 16, h = 16,
    anims = { { name = "closed", frames = { gate_closed }, dur = 1 }, { name = "open", frames = { gate_open }, dur = 1 } } },
  { name = "rune_gate", kind = "prop", w = 16, h = 16,
    anims = { { name = "closed", frames = { rune_closed }, dur = 1 }, { name = "open", frames = { rune_open }, dur = 1 } } },
  { name = "beacon", kind = "prop", w = 16, h = 16,
    anims = { { name = "unlit", frames = { brazier }, dur = 1 }, { name = "lit", frames = { flame1, flame2 }, dur = 0.16 } } },
  { name = "ui_stat2", kind = "ui", w = 8, h = 8,
    anims = { { name = "reroll", frames = { reroll }, dur = 1 }, { name = "arsenal", frames = { arsenal }, dur = 1 } } },
}
