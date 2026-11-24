-- THE DROWNED VAULTS, dressed. Art batch 3 for the crypt's lower floor (docs/features/CRYPT_DEPTHS.md).
-- What makes B2 its own place: cold cyan lamps instead of warm torches, hanging moss on the wall faces, fallen
-- masonry, the Forgotten Spring's pool and its crystals, and the Gravekeeper who digs in the pit.
-- Fixed palette, light from the top-left, a 1px K outline on props and the Gravekeeper, none on floor litter.

-- cv(w, h): a tiny canvas, last write wins; row() stamps a string, grid() turns it into a sprite grid
local function cv(w, h)
  local px, c = {}, {}
  function c.set(x, y, ch) if x >= 0 and x < w and y >= 0 and y < h and ch ~= "." then px[y * w + x] = ch end end
  function c.get(x, y) return px[y * w + x] end
  function c.rect(x0, y0, x1, y1, ch) for y = y0, y1 do for x = x0, x1 do c.set(x, y, ch) end end end
  function c.pts(ch, list) for _, p in ipairs(list) do c.set(p[1], p[2], ch) end end
  function c.row(x, y, s) for i = 1, #s do c.set(x + i - 1, y, s:sub(i, i)) end end
  function c.rows(x, y, list) for i, s in ipairs(list) do c.row(x, y + i - 1, s) end end
  function c.grid() return paint(blank(w, h), function(x, y) return px[y * w + x] end) end
  return c
end

-- ---------------------------------------------------------------- crypt_lamp (16x16, wall)
-- A drowned lamp: an iron cage on a hook, a cold flame behind dark glass. It never flickers warm; the vaults' light
-- is the colour of their water.
local function lamp(flame)
  local c = cv(16, 16)
  c.row(7, 1, "EE"); c.row(6, 2, "LEEk"); c.row(5, 3, "LEEEEk")
  c.rect(5, 4, 10, 10, "b")
  c.rows(5, 4, flame)
  c.rect(4, 4, 4, 10, "E"); c.rect(11, 4, 11, 10, "k"); c.pts("L", { { 4, 4 }, { 4, 5 } })
  c.row(4, 11, "EEEEEEkk"); c.row(5, 12, "EkkkkK"); c.row(7, 13, "kk")
  return outline(c.grid(), "K")
end
local lamp1 = lamp({ "...c..", "..cc..", ".BcWc.", ".BcWcB", "BcWWcB", "BcWWcB", ".BccB." })
local lamp2 = lamp({ "..c...", "..cc..", ".BcWc.", "BcWWc.", "BcWWcB", "BcWWcB", ".BccB." })
local lamp3 = lamp({ "....c.", "...cc.", "..cWcB", ".BcWcB", "BcWWcB", "BcWWcB", ".BccB." })

-- ---------------------------------------------------------------- crypt_vine (16x16, drawn over a wall face)
-- Hanging moss and roots: a mat along the lip and strands of uneven length, a pale tip on the longest.
local function vine(strands, mat)
  local c = cv(16, 16)
  for _, m in ipairs(mat) do c.rect(m[1], 0, m[2], 0, "h"); c.rect(m[1] + 1, 1, m[2] - 1, 1, "h"); c.set(m[1] + 1, 0, "g") end
  for _, s in ipairs(strands) do
    local x, len = s[1], s[2]
    for y = 0, len do c.set(x + ((s[3] and y > len / 2) and s[3] or 0), y, (y % 3 == 1) and "g" or "h") end
    c.set(x + (s[3] or 0), len + 1, "g")
    if len > 9 then c.set(x + (s[3] or 0), len + 2, "G") end
  end
  return c.grid()
end
local vine_a = vine({ { 2, 8 }, { 3, 4 }, { 7, 11, 1 }, { 9, 6 }, { 12, 9, -1 }, { 13, 3 } }, { { 1, 4 }, { 6, 10 }, { 11, 14 } })
local vine_b = vine({ { 1, 5 }, { 5, 12 }, { 6, 7, 1 }, { 10, 4 }, { 14, 8 } }, { { 0, 2 }, { 4, 7 }, { 9, 11 }, { 13, 15 } })
local vine_c = vine({ { 4, 6, -1 }, { 8, 9 }, { 9, 3 }, { 11, 5, 1 } }, { { 3, 5 }, { 7, 12 } })

-- ---------------------------------------------------------------- crypt_rubble (16x16, floor litter, no outline)
-- Fallen masonry: dressed blocks lying where they dropped, chips around them, a soft shadow to the south-east.
local function rubble(blocks, chips, moss)
  local c = cv(16, 16)
  for _, b in ipairs(blocks) do c.rect(b[1] + 1, b[2] + 1, b[1] + b[3], b[2] + b[4], "a") end
  for _, b in ipairs(blocks) do
    local x, y, w, h = b[1], b[2], b[3], b[4]
    c.rect(x, y, x + w - 1, y + h - 1, "k"); c.rect(x, y, x + w - 1, y, "L"); c.rect(x, y + 1, x, y + h - 1, "E")
    c.rect(x + 1, y + 1, x + w - 2, y + 1, "E"); c.rect(x, y + h - 1, x + w - 1, y + h - 1, "K"); c.set(x, y, "w")
  end
  for _, p in ipairs(chips) do c.set(p[1], p[2], "E"); c.set(p[1], p[2] + 1, "K") end
  for _, p in ipairs(moss) do c.set(p[1], p[2], "h"); c.set(p[1] + 1, p[2], "g") end
  return c.grid()
end
local rubble_a = rubble({ { 2, 5, 6, 5 }, { 9, 8, 5, 4 } }, { { 10, 4 }, { 13, 6 }, { 4, 12 }, { 7, 13 } }, { { 3, 9 }, { 11, 11 } })
local rubble_b = rubble({ { 5, 3, 5, 4 }, { 3, 9, 4, 4 }, { 9, 9, 5, 5 } }, { { 12, 5 }, { 2, 6 }, { 8, 8 } }, { { 10, 13 } })
local rubble_c = rubble({ { 6, 7, 5, 4 } }, { { 3, 5 }, { 12, 6 }, { 4, 11 }, { 13, 11 }, { 9, 13 }, { 2, 8 } }, { { 7, 10 } })

-- ---------------------------------------------------------------- crypt_crystal (16x16)
-- Spring crystals: three shards growing out of a knuckle of rock. Cyan is the magic colour, so they only grow
-- where the Forgotten Spring feeds them. The glint walks up the tall shard.
local function crystal(glint, small)
  local c = cv(16, 16)
  local function shard(x, top, bot, w)   -- a pointed column, lit on the left
    for y = top, bot do
      local inset = (y - top < 2) and (2 - (y - top)) or 0
      for i = inset, w - 1 - math.floor(inset / 2) do
        local u = i / (w - 1)
        c.set(x + i, y, u < 0.3 and "W" or u < 0.6 and "c" or u < 0.85 and "B" or "b")
      end
    end
    c.set(x + 1, top, "c")
  end
  if not small then shard(6, 2, 12, 4) end
  shard(10, small and 6 or 7, 12, 3); shard(3, small and 8 or 9, 12, 3)
  if small then shard(6, 5, 12, 3) end
  c.row(2, 13, "EkkkkkkkkkkK"); c.row(3, 14, "kKkkKkkkKK"); c.pts("L", { { 2, 13 }, { 3, 13 } }); c.pts("h", { { 6, 14 }, { 11, 13 } })
  if glint then c.set(glint[1], glint[2], "W"); c.set(glint[1], glint[2] - 1, "W") end
  return outline(c.grid(), "K")
end
local crystal1, crystal2, crystal3 = crystal(nil), crystal({ 8, 10 }), crystal({ 8, 6 })
local crystal_b = crystal(nil, true)

-- ---------------------------------------------------------------- crypt_spring (32x32, lies on the floor)
-- The Forgotten Spring: a round stone kerb, mossed on its shaded side, round a pool that glows from below. `glow`
-- is the living water (a ring of light rising and widening); `still` is the pool after it has given its blessing.
local function spring(phase)
  local cx, cy = 15.5, 15.5
  local g = paint(blank(32, 32), function(x, y)
    local dx, dy = x - cx, (y - cy) * 1.12
    local d = math.sqrt(dx * dx + dy * dy)
    if d > 14.6 then return nil end
    if d > 11.4 then   -- the kerb: eight dressed stones, lit from the top-left
      local a = math.atan(dy, dx)
      local seg = (a / math.pi * 4 + 8.5) % 1
      if seg < 0.09 then return "K" end
      local lit = (-dx - dy) / (d * 1.414)
      if d > 13.7 then return lit > 0.2 and "E" or "k" end
      if lit > 0.55 then return "w" elseif lit > 0.1 then return "L" elseif lit > -0.45 then return "E" else return "k" end
    end
    if d > 10.6 then return ((-dx - dy) > 0) and "K" or "b" end   -- the kerb's shadow on the water
    if phase == nil then   -- still water
      if (y % 5 == 2 and (x + y) % 9 < 3) then return "B" end
      return "b"
    end
    local ringR = 2.5 + phase * 3
    if math.abs(d - ringR) < 0.75 then return "W" end
    if d < 3.2 then return "W" end
    if d < 6.2 then return "c" end
    if d < 8.6 then return ((x + y) % 2 == 0 or d < 7.4) and "B" or "c" end
    return ((x * 3 + y * 5 + phase * 4) % 11 == 0) and "c" or "B"
  end)
  g = paint(g, function(x, y, ch)   -- moss on the shaded stones
    if (ch == "k" or ch == "E") and x + y > 36 and (x * 7 + y * 3) % 5 == 0 then return (x + y) % 2 == 0 and "h" or "g" end
  end)
  return outline(g, "K")
end
local spring1, spring2, spring3, spring_still = spring(0), spring(1), spring(2), spring(nil)

-- ---------------------------------------------------------------- crypt_skull (16x16, the Gravekeeper's throw)
local function skull(flip)
  local c = cv(16, 16)
  local rows = { ".wwwww.", "WWwwwwL", "WKKwKKL", "wKKwKKL", "wwwKwwL", ".wLwLw.", ".L.L.L." }
  for i, s in ipairs(rows) do c.row(4, flip and (12 - i) or (3 + i), s) end
  return outline(c.grid(), "K")
end
local skull1, skull2 = skull(false), skull(true)

-- ---------------------------------------------------------------- gravekeeper (32x32, boss sheet, one 2-frame walk)
-- The crypt's sexton, long dead and still digging: a big skull deep in a moss-green hood, cold lamp-light in the
-- sockets, a ragged cloak, a grave shovel carried blade-up in the right hand and a drowned lamp hung from the left.
local function gravekeeper(step)
  local c = cv(32, 32)
  local d = step and 1 or 0   -- the body sinks a pixel on the second frame
  -- cloak
  c.rows(6, 18 + d, {
    "KKhhhhhhhhhhhhhhhhKK",
    "KgghhhhhhhhhhhhhhhhK",
  })
  c.rows(5, 20 + d, {
    "KgghhhhhhhKnnKhhhhhhhK",
    "KghhhhhhhhhKoKhhhhhhhK",
    "KghhhhhhhhhhKhhhhhhhhK",
    "KghhhKhhhhhhhhhhKhhhhK",
    "KghhhKhhhhhhhhhhKhhhhK",
  })
  c.rows(6, 25 + d, {
    "KhhKKhhhKhhhKhhKKhhK",
    "KhK.KhhhKKhhhhK.KhhK",
  })
  if not step then c.row(6, 27, "KK...KhK..KhhK...KK.") end
  -- boots: the stride alternates
  if step then
    c.rows(9, 28, { ".KnnK....KnnK", "KnnnnK...KnnK", "KKKKKK..KnnnnK", "........KKKKKK" })
  else
    c.rows(9, 28, { ".KnnK....KnnK", ".KnnK....KnnK", "KnnnnK..KnnnnK", "KKKKKK..KKKKKK" })
  end
  -- hood and skull
  c.rows(4, 0 + d, {
    "..........KKKK..........",
    ".......KKKhhhhKKK.......",
    ".....KKhhhhhhhhhhKK.....",
    "...KKgghhhhhhhhhhhhKK...",
    "..KggghhhhhhhhhhhhhhhK..",
    ".KgghhhhhhhhhhhhhhhhhhK.",
    ".KghhhKKKKKKKKKKKKhhhhK.",
    "KgghKKwwwwwwwwwwwwKKhhhK",
    "KghhKWWWWWWWWWWWWWwKhhhK",
    "KghhKWWWWWWWWWWWWWwKhhhK",
    "KghhKWKKKKWWWWKKKKwKhhhK",
    "KghhKWKccKWWWWKccKwKhhhK",
    "KghhKWKcWKWWWWKcWKwKhhhK",
    "KghhKWKKKKWWWWKKKKwKhhhK",
    "KghhKWWWWWWKKWWWWWwKhhhK",
    "KghhhKWWWWWWWWWWWwKhhhhK",
    ".KghhKKWKWKWKWKWKKhhhhK.",
    ".KghhhhKKKKKKKKKKhhhhhK.",
  })
  -- the lamp, hung from the left hand; it swings a pixel as he walks
  local lx = step and 0 or 1
  c.rows(3, 19 + d, { "KwwK" })
  c.rows(lx, 20 + d, { ".KKK.", "KEEEK", "KcWcK", "KcccK", "KBcBK", "KEEEK", "KKKKK" })
  -- the shovel: blade up, shaft down past the hem, bony fingers round it
  c.rows(25, 1 + d, { ".KKKK.", "KLwwEK", "KLwwEK", "KLwEEK", "KLwEEK", "KLEEkK", ".KEkK.", ".KNnK." })
  for y = 9 + d, 27 do c.row(26, y, "KNnK") end
  c.row(26, 28, "KKKK")
  c.rows(25, 18 + d, { "KwwwwK", "KwLwLK", ".KKKK." })
  return c.grid()
end
local gk1, gk2 = gravekeeper(false), gravekeeper(true)

return {
  { name = "crypt_lamp", kind = "prop", w = 16, h = 16, anims = {
      { name = "burn", frames = { lamp1, lamp2, lamp3 }, dur = 0.16 },
  } },
  { name = "crypt_vine", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { vine_a }, dur = 1 },
      { name = "b", frames = { vine_b }, dur = 1 },
      { name = "c", frames = { vine_c }, dur = 1 },
  } },
  { name = "crypt_rubble", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { rubble_a }, dur = 1 },
      { name = "b", frames = { rubble_b }, dur = 1 },
      { name = "c", frames = { rubble_c }, dur = 1 },
  } },
  { name = "crypt_crystal", kind = "prop", w = 16, h = 16, anims = {
      { name = "idle", frames = { crystal1, crystal1, crystal2, crystal3 }, dur = 0.3 },
      { name = "b", frames = { crystal_b }, dur = 1 },
  } },
  { name = "crypt_spring", kind = "prop", w = 32, h = 32, anims = {
      { name = "glow", frames = { spring1, spring2, spring3 }, dur = 0.28 },
      { name = "still", frames = { spring_still }, dur = 1 },
  } },
  { name = "crypt_skull", kind = "prop", w = 16, h = 16, anims = {
      { name = "spin", frames = { skull1, skull2 }, dur = 0.12 },
  } },
  { name = "gravekeeper", kind = "boss", w = 32, h = 32, anims = { { name = "walk", frames = { gk1, gk2 }, dur = 0.3 } } },
}
