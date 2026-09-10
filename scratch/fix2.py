import re

# ---- 1. a tall cliff face: three stacked tiles instead of one
p = 'art/97_terrain_cliff.lua'
s = open(p, encoding='utf-8').read()
add = '''
-- A cliff or wood taller than one tile needs its face stacked: the top course carries the lip,
-- the middle courses repeat, the bottom course pools the shadow where it meets the ground.
local function faces(top, face, lip)
  return {
    ft = mk(function(x, y)
      if y <= 1 then return top(x, y) end
      if y == 2 then return lip end
      return face(x, y - 3)
    end),
    fm = mk(function(x, y) return face(x, y + 6) end),
    fb = mk(function(x, y)
      if y >= 14 then return "K" end
      return face(x, y + 10)
    end),
  }
end
local cliffFaces = faces(rockTop, rockFace, LIP)
local canopyFaces = faces(leaf, leafFace, "g")
'''
s = s.replace('local cliff, cliffIn = make(rockTop, rockFace, LIP, DEEP)',
              add.strip() + '\n\nlocal cliff, cliffIn = make(rockTop, rockFace, LIP, DEEP)')
# rockFace / leafFace take (x, fy) and clamp beyond their designed depth, so repeat courses safely
s = s.replace('''local function rockFace(x, fy)
  if fy >= 11 then return BASE end''', '''local function rockFace(x, fy)
  if fy >= 11 and fy < 13 then return BASE end
  if fy >= 13 then fy = 4 + (fy % 6) end
  if fy >= 11 then return BASE end''')
s = s.replace('''local function leafFace(x, fy)
  if fy >= 11 then return "K" end''', '''local function leafFace(x, fy)
  if fy >= 13 then fy = 3 + (fy % 5) end
  if fy >= 11 then return "K" end''')
s = s.replace('''local function anims(set, inner)
  local a = {}''', '''local function anims(set, inner, fc)
  local a = {}
  for _, n in ipairs({ "ft", "fm", "fb" }) do a[#a + 1] = { name = n, frames = { fc[n] }, dur = 1 } end''')
s = s.replace("anims = anims(cliff, cliffIn) }", "anims = anims(cliff, cliffIn, cliffFaces) }")
s = s.replace("anims = anims(canopy, canopyIn) }", "anims = anims(canopy, canopyIn, canopyFaces) }")
s = s.replace('local function mk(fn) return paint(blank(16, 16), fn) end',
              'local function mk(fn) return paint(blank(16, 16), fn) end\nlocal MK16 = mk')
open(p, 'w', encoding='utf-8').write(s)
print('cliff faces added')

# ---- 2. mountain terrain behind the castle
p = 'tools/mapkit.py'
s = open(p, encoding='utf-8').read()
s = s.replace("SOLID = set('XMhFw')", "SOLID = set('XMhFw#')")
s = s.replace('LEGEND = set("G,\'opcqSw~=XRMhfFsd")', 'LEGEND = set("G,\'opcqSw~=XRMhfFsd#")')
s = s.replace("    'f': (254, 231, 97), 'F': (26, 62, 46), 's': (245, 203, 160), 'd': (116, 63, 57),",
              "    'f': (254, 231, 97), 'F': (26, 62, 46), 's': (245, 203, 160), 'd': (116, 63, 57),\n    '#': (58, 68, 102),")
open(p, 'w', encoding='utf-8').write(s)

p = 'tools/regions/meadow.py'
s = open(p, encoding='utf-8').read()
s = s.replace("r.rect(0, 0, W - 1, CLIFF1, 'X')                        # the northern shelf",
              "r.rect(0, 0, W - 1, CLIFF1, 'X')                        # the northern shelf\nr.rect(0, 0, W - 1, 10, '#')                            # mountains beyond it, in shadow")
open(p, 'w', encoding='utf-8').write(s)
print('mountain band added')

# ---- 3. renderer: stacked faces and the darkened mountain
p = 'tools/render_region.py'
s = open(p, encoding='utf-8').read()
s = s.replace("CLIFFY = set('XM')               # masonry stands in with cliff rock until the castle art lands",
              "CLIFFY = set('XM#')              # masonry, cliff and mountain are one rock mass\nMOUNTAIN = set('#')              # ... drawn a shade darker, so it reads as distance")
s = s.replace('''def mask_tile(sheetname, get, x, y, mine):
    """20-tile autotile pick: cardinal mask, else an inner corner, else the interior"""''',
              '''def face_depth(get, x, y, mine, maxd=3):
    """how far south the mass runs before it meets open ground (1 = right above it)"""
    for d in range(1, maxd + 1):
        if get(x, y + d) not in mine:
            return d
    return 0


def mask_tile(sheetname, get, x, y, mine):
    """20-tile autotile pick, but a mass three tiles deep shows a stacked face on its south side"""
    d = face_depth(get, x, y, mine)
    if d:
        return frame(sheetname, ('fb', 'fm', 'ft')[d - 1])''')
s = s.replace('''def ground(ch, get, x, y):
    if ch in CLIFFY:
        return mask_tile('tiles_cliff', get, x, y, CLIFFY)''',
              '''DARK = Image.new('RGBA', (16, 16), (24, 20, 45, 130))


def ground(ch, get, x, y):
    if ch in CLIFFY:
        t = mask_tile('tiles_cliff', get, x, y, CLIFFY)
        if ch in MOUNTAIN and t:
            t = t.copy()
            t.alpha_composite(DARK)
        return t''')
open(p, 'w', encoding='utf-8').write(s)
print('renderer updated')
