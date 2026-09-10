p = 'art/99_flora_farm.lua'
s = open(p, encoding='utf-8').read()
s = s.replace('''  if x - 16 < -reach * 0.35 then return "g" end
  if x - 16 > reach * 0.4 then return "K" end
  return "h"''', '''  if x - 16 < -reach * 0.35 then return "g" end
  if x - 16 > reach * 0.35 then return "h" end
  return "g"''')
open(p, 'w', encoding='utf-8').write(s)
print('pine shading fixed')

# ---------------------------------------------------------------- canopy: darker, three variants
p = 'art/97_terrain_cliff.lua'
s = open(p, encoding='utf-8').read()
old = s[s.index('local function leaf(x, y)'):s.index('-- the wall of leaves and trunks')]
new = '''local function leafAt(ox, oy)
  local crowns = { { 4 + ox, 4 + oy }, { 12 + ox, 6 - oy }, { 8 - ox, 13 + oy } }
  return function(x, y)
    local best, bd = nil, 99
    for _, c in ipairs(crowns) do
      local dx, dy = x - c[1], y - c[2]
      local d = dx * dx + dy * dy
      if d < bd then bd = d; best = { dx, dy } end
    end
    if bd <= 26 then
      if bd >= 12 and bd <= 22 and best[1] + best[2] <= -3 then return "g" end   -- lit top-left rim
      if bd >= 23 then return "K" end                                            -- shaded far rim
      return "h"
    end
    return "K"                                                                   -- gaps to the floor
  end
end
local leaf = leafAt(0, 0)

'''
s = s.replace(old, new)
# emit two extra interior variants so a wood does not read as a quilt
s = s.replace('''local function anims(set, inner, fc)
  local a = {}
  for m = 0, 15 do a[#a + 1] = { name = "t" .. m, frames = { set[m] }, dur = 1 } end''',
              '''local function anims(set, inner, fc, extra)
  local a = {}
  for m = 0, 15 do a[#a + 1] = { name = "t" .. m, frames = { set[m] }, dur = 1 } end
  for k, g in pairs(extra or {}) do a[#a + 1] = { name = k, frames = { g }, dur = 1 } end''')
s = s.replace('anims = anims(canopy, canopyIn, canopyFace) }',
              'anims = anims(canopy, canopyIn, canopyFace,\n      { t0b = mk(leafAt(3, -2)), t0c = mk(leafAt(-3, 3)) }) }')
open(p, 'w', encoding='utf-8').write(s)
print('canopy darkened, variants added')

# ---------------------------------------------------------------- renderer: the new art
p = 'tools/render_region.py'
s = open(p, encoding='utf-8').read()
s = s.replace("""    'oak': ('tree', 'tree', 'base'), 'willow': ('tree', 'tree', 'base'),
    'blossom': ('tree', 'tree', 'base'), 'pine': ('tree', 'tree', 'base'),""",
              """    'oak': ('tree', 'tree', 'base'), 'oak2': ('tree_oak2', 'tree', 'base'),
    'willow': ('tree_willow', 'tree', 'base'), 'blossom': ('tree_blossom', 'tree', 'base'),
    'pine': ('tree_pine', 'tree', 'base'),""")
s = s.replace("'menhir': ('tiles_graveyard', 'gravestone_round', 'tile'),", "'menhir': ('menhir', 'idle', 'base'),")
s = s.replace("""    if ch in CROP:
        # no crop art yet: wheat stands in as desert grass, ploughed as dirt
        return frame('tiles_desert', 'grass1') if ch == 'f' else frame('tiles', 'dirt')""",
              """    if ch in CROP:
        if ch == 'd':
            return frame('tiles_farm', 'ploughed')
        r = hsh(x // 7, y // 9, 11)
        if r < 0.3:
            return frame('tiles_farm', 'young')
        return frame('tiles_farm', 'wheat' if r < 0.65 else 'wheat2')""")
s = s.replace("CANOPY = set('Fh')               # hedges read as low canopy until they get their own set",
              "CANOPY = set('F')\nHEDGE = set('h')")
s = s.replace("""    if ch in CANOPY:
        return mask_tile('tiles_canopy', get, x, y, CANOPY)""",
              """    if ch in CANOPY:
        return mask_tile('tiles_canopy', get, x, y, CANOPY, variants=('t0', 't0b', 't0c'))
    if ch in HEDGE:
        return frame('tiles_farm', 'hedge')""")
s = s.replace("""def mask_tile(sheetname, get, x, y, mine):""", """def mask_tile(sheetname, get, x, y, mine, variants=None):""")
s = s.replace("""    return frame(sheetname, 't0')""",
              """    if variants:
        return frame(sheetname, variants[int(hsh(x, y, 13) * len(variants))])
    return frame(sheetname, 't0')""")
# oaks alternate between the two silhouettes
s = s.replace("""        spr, anim, anchor = PROPS.get(name, (None, None, 'base'))""",
              """        if name == 'oak' and hsh(px, py, 17) < 0.45:
            name = 'oak2'
        spr, anim, anchor = PROPS.get(name, (None, None, 'base'))""")
s = s.replace("SHADOW = {'house': 0, 'oak': 2.0,", "SHADOW = {'house': 0, 'oak': 2.0, 'oak2': 2.0,")
open(p, 'w', encoding='utf-8').write(s)
print('renderer updated')
