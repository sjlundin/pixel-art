p = 'art/97_terrain_cliff.lua'
s = open(p, encoding='utf-8').read()
old = '''local function rockBody(x, y)
  if (x % 5) == 1 then return DEEP end
  if (x % 7) == 4 then return DEEP end
  if (x % 11) == 8 then return CRACK end
  if (x % 13) == 2 and (y % 4) == 1 then return CRACK end
  if (x % 4) == 3 and (y % 4) == 0 then return TOP end
  return FACE
end'''
new = '''local function rockBody(x, y)
  -- four values across the face so it reads as lit rock, not a shadow: a bright pier, its slate
  -- flank, a dark joint, and the deep crevice beside it.
  local c = x % 7
  if c == 0 then return BASE end
  if c == 1 then return TOP end
  if c == 2 then return LIP end
  if c == 5 then return DEEP end
  if c == 6 then return BASE end
  if (x % 13) == 3 and (y % 4) == 1 then return DEEP end
  if (y % 4) == 0 and c == 3 then return TOP end
  return FACE
end'''
assert s.count(old) == 1
s = s.replace(old, new)
# a two-pixel lip, so the top edge of the shelf catches the light clearly
s = s.replace('''      if y <= 1 then return top(x, y) end
      if y == 2 then return lip end
      return body(x, y - 3)''', '''      if y == 0 then return top(x, y) end
      if y <= 2 then return lip end
      return body(x, y - 3)''')
open(p, 'w', encoding='utf-8').write(s)
print('cliff contrast raised')

# ---------------------------------------------------------------- a denser Outer Ward
p = 'tools/regions/meadow.py'
s = open(p, encoding='utf-8').read()


def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)


rep("""r.rect(AX - 3, WARD_Y0, AX + 3, WARD_Y1, 'q')           # the main avenue, flagstone
r.rect(WARD_X0 + 1, 36, WARD_X1 - 1, 37, 'q')           # the cross street
r.rect(72, WARD_Y0 + 1, 104, 32, 'q')                   # the plaza
r.prop(AX, 29, 'fountain')
r.prop(ST0 - 2, WARD_Y0, 'statue'); r.prop(ST1 + 2, WARD_Y0, 'statue')
# keepers' houses, anchored at the bottom-centre tile of each 32x32 building
r.prop(68, 28, 'hero_hall'); r.prop(68, 34, 'smithy'); r.prop(64, 41, 'market_stall')
r.prop(108, 28, 'library'); r.prop(108, 34, 'tavern'); r.prop(112, 41, 'apothecary')
r.prop(76, 25, 'shrine')
r.prop(98, 25, 'board')
r.prop(104, 41, 'well')
# gardens in the corners of the blocks, so the town is not all pavement
for gx, gy in ((62, 26), (114, 26), (62, 32), (114, 32), (78, 40), (96, 40)):
    r.blob(gx, gy, 3, 2, ',', seed=gx, wobble=0.3, only='c')
    r.prop(gx, gy, 'bush')
for y in (26, 33, 40):
    r.prop(AX - 6, y, 'lamp'); r.prop(AX + 6, y, 'lamp')
for x in range(WARD_X0 + 5, WARD_X1 - 4, 9):
    r.prop(x, WARD_Y1 - 1, 'barrel' if h2(x, 1, 9) < 0.5 else 'crate')
r.prop(60, 39, 'cart'); r.prop(116, 39, 'cart')""",
    """r.rect(AX - 2, WARD_Y0, AX + 2, WARD_Y1, 'q')           # the main avenue, flagstone
r.rect(WARD_X0 + 1, 33, WARD_X1 - 1, 34, 'q')           # the cross street
r.rect(80, WARD_Y0 + 1, 96, 30, 'q')                    # the plaza, in front of the stair
r.prop(AX, 28, 'fountain')
r.prop(ST0 - 3, WARD_Y0, 'statue'); r.prop(ST1 + 3, WARD_Y0, 'statue')
# The keepers' houses face the plaza and the cross street; anchored at the bottom-centre tile of
# each 32x32 building. A town this size wants more roofs than shops, so plain houses fill the rest.
r.prop(74, 27, 'hero_hall'); r.prop(102, 27, 'library')
r.prop(70, 32, 'smithy'); r.prop(106, 32, 'tavern')
r.prop(76, 32, 'shrine'); r.prop(100, 32, 'apothecary')
r.prop(66, 40, 'market_stall'); r.prop(110, 40, 'well')
r.prop(96, 25, 'board')
for hx, hy in ((62, 27), (62, 32), (114, 27), (114, 32), (72, 40), (80, 40), (96, 40), (104, 40),
               (62, 40), (114, 40)):
    r.prop(hx, hy, 'house')
# gardens and trees, so the town is not all pavement
for gx, gy in ((68, 26), (108, 26), (86, 40), (90, 40)):
    r.blob(gx, gy, 3, 2, ',', seed=gx, wobble=0.3, only='c')
    r.prop(gx, gy, 'bush')
for tx, ty in ((60, 30), (116, 30), (68, 37), (108, 37), (78, 37), (98, 37)):
    r.prop(tx, ty, 'blossom')
for y in (26, 31, 38):
    r.prop(AX - 5, y, 'lamp'); r.prop(AX + 5, y, 'lamp')
for x in range(WARD_X0 + 4, WARD_X1 - 3, 7):
    r.prop(x, WARD_Y1 - 1, 'barrel' if h2(x, 1, 9) < 0.5 else 'crate')
    r.prop(x + 3, WARD_Y0 + 1, 'crate' if h2(x, 2, 9) < 0.5 else 'sack')
r.prop(64, 37, 'cart'); r.prop(112, 37, 'cart')
r.prop(70, 25, 'anvil'); r.prop(104, 25, 'bench'); r.prop(82, 25, 'bench')""")
rep("""BIG.update({'castle_wall': (1, 3),""", """BIG.update({'house': (2, 2), 'anvil': (1, 1), 'bench': (1, 1), 'sack': (1, 1), 'castle_wall': (1, 3),""")
rep("""PROP_COL.update({'castle_wall': (192, 203, 220),""",
    """PROP_COL.update({'house': (228, 59, 68), 'anvil': (90, 105, 136), 'bench': (184, 111, 80),
                 'sack': (245, 203, 160), 'castle_wall': (192, 203, 220),""")
open(p, 'w', encoding='utf-8').write(s)
print('ward densified')

# ---------------------------------------------------------------- renderer: new props, calmer cobble
p = 'tools/render_region.py'
s = open(p, encoding='utf-8').read()
s = s.replace("""    'barn': ('smithy', 'idle', 'base'),""",
              """    'barn': ('smithy', 'idle', 'base'), 'house': ('tavern', 'idle', 'base'),
    'anvil': ('tiles_village', 'anvil', 'tile'), 'bench': ('tiles_village', 'bench', 'tile'),
    'sack': ('tiles_village', 'sack', 'tile'),""")
s = s.replace("""        return frame('tiles_village', 'cobble3' if r < 0.14 else 'cobble2' if r < 0.4 else 'cobble1')""",
              """        return frame('tiles_village', 'cobble2' if r < 0.35 else 'cobble1')""")
s = s.replace("SHADOW = {'oak': 2.0,", "SHADOW = {'house': 0, 'oak': 2.0,")
open(p, 'w', encoding='utf-8').write(s)
print('renderer updated')
