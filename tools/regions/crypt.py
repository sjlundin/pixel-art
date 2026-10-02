"""The Sunken Crypt: a five-room arena dungeon beneath Kingshill's east bank.

A Link to the Past's dungeon grammar on a survivors combat loop. Every room is one screen (30x17 tiles, the
camera locks to it, src/game/crypt.js); rooms join through two-tile doorways. Walls are 'B' (the top wall is two
tiles tall so its face shows, the others one), floors 'D', rune floor 'u'. The cross plan:

            [ warden ]                boss room: the Bone Knight, a Heart Container
  [ ossuary ] [ hall ] [ armory ]     hall: shutter trial -> small key; ossuary (locked): trial -> big chest
            [ entry  ]                (the big key); armory: optional trial -> treasure; entry: the stair out

Rooms, doors, trials and furniture are named objects; the game owns their behaviour (crypt.js). Furniture is
drawn by the game from the crypt_* sheets, so the props list stays empty and the preview shows the plan.
"""
from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from mapkit import Region, report

CW, CH = 30, 17
r = Region('crypt', 'THE SUNKEN CRYPT', CW * 3, CH * 3, 'B')
CELLS = {'warden': (1, 0), 'ossuary': (0, 1), 'hall': (1, 1), 'armory': (2, 1), 'entry': (1, 2)}
def origin(room): c, w = CELLS[room]; return c * CW, w * CH
rooms = {}
for room in CELLS:
    x0, y0 = origin(room)
    r.rect(x0 + 1, y0 + 2, x0 + CW - 2, y0 + CH - 2, 'D')      # 28x14 floor inside the walls
    rooms[room] = [x0, y0, CW, CH]

def block(x, y, w=2, h=2):
    """a free-standing stone block: drawn with a top and a face like the walls, cover to kite around"""
    r.rect(x, y, x + w - 1, y + h - 1, 'B')

def rune(cx, cy):
    r.rect(cx - 1, cy - 1, cx + 1, cy + 1, 'u')

# ---------------------------------------------------------------- doors: carve the passage, name the door
doors = []
def door_v(upper, lower, state='open'):
    """between a room and the one below it: through the upper's bottom wall and the lower's two-tall top wall"""
    ux, uy = origin(upper)
    x = ux + 14
    r.rect(x, uy + CH - 1, x + 1, uy + CH + 1, 'D')
    doors.append({'id': upper + '-' + lower, 'rooms': [upper, lower], 'dir': 'v', 'x': x, 'y': uy + CH - 1, 'state': state})
def door_h(left, right, state='open'):
    """between a room and the one to its right: through both one-tile side walls"""
    lx, ly = origin(left)
    y = ly + 8
    r.rect(lx + CW - 1, y, lx + CW, y + 1, 'D')
    doors.append({'id': left + '-' + right, 'rooms': [left, right], 'dir': 'h', 'x': lx + CW - 1, 'y': y, 'state': state})

door_v('hall', 'entry')
door_h('ossuary', 'hall', 'locked')         # the small key from the hall's trial
door_h('hall', 'armory')                    # optional: open, its trial is the price
door_v('warden', 'hall', 'bigkey')          # the big key from the ossuary's chest

# ---------------------------------------------------------------- the rooms
furniture = []
def put(kind, x, y, **kw): furniture.append(dict(kind=kind, x=x, y=y, **kw))

# entry: quiet, lit, the stair home; two wardens watch the way in
x0, y0 = origin('entry')
put('stairs', x0 + 14, y0 + 13)                              # 2x2, top-left tile
for dx in (9, 20): put('statue', x0 + dx, y0 + 4)
for dx in (5, 11, 18, 24): put('torch', x0 + dx, y0 + 1)
for dx, dy in ((2, 13), (3, 14), (26, 13), (25, 14), (2, 2)): put('pot', x0 + dx, y0 + dy)

# hall of shutters: the first trial; four blocks to kite round, a rune at the heart
x0, y0 = origin('hall')
for bx, by in ((6, 5), (22, 5), (6, 11), (22, 11)): block(x0 + bx, y0 + by)
rune(x0 + 15, y0 + 8)
for dx in (4, 10, 19, 25): put('torch', x0 + dx, y0 + 1)
for dx, dy in ((1, 2), (28, 2), (1, 15), (28, 15)): put('pot', x0 + dx, y0 + dy)

# ossuary: low pillars in two rows, pots of bone dust, the big chest on its dais at the north wall
x0, y0 = origin('ossuary')
for bx in (5, 11, 17, 23): block(x0 + bx, y0 + 6, 1, 1); block(x0 + bx, y0 + 11, 1, 1)
put('bigchest', x0 + 14, y0 + 3)                             # 2x2, top-left tile
r.rect(x0 + 13, y0 + 5, x0 + 16, y0 + 5, 'u')
for dx in (4, 9, 20, 25): put('torch', x0 + dx, y0 + 1)
for dx, dy in ((1, 2), (2, 2), (1, 3), (27, 2), (28, 2), (28, 3), (1, 15), (2, 15), (28, 15), (27, 15)): put('pot', x0 + dx, y0 + dy)

# armory: a broken colonnade, the treasure chest beyond it to the east
x0, y0 = origin('armory')
for by in (4, 12): block(x0 + 9, y0 + by, 2, 1); block(x0 + 18, y0 + by, 2, 1)
block(x0 + 14, y0 + 8, 1, 1)
put('chest', x0 + 25, y0 + 8)
for dx in (6, 14, 22): put('torch', x0 + dx, y0 + 1)
for dx, dy in ((27, 2), (28, 3), (27, 15), (28, 14), (2, 15)): put('pot', x0 + dx, y0 + dy)

# the warden's hall: open floor, a ring of statues, the great rune where the knight wakes
x0, y0 = origin('warden')
rune(x0 + 15, y0 + 8); r.rect(x0 + 13, y0 + 8, x0 + 17, y0 + 8, 'u'); r.rect(x0 + 15, y0 + 6, x0 + 15, y0 + 10, 'u')
for dx, dy in ((4, 4), (25, 4), (4, 13), (25, 13)): put('statue', x0 + dx, y0 + dy)
for dx in (3, 8, 13, 17, 22, 27): put('torch', x0 + dx, y0 + 1)

r.obj('rooms', **rooms)
r.obj('doors', list=doors)
r.obj('furniture', list=furniture)
r.obj('start', x=origin('entry')[0] + 15, y=origin('entry')[1] + 11)
# trials: survive the summoned crowd for `survive` seconds, then finish whoever is left; the reward appears
r.obj('trials', hall={'survive': 30, 'reward': 'key'}, ossuary={'survive': 40, 'reward': 'bigchest'},
      armory={'survive': 35, 'reward': 'chest'}, warden={'boss': 'bone_knight', 'reward': 'heart'})

if __name__ == '__main__':
    ex, ey = origin('entry')
    targets = {room: (origin(room)[0] + 8, origin(room)[1] + 9) for room in CELLS}
    ok = report(r, (ex + 15, ey + 11), targets, ROOT, 4)
    sys.exit(0 if ok else 1)
