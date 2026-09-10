-- Alternate heroes. Same silhouette as Pip (art/10_hero.lua): only colours and the hat change,
-- so hitboxes and shadows stay valid. Frames are derived from the hero definition at build time.

local hero = dofile("C:/dev/pixel-art/art/10_hero.lua")[1]
local function frames_of(anim_name)
  for _, a in ipairs(hero.anims) do if a.name == anim_name then return a end end
end

-- Fern: hooded ranger. Green hood, leaf-brown tunic, blonde hair.
local ranger_map = { B = "G", b = "g", R = "N", r = "n", O = "Y" }
local function ranger(g) return recolor(g, ranger_map) end

-- Violet: witch. Pointed plum hat with a gold star band, plum robe, lilac hair.
local hat = [[
.........KK.....
........KPPK....
.......KPPPPK...
.....KKPPPPPPK..
....KKPoYoPPKK..
.KvvvvvvvvvvvvKK
]]
local witch_map = { R = "v", r = "D", O = "u" }
local function witch(g, bobbed)
  g = recolor(g, witch_map)
  if bobbed then
    -- walk2 is the frame shifted up 1px: the hat's top row is clipped, like the cap's is
    return replace_rows(g, 1, shift(hat, 0, -1):gsub("\n[^\n]*$", ""))
  end
  return replace_rows(g, 1, hat)
end

local function skin(name, fn, bobbed_frames)
  local anims = {}
  for _, a in ipairs(hero.anims) do
    local frames = {}
    for i, f in ipairs(a.frames) do
      local bobbed = bobbed_frames and bobbed_frames[a.name] and bobbed_frames[a.name][i]
      frames[i] = fn(f, bobbed)
    end
    anims[#anims+1] = { name = a.name, frames = frames, dur = a.dur, durs = a.durs, loop = a.loop }
  end
  return { name = name, kind = "player", w = 16, h = 16, anims = anims }
end

return {
  skin("hero_ranger", function(g) return ranger(g) end),
  skin("hero_witch", witch, { walk = { [2] = true, [4] = true } }),
}
