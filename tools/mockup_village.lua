-- mockup_village.lua: compose a village hub scene from the built .aseprite files. Params: out=, scale=
local ROOT = "C:/dev/pixel-art"
local SCALE = tonumber(app.params["scale"] or "4")
local W, H = 320, 192
local scene = Sprite(W, H, ColorMode.RGB)
local dst = scene.cels[1].image
local cache = {}
local function spr(name)
  if not cache[name] then cache[name] = Sprite{ fromFile = ROOT.."/aseprite/"..name..".aseprite" } end
  return cache[name]
end
local function frameOf(s, anim, i)
  for _, t in ipairs(s.tags) do if t.name == anim then return t.fromFrame.frameNumber + (i or 0) end end
  return 1
end
local function put(name, anim, x, y, i)
  local s = spr(name)
  local img = Image(s.spec); img:drawSprite(s, frameOf(s, anim, i), Point(0, 0))
  dst:drawImage(img, Point(x, y))
end
-- ground: grass with a cobbled square (cells 1..18 x 3..10)
for cy = 0, H/16 - 1 do for cx = 0, W/16 - 1 do
  local g = ((cx * 7 + cy * 3) % 5 == 0) and "grass2" or "grass1"
  if (cx * 11 + cy * 5) % 13 == 0 then g = "grass3" end
  put("tiles", g, cx*16, cy*16)
  local inx, iny = cx >= 1 and cx <= 18, cy >= 3 and cy <= 10
  if inx and iny then
    local n, s2, w, e = cy == 3, cy == 10, cx == 1, cx == 18
    local t = ((cx + cy) % 4 == 0) and "cobble2" or "cobble1"
    if (cx * 3 + cy) % 11 == 0 then t = "cobble3" end
    if n and w then t = "street_nw" elseif n and e then t = "street_ne"
    elseif s2 and w then t = "street_sw" elseif s2 and e then t = "street_se"
    elseif n then t = "street_n" elseif s2 then t = "street_s" elseif w then t = "street_w" elseif e then t = "street_e" end
    put("tiles_village", t, cx*16, cy*16)
  end
end end
-- plaza around the fountain
for cy = 6, 7 do for cx = 8, 11 do put("tiles_village", "plaza", cx*16, cy*16) end end
put("tiles_village", "flowerbed", 0, 176); put("tiles_village", "flowerbed", 304, 176)
put("tiles_village", "flowerbed", 0, 32); put("tiles_village", "flowerbed", 304, 32)
-- back row: buildings on the grass strip, doors opening onto the square
put("hero_hall", "idle", 8, 16); put("smithy", "idle", 56, 16); put("tavern", "idle", 104, 16)
put("apothecary", "idle", 152, 16); put("library", "idle", 200, 16); put("shrine", "idle", 248, 16)
put("windmill", "spin", 288, 0)
put("tree", "tree", 0, -8)
-- keepers in front of their doors
put("npc_greta", "idle", 20, 48); put("npc_brann", "idle", 62, 48); put("tiles_village", "anvil", 80, 48)
put("npc_marta", "idle", 112, 48); put("npc_morrel", "idle", 160, 48); put("npc_elwin", "idle", 212, 48)
put("npc_sera", "idle", 256, 48)
-- square furniture
put("tiles_village", "lamp_post", 40, 56); put("tiles_village", "lamp_post", 264, 56)
put("lamp_post", "glow", 40, 56); put("lamp_post", "glow", 264, 56)
put("tiles_village", "fountain", 152, 96)
put("tiles_village", "bench", 120, 112); put("tiles_village", "bench", 184, 112)
put("tiles_village", "notice_board", 96, 72); put("tiles_village", "barrel", 88, 60)
put("tiles_village", "crate", 232, 64); put("tiles_village", "sack", 244, 68)
put("tiles_village", "pot_plant", 144, 62); put("tiles_village", "pot_plant", 196, 62)
put("tiles_village", "banner_red", 48, 96); put("tiles_village", "banner_blue", 264, 96)
put("market_stall", "idle", 24, 96); put("npc_ollo", "idle", 60, 112); put("tiles_village", "crate_apples", 12, 122)
put("well", "idle", 216, 96)
put("portal", "idle", 272, 120)
put("cart", "idle", 200, 160); put("tiles_village", "hay_bale", 240, 164)
put("tiles_village", "dummy", 104, 136); put("tiles_village", "dummy", 120, 140)
-- villagers and critters
put("npc_bo", "idle", 232, 140); put("npc_tam", "walk", 88, 148); put("dog", "idle", 104, 152)
put("chicken", "idle", 36, 152); put("chicken", "walk", 52, 158)
put("hero", "idle", 160, 130)
put("ui_bubble", "dots", 168, 34)
put("ui_bubble", "alert", 100, 56)
-- hedge and low wall along the bottom edge
for cx = 5, 9 do put("tiles_village", "hedge", cx*16, 176) end
for cx = 10, 12 do put("tiles_village", "stone_wall", cx*16, 176) end
put("tiles_village", "stone_wall_end", 13*16, 176)
scene:resize(W*SCALE, H*SCALE)
scene:saveAs(app.params["out"] or (ROOT.."/scratch/village_mockup.png"))
for _, s in pairs(cache) do s:close() end
print("mockup written")
