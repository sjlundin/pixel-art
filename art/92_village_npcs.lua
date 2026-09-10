-- Village hub, part 3: NPCs (16x16) and hero portraits for the character select.
-- Every NPC: chibi like the hero, 3/4 view facing right, feet on row 15, `idle` (pose + blink,
-- 900/150 ms) and `talk` (mouth open / closed, 120 ms) for dialogue boxes. One-word personality
-- each, drawn into the face. Original designs.

-- ---- Brann, blacksmith (gruff). Bald, red headband, heavy beard, slate apron. ----
local brann = [[
.....KKKKKK.....
...KKSSSSSSKK...
..KRRRRRRRRRRK..
..KSSKKSSKKSSK..
..KSSKWSSKWSSK..
..KSSKKSSKKSSK..
..KSnnnSSnnnSK..
..KnnnnnnnnnnK..
.KKKLLLLLLLLKKK.
KSSKLLLLLLLLKSSK
KSSKLLLLLLLEKSSK
KKKKLLLLLLLEKKKK
...KLLLLLLLEK...
...KkkkkkkkkK...
...KnnK..KnnK...
...KKKK..KKKK...
]]
local brann_blink = replace_rows(brann, 5, [[
..KSSSSSSSSSSK..
..KSSKKSSKKSSK..
]])
local brann_talk = replace_rows(brann, 8, [[
..KnnnnKKnnnnK..
]])

-- ---- Morrel, alchemist (giddy). Wild white hair, goggles, green robe, pink flask. ----
local morrel = [[
..KK.KKKKKK.KK..
.KWWKWWWWWWKWWK.
.KWWWWWWWWWWWWK.
..KKKKKKSSKKKKK.
..KKcWKKSSKKcWK.
..KKKKKKSSKKKKK.
..KSSSSSSSSSSSK.
..KSSKKKKKKKSSK.
...KSSSSSSSSSK..
..KKGGGGGGGGGKK.
.KSKGGGGGGGGGKSK
.KSKGoooooooGKSK
..KKGGGGGGGGGKK.
...KGGGGGGGGgK..
...KnnK...KnnK..
...KKKK...KKKK..
]]
local flask = [[
.KK.
KpWK
KppK
KppK
.KK.
]]
local function blit(base, top, ox, oy)
  local rt = {}
  for line in (top.."\n"):gmatch("([^\n]*)\n") do
    line = line:gsub("^%s+",""):gsub("%s+$",""); if #line > 0 then rt[#rt+1] = line end
  end
  return paint(base, function(x, y)
    local ty, tx = y - oy + 1, x - ox + 1
    if rt[ty] and tx >= 1 and tx <= #rt[ty] then
      local c = rt[ty]:sub(tx, tx); if c ~= "." then return c end
    end
  end)
end
morrel = blit(morrel, flask, 12, 9)
local morrel_blink = replace_rows(morrel, 5, [[
..KKKcKKSSKKKcK.
]])
local morrel_talk = replace_rows(morrel, 8, [[
..KSSSKKKKKSSSK.
...KSSKKKKKSSK..
]])
-- second idle frame for the alchemist: a bubble pops out of the flask
local morrel_bubble = paint(morrel_blink, function(x, y, ch)
  if y == 8 and x == 13 then return "p" end
end)

-- ---- Ollo, merchant (jolly). Gold turban with a ruby, curly moustache, magenta vest, purse. ----
local ollo = [[
.....KKKKKK.....
...KKooooooKK...
..KoooooRooooK..
..KooooooooooK..
..KSSKWSSKWSSK..
..KSSKKSSKKSSK..
..KSnSSSSSSnSK..
..KSnnnKKnnnSK..
...KSSSSSSSSK...
.KKKPPPPPPPPKKK.
KSSKPPttttPPKSSK
KSSKPPttttPPKSSK
KKKKPPttttPPKKKK
...KPPPPPPPPK...
...KnnK..KnnK...
...KKKK..KKKK...
]]
local purse = [[
.KK.
KooK
KooK
.KK.
]]
ollo = blit(ollo, purse, 12, 11)
local ollo_blink = replace_rows(ollo, 5, [[
..KSSSSSSSSSSK..
]])
local ollo_talk = replace_rows(ollo, 8, [[
..KSnnKKKKnnSK..
...KSSKKKKSSK...
]])

-- ---- Marta, innkeeper (warm). Orange bun, blue dress, white apron, a mug of something. ----
local marta = [[
......KKKK......
....KKOOOOKK....
...KOOOOOOOOK...
..KOOOOOOOOOOK..
..KOSSSSSSSSOK..
..KSSKWSSKWSSK..
..KpSKKSSKKSpK..
..KSSSSSKKSSSK..
...KSSSSSSSSK...
..KKBBBBBBBBKK..
.KSKBBWWWWBBKSK.
.KSKBBWWWWBBKSK.
.KKKBBWWWWBBKKK.
..KBBBWWWWBBBK..
..KBBBBBBBBBbK..
..KKKKKKKKKKKK..
]]
local mug = [[
KKKK.
KWWWK
KYYYK
KKKKK
]]
marta = blit(marta, mug, 11, 9)
local marta_blink = replace_rows(marta, 6, [[
..KSSSSSSSSSSK..
]])
local marta_talk = replace_rows(marta, 8, [[
..KSSSKKKKSSSK..
...KSSSKKSSSK...
]])

-- ---- Elwin, sage (sleepy). Grey hair, beard to the belt, starry blue robe, orb staff. ----
local elwin = [[
......KKKK......
....KKwwwwKK....
...KwwwwwwwwK...
..KwwwwwwwwwwK..
..KwwSSSSSSwwK..
..KwSSKKSSKKSK..
..KwSSSSSSSSSK..
..KwWWWWWWWWWK..
...KWWWWWWWWK...
..KKWWWWWWWWKK..
.KSKBWWWWWWBKSK.
.KSKBBWWWWBBKSK.
.KKKBBBWWBBBKKK.
..KBBBYBBBBBBK..
..KBBBBBBBYBbK..
..KKKKKKKKKKKK..
]]
elwin = paint(elwin, function(x, y, ch)
  if x == 14 and y >= 4 and y <= 14 and ch == "." then return "n" end   -- staff
  if x == 14 and y == 2 then return "c" end
  if (x == 13 or x == 15) and y == 2 then return "K" end
  if x == 14 and (y == 1 or y == 3) then return "K" end
end)
local elwin_wake = replace_rows(elwin, 6, [[
..KwSSKWSSKWSK..
..KwSSKKSSKKSK..
]])
local elwin_talk = replace_rows(elwin, 8, [[
..KwWWWKKWWWWK..
]])

-- ---- Greta, captain (stern). Plumed helm, slate armour, star shield. Runs the hero hall. ----
local greta = [[
........KRR.....
.....KKKKRRRK...
....KLLLLKRRK...
...KLLLLLLLKK...
..KLLwLLLLLLLK..
..KLLLLLLLLLLK..
..KKKKKKKKKKKK..
..KSSKWSSKWSSK..
..KSSKKSSKKSSK..
...KSSSSSSSSK...
.KKKLLLLLLLLKKK.
KLLKLLLLLLLLKLLK
KEEKLLLLLLLEKEEK
KKKKEEEEEEEEKKKK
...KnnK..KnnK...
...KKKK..KKKK...
]]
local shield = [[
KKKKK
KBBBK
KBYBK
KBBBK
KbbbK
.KKK.
]]
greta = blit(greta, shield, 0, 9)
local greta_blink = replace_rows(greta, 8, [[
..KSSSSSSSSSSK..
]])
local greta_talk = replace_rows(greta, 10, [[
...KSSSKKSSSK...
]])

-- ---- Sera, priestess (serene). Lilac hair, white robe, gold circlet, eyes closed. ----
local sera = [[
.....KKKKKK.....
...KKuuuuuuKK...
..KuuuuuuuuuuK..
..KuuoooooouuK..
..KuuSSSSSSuuK..
..KuSKKSSKKSuK..
..KuSSSSSSSSuK..
..KuSSSSKKSSuK..
..KuuSSSSSSuuK..
..KKWWWWWWWWKK..
.KSKWWWWWWWWKSK.
.KSKWWWSSWWWKSK.
.KKKWWWWWWWWKKK.
..KWWWooooWWWK..
..KWWWWWWWWWwK..
..KKKKKKKKKKKK..
]]
local sera_open = replace_rows(sera, 6, [[
..KuSKWSSKWSuK..
]])
local sera_talk = replace_rows(sera, 8, [[
..KuSSSKKSSSuK..
..KuuSSKKSSuuK..
]])

-- ---- Bo, farmer (cheerful). Straw hat, freckle cheeks, blue overalls over a tan shirt. ----
local bo = [[
.....KKKKKK.....
....KYYYYYYK....
....KYYYYYoK....
.KKKKYYYYYoKKKK.
KYYYYYYYYYYYoooK
.KKKSSSSSSSSKKK.
...KSSKWSKWSSK..
...KSSKKSKKSSK..
...KpSSSKKSSpK..
...KKBBBBBBKK...
.KSKtBBBBBBtKSK.
.KSKBBBoBBBBKSK.
.KKKBBBBBBBBKKK.
...KBBBBBBbbK...
...KnnK..KnnK...
...KKKK..KKKK...
]]
local bo_blink = replace_rows(bo, 7, [[
...KSSSSSSSSSK..
]])
local bo_talk = replace_rows(bo, 9, [[
...KpSSKKKSSpK..
]])

-- ---- Tam, village kid (curious). Messy brown hair, yellow shirt, blue shorts. Runs around. ----
local tam = [[
................
................
.....KKKKKK.....
...KKnnnnnnKK...
..KnnnnnnnnnnK..
..KnnSSSSSSnnK..
..KSSKWSSKWSSK..
..KSSKKSSKKSSK..
..KpSSSSSSSSpK..
...KSSSKKSSSK...
...KKYYYYYYKK...
..KSKYYYYYYKSK..
..KKKYYYYYYKKK..
...KBBBBBBBBK...
...KnnK..KnnK...
...KKKK..KKKK...
]]
local tam_blink = replace_rows(tam, 7, [[
..KSSSSSSSSSSK..
]])
local tam_walk2 = replace_rows(shift(tam, 0, -1), 14, [[
..KnnK....KnnK..
..KKKK....KKKK..
]])

-- ---- Dog (happy). Brown mutt, sitting, tongue out, tail wags. ----
local dog1 = [[
................
................
................
.....KK...KK....
....KnnK.KnnK...
....KNNNKNNNK...
...KNNNNNNNNNK..
...KNKWNNNKWNK..
...KNKKNNNKKNK..
...KtttNNNNKKK..
.KK.KttNNNNpNK..
KnnKKKttNNNKK...
KnnnNNNNNNNK....
.KKKNNNNNNNK....
...KNNKKKNNK....
...KKKK.KKKK....
]]
local dog2 = [[
................
................
................
.....KK...KK....
....KnnK.KnnK...
....KNNNKNNNK...
...KNNNNNNNNNK..
...KNKWNNNKWNK..
...KNKKNNNKKNK..
...KtttNNNNKKK..
....KttNNNNpNK..
....KKttNNNKK...
KKKKNNNNNNNK....
KnnnNNNNNNNK....
.KKKNNKKKNNK....
...KKKK.KKKK....
]]
-- walk: trot, legs swapped, body bob
local dog_walk1 = [[
................
................
................
................
.....KK...KK....
....KnnK.KnnK...
....KNNNKNNNK...
...KNNNNNNNNNK..
...KNKWNNNKWNK..
.KKKNKKNNNKKNK..
KnnKtttNNNNKKK..
KnnNNttNNNNpNK..
.KKNNNNNNNNKK...
..KNNNNNNNNK....
..KNNK..KNNK....
..KKKK..KKKK....
]]
local dog_walk2 = replace_rows(shift(dog_walk1, 0, -1), 14, [[
...KNNK.KNNK....
...KKKK.KKKK....
]])

-- ---- Chicken. White hen, red comb, pecks. ----
local hen1 = [[
................
................
................
................
................
................
........KRK.....
.......KWWWK....
.......KWKWWKoK.
....KKKWWWWKKK..
...KWWWWWWWWK...
..KWWWWWWWWWK...
..KwWWWWWWwwK...
..KwwWWWWwwwK...
...KKKoKKoKK....
......KoK.KoK...
]]
local hen2 = [[
................
................
................
................
................
................
................
................
................
....KKKK........
...KWWWWKK..K...
..KWWWWWWWKKR...
..KwWWWWWWKWWK..
..KwwWWWWKWKWKoK
...KKKoKKoKKKKKK
......KoK.KoK...
]]
local hen_walk1 = hen1
local hen_walk2 = replace_rows(shift(hen1, 0, -1), 14, [[
...KKKoKKoKK....
.....KoK...KoK..
]])

-- ---- Portraits 16x16: head-and-shoulders busts for the character select ----
local pip = [[
....KKKKKKKK....
...KBBBBBBBBK...
..KBBBBBYBBBBK..
.KBBBBBYWYBBBBK.
.KBBBBBBYBBBBBKK
.KbbbbbbbbbbbbbK
.KOOSSSSSSSSSKK.
.KSSKWSSSKWSSSK.
.KpSKKSSSKKSSpK.
.KSSSSSSKKSSSSK.
..KSSSSSSSSSSK..
...KKSSSSSSKK...
.KKKKRRRRRRKKKK.
KRRRRRRRRRRRRRRK
KRRRRRRRRRRRRRRK
KKKKKKKKKKKKKKKK
]]
local fern = recolor(pip, { B = "G", b = "g", R = "N", r = "n", O = "Y" })
local violet = recolor(pip, { R = "v", r = "D", O = "u" })
violet = replace_rows(violet, 1, [[
........KK......
.......KPPK.....
......KPPPPK....
....KKPPPPPPK...
..KKKPoYoPPKKK..
.KvvvvvvvvvvvvvK
]])
local locked = paint(pip, function(x, y, ch) if ch ~= "." and ch ~= "K" then return "k" end end)
locked = paint(locked, function(x, y, ch)
  -- faint eye slits so the silhouette still reads as a person
  if y == 7 and (x == 5 or x == 10) then return "E" end
end)

local function npc(name, idle1, idle2, talk_open)
  return { name = name, kind = "npc", w = 16, h = 16, anims = {
    { name = "idle", frames = { idle1, idle2 }, durs = { 0.9, 0.15 } },
    { name = "talk", frames = { talk_open, idle1 }, dur = 0.12 },
  } }
end
return {
  npc("npc_brann", brann, brann_blink, brann_talk),
  { name = "npc_morrel", kind = "npc", w = 16, h = 16, anims = {
      { name = "idle", frames = { morrel, morrel_bubble }, durs = { 0.9, 0.15 } },
      { name = "talk", frames = { morrel_talk, morrel }, dur = 0.12 } } },
  npc("npc_ollo", ollo, ollo_blink, ollo_talk),
  npc("npc_marta", marta, marta_blink, marta_talk),
  { name = "npc_elwin", kind = "npc", w = 16, h = 16, anims = {
      { name = "idle", frames = { elwin, elwin_wake }, durs = { 1.4, 0.2 } },
      { name = "talk", frames = { elwin_talk, elwin }, dur = 0.12 } } },
  npc("npc_greta", greta, greta_blink, greta_talk),
  { name = "npc_sera", kind = "npc", w = 16, h = 16, anims = {
      { name = "idle", frames = { sera, sera_open }, durs = { 1.6, 0.15 } },
      { name = "talk", frames = { sera_talk, sera }, dur = 0.12 } } },
  npc("npc_bo", bo, bo_blink, bo_talk),
  { name = "npc_tam", kind = "npc", w = 16, h = 16, anims = {
      { name = "idle", frames = { tam, tam_blink }, durs = { 0.9, 0.15 } },
      { name = "walk", frames = { tam, tam_walk2 }, dur = 0.12 } } },
  { name = "dog", kind = "npc", w = 16, h = 16, anims = {
      { name = "idle", frames = { dog1, dog2 }, dur = 0.25 },
      { name = "walk", frames = { dog_walk1, dog_walk2 }, dur = 0.12 } } },
  { name = "chicken", kind = "npc", w = 16, h = 16, anims = {
      { name = "idle", frames = { hen1, hen2 }, durs = { 0.7, 0.25 } },
      { name = "walk", frames = { hen_walk1, hen_walk2 }, dur = 0.15 } } },
  { name = "portrait", kind = "ui", w = 16, h = 16, anims = {
      { name = "pip", frames = { pip } }, { name = "fern", frames = { fern } },
      { name = "violet", frames = { violet } }, { name = "locked", frames = { locked } } } },
}
