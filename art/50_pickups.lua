-- Pickups: gems (XP), heart, coin, chest, magnet, potion

local gem1 = [[
...KK...
..KcBK..
.KccBBK.
KcWcBBbK
KccBBbbK
.KcBBbK.
..KBbK..
...KK...
]]
local gem2 = [[
...KK...
..KcBK..
.KccBBK.
KccBBBbK
KcBBBWbK
.KcBBbK.
..KBbK..
...KK...
]]
local function gemset(map) return { recolor(gem1, map), recolor(gem2, map) } end
local blue  = gemset({})
local green = gemset({c="G", B="g", b="h"})
local red   = gemset({c="p", B="R", b="r"})

local heart1 = [[
........
.KK..KK.
KRRKKRRK
KRWRRRRK
KRRRRRRK
.KRRRRK.
..KRRK..
...KK...
]]
local heart2 = [[
.KK..KK.
KRRKKRRK
KRWRRRRK
KRRRRRRK
KRRRRRRK
.KRRRRK.
..KRRK..
...KK...
]]

local coin1 = [[
..KKKK..
.KYYYYK.
KYWYYYoK
KYYYYYoK
KYYYYYoK
KYYYYooK
.KYoooK.
..KKKK..
]]
local coin2 = [[
...KK...
..KYYK..
.KYWYoK.
.KYYYoK.
.KYYYoK.
.KYYooK.
..KYoK..
...KK...
]]
local coin3 = [[
...KK...
...KYK..
...KYK..
...KYK..
...KYK..
...KYK..
...KYK..
...KK...
]]
local coin4 = flipx(coin2)

local chest_closed = [[
................
................
...KKKKKKKKKK...
..KNNNNNNNNNNK..
.KNNNNNNNNNNNNK.
.KNNooNNNNooNNK.
.KKKKKKKKKKKKKK.
.KnNNNNNoNNNNnK.
.KnNNNNKoKNNNnK.
.KnNNNNKKKNNNnK.
.KnNNNNNNNNNNnK.
.KnnnnnnnnnnnnK.
.KKKKKKKKKKKKKK.
................
................
................
]]
local chest_open = [[
...KKKKKKKKKK...
..KNNNNNNNNNNK..
.KNNooNNNNooNNK.
.KNNNNNNNNNNNNK.
.KKKKKKKKKKKKKK.
.KYYYYWYYYYYYYK.
.KoooYYYYYooooK.
.KKKKKKKKKKKKKK.
.KnNNNNKoKNNNnK.
.KnNNNNKKKNNNnK.
.KnNNNNNNNNNNnK.
.KnnnnnnnnnnnnK.
.KKKKKKKKKKKKKK.
................
................
................
]]

local magnet = [[
................
..KKKKK..KKKKK..
..KLLLK..KLLLK..
..KwwwK..KwwwK..
..KRRRK..KRRRK..
..KRRRK..KRRRK..
..KRRRK..KRRRK..
..KRRRKKKKRRRK..
..KRRRRRRRRRRK..
..KrRRRRRRRRrK..
...KrrRRRRrrK...
....KKrrrrKK....
......KKKK......
................
................
................
]]

local potion = [[
......KKKK......
......KttK......
......KttK......
.....KKKKKK.....
....KwwRRRRK....
...KwRRRRRRRK...
..KwRRRRRRRRRK..
..KRRRRRRRRRRK..
..KRRRRRRRRrrK..
..KrRRRRRRrrrK..
...KrrrrrrrrK...
....KKKKKKKK....
................
................
................
................
]]

return {
  { name="gem_blue",  kind="pickup", w=8, h=8, anims={ { name="idle", frames=blue,  durs={0.6,0.15} } } },
  { name="gem_green", kind="pickup", w=8, h=8, anims={ { name="idle", frames=green, durs={0.6,0.15} } } },
  { name="gem_red",   kind="pickup", w=8, h=8, anims={ { name="idle", frames=red,   durs={0.6,0.15} } } },
  { name="heart",     kind="pickup", w=8, h=8, anims={ { name="idle", frames={heart1, heart2}, durs={0.5,0.2} } } },
  { name="coin",      kind="pickup", w=8, h=8, anims={ { name="spin", frames={coin1, coin2, coin3, coin4}, dur=0.1 } } },
  { name="chest",     kind="pickup", w=16, h=16, anims={ { name="closed", frames={chest_closed}, dur=0.5 }, { name="open", frames={chest_open}, dur=0.5 } } },
  { name="magnet",    kind="pickup", w=16, h=16, anims={ { name="idle", frames={magnet, shift(magnet,0,-1)}, dur=0.4 } } },
  { name="potion",    kind="pickup", w=16, h=16, anims={ { name="idle", frames={potion, shift(potion,0,-1)}, dur=0.4 } } },
}
