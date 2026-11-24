"""The Sunken Crypt, deepened: two floors, fourteen rooms, secrets (docs/features/CRYPT_DEPTHS.md).

One region grid holds both floors as separate areas with solid wall between them; the floors never touch and
the stairs teleport. Each room cell is one screen, 30x17 tiles (480x272 px); a room may span cells (the Warden's
Hall is 1 cell wide, 2 tall: 30x34). Local room coordinates: top wall rows 0-1 (two tall, its face shows), floor
rows 2..h-2, bottom wall row h-1, side walls columns 0 and 29; doorways are 2 wide.

    B1 - THE UPPER CRYPT (origin y 0)                      B2 - THE DROWNED VAULTS (origin y 54)
      [ reliquary* ] [ chapel ] [ bells ]                           [ landing ] [ spring* ]
      [ ossuary  L1] [  hall  ] [ armory ]                [ vault L2 ] [ cistern ] [ gallery ]
                     [ entry  ]                           [ warden BK ] [  pit   ]      (* secret, L small key)
                                                          [ (warden) ]

TERRAIN (one char per tile, `terrain` rows of the region json; mapkit.LEGEND / SOLID)
  B wall (solid)   D floor   u rune floor (one rune figure per room: the engine draws the bounding box of a
  room's u tiles; a >=3x3 box is a ritual circle, a thin one a seam)   ~ deep water (cistern only; solid
  until the cistern is drained, then wet floor)   O pit (open drop: walking in falls)   x crumbling floor
  (walkable; shakes on first step and drops 0.6 s later)   C cracked wall (solid until broken; only inside the
  footprint of a 'secret' door).   Floors: B1 rooms use crypt_tiles, B2 rooms crypt2_tiles (objects.floors).

OBJECTS (region json `objects`; coordinates are tile coordinates, absolute in the region grid)
  rooms       {id: [x, y, w, h]}      tile rect of the room, walls included; w/h may span cells (warden 30x34)
  floors      {id: 1|2}               which floor (and tileset) a room is on
  names       {id: 'THE STAIR HALL'}  banner / minimap titles
  start       {x, y}                  hero's first tile (the entry, above the stair home)
  checkpoints {"1": {x,y}, "2": {x,y}}  arrival tile after a fall on that floor (entry / landing arrival)
  doors       {list: [...]}           each {id, rooms:[a,b], dir:'v'|'h', x, y, state}
                  'v': a is the room ABOVE b; footprint 2 wide x 3 tall from (x, y) (the upper room's bottom wall
                       row, then the lower room's two top wall rows).  'h': a is LEFT of b; footprint 2 wide x 2 tall
                       from (x, y) (the left room's right wall, then the right room's left wall).
                  state 'open' | 'locked' (small key) | 'bigkey' | 'secret'.  A secret door's footprint tiles are
                  terrain C; breaking any of them (roll / ember) turns the whole footprint to D. It carries
                  crack:[x,y], the single tile that shows the hairline crack art (the rest look like plain wall).
                  The cistern's south door is 'open' but its approach is deep water until drained.
  furniture   {list: [...]}           each {kind, x, y, room, ...params}; x,y = top-left tile of its footprint
      kind (footprint)          params                                         solid?
      stairs (2x2)              exit up to the meadow (v1)                      no (walk in from above)
      stairs_down (2x2)         to:<room id>, arrive:[x,y], hidden:true         no; revealed when its altar opens
      stairs_up (2x2)           to:<room id>, arrive:[x,y]                      no
          arrive = tile the hero stands on after the stair (tile centre, like `start`); stepping on any footprint
          tile fades, teleports, sets the camera room, banner 'B2 - THE DROWNED VAULTS' / 'B1 - THE UPPER CRYPT'
      altar (2x2)               group:'chapel', opens:'stairs_down'               yes until its group is solved
      brazier (1x1)             group, burn:<seconds, 0 = stays lit>             yes (lit with the ember, Q)
      plate (1x1)               group                                           no (pressed by a block or the hero)
      sarcophagus (1x1)         group  pushable one tile per 0.35 s walked into  yes (movable)
      orb (1x1)                 group  any hit (sword, whip, roll, ember) flips every peg of the group   yes
      peg (1x1)                 group, colour:'red'|'blue'  red starts RAISED (solid), blue LOWERED     red up only
      blade (1x1)               dir:'e'|'w'|'s'|'n', axis:'h'|'v'; home tile; glints 0.25 s when the hero
                                is in line with a clear view, then slides in `dir` to the first wall and creeps back   hazard
      lever (1x1)               target:'cistern' (hit or interact: drains it)  yes
      grate (1x1)               drains:'cistern'  the drain, on the island in the basin                 no
      tablet (1x1)              text:'...'  read with E from an adjacent tile    yes
      spring (2x2)              heal:'full', once:true  (per expedition)         no
      chest (1x1)               contents:'lantern'|'map'|'compass'|'key'|'acorns', amount:<acorns>,
                                hidden:true|false (rises when its group is solved / trial ends), group (optional)   yes
      bigchest (2x2)            contents:'bigkey', hidden:true (rises when the pit trial ends)     yes (bottom row)
      torch, banner (wall)      on the wall face row (y=1 of a room, or a wall face beside floor)   n/a
      lamp, vine (wall)         B2's own: a cold cyan lamp where B1 has a torch; hanging moss on wall faces   n/a
      rubble (1x1)              B2 floor litter: fallen masonry                    no
      crystal (1x1)             the Forgotten Spring's glowing shards, variant:'b' for the small cluster   yes
      pot, statue (1x1)         statue variant:'owl'|'warden'|'broken'|'grave'    yes
      rack, pew, shelf, bell    decor, 1x1 each (a long rack is a row of them)    yes
      bones (1x1)               floor decor                                       no
  spawns      {list: [...]}           hand-placed packs {room, type, x, y, wake}; wake 'enter' (the moment the
                                      hero crosses into the room) | 'light' (when a light reaches it) | 'trial'
  trials      {hall: {survive: 30, reward: 'key'},                 survival, v1 rules
               pit: {boss: 'gravekeeper', reward: 'bigchest'},     mini-boss, room sealed
               warden: {boss: 'bone_knight', reward: 'heart'}}     boss
  groups      {id: {...}} puzzle metadata: ossuary {plates: 2, reveals: 'chest'}, bells {start: 'red'},
              chapel {burn: 10, reveals: 'stairs_down'}, cistern {drains: '~ tiles of room cistern'}
  secrets     [door ids]  the two secret doors (reliquary-ossuary, spring-gallery)
  progression ordered list of the locks and keys, for the map and for tests

The game owns behaviour; furniture is drawn from the crypt_* sheets, so `props` stays empty.
"""
from pathlib import Path
import sys
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools'))
from mapkit import Region, report

CW, CH = 30, 17
B2Y = 54                                   # B2 origin row: three solid rows between the floors
W, H = CW * 3, B2Y + CH * 4
r = Region('crypt', 'THE SUNKEN CRYPT', W, H, 'B')

CELLS = {   # id: (col, row, floor, cells tall)
    'reliquary': (0, 0, 1, 1), 'chapel': (1, 0, 1, 1), 'bells': (2, 0, 1, 1),
    'ossuary': (0, 1, 1, 1), 'hall': (1, 1, 1, 1), 'armory': (2, 1, 1, 1), 'entry': (1, 2, 1, 1),
    'landing': (1, 0, 2, 1), 'spring': (2, 0, 2, 1),
    'vault': (0, 1, 2, 1), 'cistern': (1, 1, 2, 1), 'gallery': (2, 1, 2, 1),
    'pit': (1, 2, 2, 1), 'warden': (0, 2, 2, 2),
}
NAMES = {
    'entry': 'THE STAIR HALL', 'hall': 'HALL OF SHUTTERS', 'armory': 'THE ARMORY', 'ossuary': 'THE OSSUARY',
    'reliquary': 'THE RELIQUARY', 'chapel': 'CHAPEL OF EMBERS', 'bells': 'THE BELL HALL',
    'landing': 'THE DROWNED STAIR', 'cistern': 'THE CISTERN', 'vault': 'THE LIGHTLESS VAULT',
    'gallery': 'THE SINKING GALLERY', 'spring': 'THE FORGOTTEN SPRING', 'pit': "THE GRAVEKEEPER'S PIT",
    'warden': "THE WARDEN'S HALL",
}
def origin(room):
    c, row, fl, _ = CELLS[room]
    return c * CW, (B2Y if fl == 2 else 0) + row * CH

furniture, spawns = [], []
class Room:
    """local-coordinate brushes for one room; the floor starts as an open 28 x (h-3) rectangle of D"""
    def __init__(s, id):
        s.id = id; s.x0, s.y0 = origin(id); s.w, s.h = CW, CH * CELLS[id][3]
        r.rect(s.x0 + 1, s.y0 + 2, s.x0 + CW - 2, s.y0 + s.h - 2, 'D')
    def fill(s, x0, y0, x1, y1, ch): r.rect(s.x0 + x0, s.y0 + y0, s.x0 + x1, s.y0 + y1, ch)
    def at(s, x, y, ch): r.set(s.x0 + x, s.y0 + y, ch)
    def get(s, x, y): return r.get(s.x0 + x, s.y0 + y)
    def sym(s, x0, y0, x1, y1, ch):
        """fill a rect and its mirror across the vertical axis of the room"""
        s.fill(x0, y0, x1, y1, ch); s.fill(CW - 1 - x1, y0, CW - 1 - x0, y1, ch)
    def clear(s): s.fill(1, 2, CW - 2, s.h - 2, 'B')
    def ellipse(s, cx, cy, rx, ry, ch='D'):
        for y in range(2, s.h - 1):
            for x in range(1, CW - 1):
                if ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1: s.at(x, y, ch)
    def spans(s, rows):
        """carve a silhouette: {local row: (x0, x1)} stays floor, every other interior tile becomes wall"""
        s.clear()
        for y, (a, b) in rows.items(): s.fill(a, y, b, y, 'D')
    def obj(s, kind, x, y, **kw):
        furniture.append(dict(kind=kind, x=s.x0 + x, y=s.y0 + y, room=s.id, **kw))
    def objs(s, kind, pts, **kw):
        for x, y in pts: s.obj(kind, x, y, **kw)
    def mob(s, type, x, y, wake='enter'):
        spawns.append(dict(room=s.id, type=type, x=s.x0 + x, y=s.y0 + y, wake=wake))
    def abs(s, x, y): return [s.x0 + x, s.y0 + y]
def hline(x0, x1, y): return [(x, y) for x in range(x0, x1 + 1)]
def vline(x, y0, y1): return [(x, y) for y in range(y0, y1 + 1)]

# ---------------------------------------------------------------- B1: THE UPPER CRYPT
# entry: THE STAIR HALL. Quiet. A nave with two colonnades, owl statues at the way in, the stair home at the
# foot, the clipped south corners; the legend on a tablet in the west aisle.
E = Room('entry')
for x in (7, 22):
    for y in (5, 8, 11): E.at(x, y, 'B')
E.sym(1, 13, 1, 13, 'B'); E.sym(1, 14, 2, 14, 'B'); E.sym(1, 15, 3, 15, 'B')
E.obj('stairs', 14, 13)
E.fill(8, 1, 10, 1, 'D'); E.fill(19, 1, 21, 1, 'D')                 # the owls watch the way in from niches
E.objs('statue', [(9, 1), (20, 1)], variant='owl')
E.objs('torch', [(4, 1), (12, 1), (17, 1), (25, 1)])
E.objs('pot', [(1, 2), (28, 2), (2, 13), (3, 14), (27, 13), (26, 14)])
# decor: this room's own family is the owl (a watching pair at the stair and at the colonnades); no banners, no bones: it is the quiet arrival
E.objs('statue', [(12, 13), (17, 13), (6, 8), (23, 8)], variant='owl')
E.obj('tablet', 3, 7, text='HERE THE WARDEN SLEEPS. THE DEEP IS FLOODED, THE KEYS ARE KEPT, AND FIRE WAKES THE CHAPEL.')

# hall: HALL OF SHUTTERS. The sigil trial. A DIAMOND arena: the walls step in two tiles a row, the four doors sit at its
# four points, and a warden stands in a niche cut into each corner wedge. The rune lies at its heart.
Hh = Room('hall')
Hh.spans({2: (13, 16), 3: (11, 18), 4: (9, 20), 5: (7, 22), 6: (5, 24), 7: (3, 26), 8: (1, 28), 9: (1, 28),
          10: (3, 26), 11: (5, 24), 12: (7, 22), 13: (9, 20), 14: (11, 18), 15: (13, 16)})
Hh.fill(5, 4, 6, 5, 'D'); Hh.fill(23, 4, 24, 5, 'D'); Hh.fill(5, 12, 6, 13, 'D'); Hh.fill(23, 12, 24, 13, 'D')
Hh.fill(13, 7, 16, 10, 'u')
Hh.objs('torch', [(13, 1), (16, 1), (9, 3), (20, 3)])
Hh.objs('statue', [(5, 4), (24, 4), (5, 13), (24, 13)], variant='warden')
# decor: banners hang on the faces of the diamond's steps; litter on the floor is never solid, the trial keeps its room
Hh.objs('banner', [(11, 2), (18, 2), (2, 7), (27, 7)])
Hh.obj('bones', 8, 6, variant='b'); Hh.obj('bones', 21, 7); Hh.obj('bones', 4, 9, variant='c'); Hh.obj('bones', 25, 10); Hh.obj('bones', 10, 13); Hh.obj('bones', 19, 12, variant='b')

# armory: THE ARMORY. A blade-trap gauntlet. Three partitions force a zig-zag west to east (down the first lane,
# up the second, down the third) to the rune dais and its chest; spiked blades sit in rack-flanked alcoves and
# sweep the lanes and the crossings. Doors: west (hall), north (bells).
A = Room('armory')
A.fill(9, 2, 9, 11, 'B'); A.fill(16, 6, 16, 15, 'B'); A.fill(23, 2, 23, 11, 'B')
A.fill(24, 2, 28, 2, 'B'); A.at(24, 3, 'B'); A.at(28, 3, 'B'); A.at(24, 14, 'B'); A.at(28, 14, 'B'); A.fill(24, 15, 28, 15, 'B')
A.fill(24, 6, 28, 10, 'u')
A.obj('chest', 26, 8, contents='lantern', amount=6, hidden=False)
A.objs('statue', [(24, 4), (28, 4)], variant='warden')
# eight blades. Every way through has to cross a line: lane one's column 6 and row 11, the crossing columns 9, 16 and 23 (each
# blade sits at the foot of its crossing, in the partition's own face), lane two's rows 3 and 9, lane three's row 12.
for x, y in ((9, 11), (16, 6), (16, 9), (16, 12)): A.at(x, y, 'D')   # alcoves cut into the partitions
A.obj('blade', 6, 2, dir='s', axis='v')                                           # lane one, down column 6 (clear of the corner map)
A.obj('blade', 9, 11, dir='w', axis='h')                                          # lane one, across row 11
A.obj('blade', 9, 15, dir='n', axis='v')                                          # the first crossing
A.obj('blade', 10, 3, dir='e', axis='h')                                          # lane two's top, through the second crossing
A.obj('blade', 16, 9, dir='w', axis='h')                                          # lane two, across row 9
A.obj('blade', 16, 6, dir='n', axis='v')                                          # the second crossing
A.obj('blade', 16, 12, dir='e', axis='h')                                         # lane three, across row 12
A.obj('blade', 23, 15, dir='n', axis='v')                                         # the third crossing
A.objs('rack', [(5, 2), (7, 2), (3, 2), (19, 2), (21, 2), (10, 2), (10, 4), (6, 15), (8, 15), (10, 15), (11, 15), (13, 15),
                (1, 12), (1, 14), (28, 12), (10, 11), (15, 6), (17, 6), (15, 12)])
A.objs('torch', [(4, 1), (8, 1), (15, 1), (20, 1)])
A.objs('pot', [(1, 2), (2, 2), (22, 15), (17, 15)])
# decor: racks line the partitions (never a blade's row or column: a rack would shorten its sweep), fallen soldiers' bones in the lanes
A.objs('rack', [(8, 2), (8, 5), (8, 7), (8, 9), (14, 2), (15, 2), (17, 7), (17, 9), (17, 11), (22, 5), (22, 7), (22, 9), (18, 15)])
A.obj('bones', 2, 7); A.obj('bones', 6, 10, variant='b'); A.obj('bones', 13, 7, variant='c'); A.obj('bones', 14, 12); A.obj('bones', 19, 8, variant='b')
A.obj('bones', 21, 11, variant='c'); A.obj('bones', 5, 4); A.obj('bones', 12, 9)

# ossuary: THE OSSUARY. Small-key lock. A push puzzle: walk into a sarcophagus to shove it a tile. Both plates
# (each backed by a wall in its bay) must carry a block; then the chest rises in the west alcove. A spare third
# block is a trap. The hairline crack in the north wall (x 14-15) is the secret way up to the reliquary.
O = Room('ossuary')
O.fill(1, 2, 3, 6, 'B'); O.fill(1, 10, 3, 15, 'B')          # the west alcove: only rows 7-9 stay open
for y in (5, 7, 8, 9, 11): O.at(7, y, 'B')                   # the pillar wall: row 6 and row 10 are the push lanes
for x in (6, 23): O.at(x, 2, 'B')
O.fill(14, 0, 15, 1, 'C')
O.objs('plate', [(4, 6), (4, 10)], group='ossuary')
O.objs('sarcophagus', [(10, 4), (10, 12), (13, 8)], group='ossuary')
O.obj('chest', 2, 8, contents='map', hidden=True, group='ossuary')
O.fill(8, 1, 9, 1, 'D'); O.fill(20, 1, 21, 1, 'D')                    # bone niches in the north wall
O.objs('shelf', hline(5, 9, 15) + hline(19, 23, 15), variant='skulls')
# decor: more skull shelves on the east wall and the north wall's east half (clear of the crack, the east door and the push lanes), and bone litter
O.objs('shelf', [(28, 5), (28, 6), (28, 11), (28, 12), (28, 13), (18, 2), (19, 2), (22, 2), (24, 2)], variant='skulls')
O.obj('bones', 5, 14); O.obj('bones', 6, 14, variant='c'); O.obj('bones', 23, 14, variant='b'); O.obj('bones', 24, 14)   # spilled below the south shelves
O.obj('bones', 27, 10, variant='c'); O.obj('bones', 27, 11, variant='b'); O.obj('bones', 22, 3, variant='b'); O.obj('bones', 23, 3); O.obj('bones', 6, 3, variant='c')
O.objs('torch', [(5, 1), (12, 1), (17, 1), (25, 1)])
O.objs('pot', [(27, 2), (28, 2), (28, 3), (27, 15), (28, 15)])

# reliquary*: THE RELIQUARY (secret). A shelved chamber at the head of a narrow aisle; the way in is the
# ossuary's crack. Candlelit, hushed, one chest.
Rl = Room('reliquary')
Rl.clear(); Rl.fill(4, 2, 25, 9, 'D'); Rl.fill(11, 10, 18, 15, 'D')
Rl.fill(14, 16, 15, 16, 'C')
Rl.objs('shelf', hline(5, 12, 2) + hline(16, 24, 2) + [(4, 4), (4, 6), (4, 8), (25, 4), (25, 6), (25, 8)] + vline(11, 10, 14) + vline(18, 10, 14))
for f in furniture:   # relics, candles and urns, mixed along the shelves so no two neighbours match
    if f['room'] == 'reliquary' and f['kind'] == 'shelf': f['variant'] = 'urns' if (f['x'] + 2 * f['y']) % 3 == 0 else 'idle'
Rl.objs('statue', [(12, 6), (17, 6)], variant='warden')
Rl.obj('chest', 14, 2, contents='acorns', amount=15, hidden=False)
for x, y in ((9, 5), (20, 5), (9, 7), (20, 7)): Rl.at(x, y, 'B')
Rl.objs('torch', [(8, 1), (21, 1)])
Rl.objs('pot', [(5, 9), (24, 9)])

# chapel: CHAPEL OF EMBERS. A cross: nave, transepts, a round apse at the north end where the altar stands over
# the stair down. Four cold braziers round the altar; the ember lights one, it burns 10 s; all four at once and
# the altar grinds aside. Doors: south (hall), east (bells).
Ch = Room('chapel')
Ch.clear()
for x0, x1, y in ((12, 17, 2), (11, 18, 3), (10, 19, 4), (9, 20, 5)): Ch.fill(x0, y, x1, y, 'D')
Ch.fill(1, 6, 28, 10, 'D'); Ch.fill(9, 11, 20, 15, 'D')
Ch.obj('altar', 14, 3, group='chapel', opens='stairs_down')
Ch.objs('brazier', [(11, 4), (18, 4), (11, 8), (18, 8)], group='chapel', burn=10)
Ch.objs('pew', [(x, y) for y in (12, 14) for x in (10, 11, 12, 17, 18, 19)] +
        [(x, y) for y in (6, 10) for x in (3, 4, 5, 24, 25, 26)])
Ch.objs('statue', [(2, 8), (27, 6)], variant='warden')
Ch.objs('torch', [(3, 5), (6, 5), (23, 5), (26, 5)])
CHAPEL_ARRIVE = [Ch.x0 + 15, Ch.y0 + 6]

# bells: THE BELL HALL. Crystal-switch pegs. Three gates in series split the hall: blue (west), red (middle), blue
# (east). Red starts RAISED, blue LOWERED; any hit on an orb flips both colours. From the west you pass the open
# blue gate, hit the orb in the second compartment (red opens, the blue gates close), pass the red gate, hit the
# orb in the third (blue opens again) and reach the chest: two toggles. The south door lands in the second
# compartment, so it costs two toggles as well. Three skeletons wake on entry. Doors: west (chapel), south (armory).
Bl = Room('bells')
Bl.clear()
Bl.fill(1, 4, 5, 13, 'D'); Bl.fill(7, 2, 12, 15, 'D'); Bl.fill(14, 2, 19, 15, 'D'); Bl.fill(21, 4, 28, 13, 'D')
Bl.fill(6, 6, 6, 11, 'D'); Bl.fill(13, 6, 13, 11, 'D'); Bl.fill(20, 6, 20, 11, 'D')
Bl.objs('peg', vline(6, 6, 11), group='bells', colour='blue')
Bl.objs('peg', vline(13, 6, 11), group='bells', colour='red')
Bl.objs('peg', vline(20, 6, 11), group='bells', colour='blue')
Bl.obj('orb', 9, 5, group='bells'); Bl.obj('orb', 16, 5, group='bells')
for x, y in ((9, 12), (16, 12), (8, 8), (17, 8)): Bl.at(x, y, 'B')
Bl.objs('bell', [(8, 2), (10, 2), (15, 2), (17, 2), (2, 4), (4, 4), (24, 4), (25, 4), (7, 15), (9, 15), (15, 15), (18, 15)])
Bl.obj('bones', 4, 8); Bl.obj('bones', 10, 9, variant='b'); Bl.obj('bones', 17, 11, variant='c'); Bl.obj('bones', 25, 11); Bl.obj('bones', 14, 13, variant='b')
Bl.obj('chest', 26, 8, contents='key', hidden=False)
Bl.objs('statue', [(22, 4), (27, 4), (22, 13), (27, 13)], variant='warden')
Bl.objs('pot', [(1, 4), (1, 13), (5, 4), (5, 13)])
Bl.objs('torch', [(9, 1), (16, 1), (3, 3), (24, 3)])
Bl.mob('skeleton', 3, 10); Bl.mob('skeleton', 9, 10); Bl.mob('skeleton', 17, 4)

# ---------------------------------------------------------------- B2: THE DROWNED VAULTS
# landing: THE DROWNED STAIR. Quiet. Collapsed architecture, lopsided: the west half is a dressed hall (a straight wall, a
# pillar rank, a dry-stone corner) and the east half has fallen in, a ragged diagonal of rubble eating the room from the
# north-east and leaving a wide pocket to the south-east. The stair up stands under the north arch; a toppled pillar
# lies across the south way and two drip pools stand in the west aisle.
La = Room('landing')
La.spans({2: (1, 17), 3: (1, 18), 4: (1, 20), 5: (1, 22), 6: (1, 23), 7: (1, 25), 8: (1, 27), 9: (1, 27),
          10: (1, 25), 11: (1, 22), 12: (1, 19), 13: (1, 17), 14: (1, 16), 15: (1, 16)})
La.obj('stairs_up', 14, 3, to='chapel', arrive=CHAPEL_ARRIVE)
for x, y in ((5, 5), (5, 9), (5, 13), (23, 7), (24, 7), (24, 8), (21, 5), (21, 6), (9, 11), (10, 11), (11, 11)): La.at(x, y, 'B')
for x, y in ((2, 11), (3, 11), (2, 12), (3, 12), (3, 13), (19, 9), (20, 9), (20, 10)): La.at(x, y, 'W')
La.objs('statue', [(26, 8), (2, 14)], variant='broken')
La.objs('lamp', [(3, 1), (9, 1), (13, 1), (17, 1)])
La.objs('bones', [(22, 9), (12, 13), (7, 7)])
La.objs('rubble', [(17, 3), (20, 5), (22, 6), (25, 9), (18, 12), (15, 14)])   # the collapse spills along the diagonal
LANDING_ARRIVE = [La.x0 + 15, La.y0 + 6]
La_x, La_y = La.x0, La.y0

# cistern: THE CISTERN. Deep water fills the south; the island in it carries the drain grate. West door (vault,
# locked) and east door (gallery) stand on the dry shore; the south door stands beyond the water.
Ci = Room('cistern')
Ci.fill(5, 10, 24, 15, '~'); Ci.fill(1, 11, 4, 15, '~'); Ci.fill(25, 11, 28, 15, '~'); Ci.fill(10, 9, 19, 9, '~')
Ci.fill(14, 12, 15, 13, 'D')
Ci.obj('grate', 14, 12, drains='cistern')
for x, y in ((4, 4), (25, 4), (4, 8), (25, 8), (9, 6), (20, 6)): Ci.at(x, y, 'B')
Ci.objs('statue', [(7, 3), (22, 3)], variant='warden')
Ci.objs('lamp', [(6, 1), (11, 1), (18, 1), (23, 1)])
Ci.obj('rubble', 23, 7)
Ci.objs('bones', [(2, 5), (27, 5)])

# vault: THE LIGHTLESS VAULT (small key 2). No torches. A forest of pillars in the dark; four braziers (lit with
# the ember, they stay lit) open pools of light; five ghosts drift in the dark and wake when a light reaches them.
# The drain lever stands in the far west corner. Door: east (cistern).
Va = Room('vault')
for x in (6, 11, 16, 21, 26):
    for y in (4, 8, 12): Va.at(x, y, 'B')
Va.fill(1, 15, 3, 15, 'B'); Va.at(1, 14, 'B'); Va.at(1, 15, 'B'); Va.fill(26, 15, 28, 15, 'B'); Va.at(28, 14, 'B')
Va.fill(26, 2, 28, 2, 'B'); Va.at(28, 3, 'B')
Va.fill(5, 2, 5, 3, 'B'); Va.fill(1, 5, 3, 5, 'B')                      # the lever's closet, open to the south-east
Va.objs('brazier', [(24, 6), (19, 10), (13, 6), (4, 7)], group='vault', burn=0)
Va.obj('lever', 2, 3, target='cistern')
for x, y in ((3, 12), (9, 3), (11, 13), (16, 3), (20, 13)): Va.mob('ghost', x, y, wake='light')
Va.objs('shelf', [(1, 6), (1, 9)])
Va.objs('bones', [(4, 6), (14, 11), (23, 4)])
Va.objs('rubble', [(9, 6), (18, 5), (23, 11), (14, 14), (7, 13)])

# gallery: THE SINKING GALLERY. A pit crossed by a crumbling causeway; the causeway forks at a stone island: east
# to the compass chest's platform, north to a wall with a hairline crack (the secret way up to the spring), and a
# short south spur to a platform with pots. Door: west (cistern); secret: the north wall.
Ga = Room('gallery')
Ga.fill(1, 2, 28, 15, 'O')
Ga.fill(1, 6, 4, 11, 'D')                                    # the west landing
Ga.fill(5, 8, 12, 9, 'x'); Ga.fill(13, 7, 16, 10, 'D')       # the first causeway and the fork island
Ga.fill(14, 3, 15, 6, 'x'); Ga.fill(13, 2, 16, 2, 'D')       # north spur to the crack
Ga.fill(17, 8, 22, 9, 'x'); Ga.fill(23, 5, 28, 12, 'D')      # east causeway and the chest platform
Ga.fill(8, 10, 9, 12, 'x'); Ga.fill(7, 13, 10, 15, 'D')      # south spur and its platform
Ga.fill(14, 0, 15, 1, 'C')
Ga.obj('chest', 26, 8, contents='compass', hidden=False)
Ga.objs('statue', [(24, 5), (28, 5), (24, 12), (28, 12)], variant='broken')
Ga.objs('pot', [(8, 14), (9, 14), (1, 6), (1, 11)])
Ga.objs('lamp', [(7, 1), (11, 1), (18, 1), (22, 1)])
Ga.objs('rubble', [(3, 8), (25, 10), (27, 7), (10, 15)])

# spring*: THE FORGOTTEN SPRING (secret). A natural cave behind the gallery's crack, uneven and unmirrored: a lobe in the
# north-east, a pinch, a notch on the east side, and a broad belly to the south-east; the pool is off-centre in the west
# and the crack opens low on the south wall, west of the belly, so the way in climbs up through the stalagmites.
Sp = Room('spring')
Sp.spans({2: (17, 22), 3: (13, 25), 4: (9, 26), 5: (6, 27), 6: (4, 27), 7: (2, 26), 8: (2, 21), 9: (3, 19),
          10: (3, 18), 11: (5, 20), 12: (7, 23), 13: (9, 25), 14: (11, 27), 15: (13, 26)})
Sp.fill(14, 16, 15, 16, 'C')
for x in range(7, 11):
    for y in range(6, 10):
        if not (8 <= x <= 9 and 7 <= y <= 8): Sp.at(x, y, 'W')
for x, y in ((14, 4), (21, 6), (12, 9), (17, 12), (21, 13), (24, 5), (4, 8)): Sp.at(x, y, 'B')
Sp.obj('spring', 8, 7, heal='full', once=True)
Sp.obj('chest', 25, 13, contents='acorns', amount=20, hidden=False)
Sp.obj('statue', 6, 10, variant='broken')
Sp.objs('bones', [(12, 14), (22, 5)])
# decor: the spring's own family is the crystal; they grow thickest round the pool and light the cave with it (no lamps here)
Sp.objs('crystal', [(6, 5), (2, 7), (20, 11)]); Sp.objs('crystal', [(11, 5), (3, 10), (26, 7)], variant='b')

# pit: THE GRAVEKEEPER'S PIT. A graveyard square round a mausoleum: the island (x 9-20, y 6-10) leaves a four-wide ring
# to run, headstones along it, the big chest at the south (hidden until the Gravekeeper falls). The island breaks line of
# sight for his thrown skulls. Doors: north (cistern), west (warden).
Pi = Room('pit')
Pi.fill(9, 6, 20, 10, 'B')
Pi.objs('statue', [(4, 3), (7, 3), (22, 3), (25, 3), (3, 13), (6, 13), (23, 13), (26, 13), (3, 6), (26, 10)], variant='grave')
Pi.objs('bones', [(5, 8), (24, 4), (12, 12), (18, 13), (24, 12), (10, 4)])
Pi.obj('bigchest', 14, 13, contents='bigkey', hidden=True)
Pi.objs('lamp', [(11, 1), (18, 1), (11, 10), (18, 10)])
Pi.objs('rubble', [(15, 4), (6, 10), (21, 12)])
Pi.mob('gravekeeper', 24, 8, wake='trial')

# warden: THE WARDEN'S HALL (big key). Two screens tall. A long nave (x 6-23) scalloped with staggered alcoves, each
# holding a warden; a gate passage from the pit's door (east, upper half); banners along the north wall; the great rune
# at the centre of the room where the Bone Knight wakes; the Warden's tomb at the far south end.
Wd = Room('warden')
Wd.clear()
Wd.fill(6, 2, 23, 32, 'D')
for y0 in (4, 10, 16, 22, 28): Wd.fill(3, y0, 5, y0 + 3, 'D')
for y0 in (13, 19, 25): Wd.fill(24, y0, 26, y0 + 3, 'D')
Wd.fill(24, 8, 28, 9, 'D')
Wd.fill(14, 14, 15, 19, 'u'); Wd.fill(12, 16, 17, 17, 'u')
Wd.fill(12, 29, 17, 30, 'B')
Wd.objs('statue', [(3, 5), (3, 11), (3, 17), (3, 23), (3, 29), (26, 14), (26, 20), (26, 26)], variant='warden')
Wd.objs('banner', [(9, 1), (12, 1), (17, 1), (20, 1)])
Wd.objs('torch', [(7, 1), (14, 1), (15, 1), (22, 1), (12, 30), (17, 30)])
Wd.objs('bones', [(10, 22), (19, 12), (11, 27), (20, 26), (14, 31)])

# ---------------------------------------------------------------- doors: carve the passage, name the door
doors = []
def door_v(upper, lower, state='open', x=14):
    ux, uy = origin(upper); uh = CH * CELLS[upper][3]
    y = uy + uh - 1
    d = {'id': upper + '-' + lower, 'rooms': [upper, lower], 'dir': 'v', 'x': ux + x, 'y': y, 'state': state}
    if state == 'secret':
        r.rect(ux + x, y, ux + x + 1, y + 2, 'C')
        d['crack'] = [ux + x + (1 if upper == 'spring' else 0), y + 2]
    else: r.rect(ux + x, y, ux + x + 1, y + 2, 'D')
    doors.append(d)
def door_h(left, right, state='open', y=8):
    lx, ly = origin(left)
    d = {'id': left + '-' + right, 'rooms': [left, right], 'dir': 'h', 'x': lx + CW - 1, 'y': ly + y, 'state': state}
    r.rect(lx + CW - 1, ly + y, lx + CW, ly + y + 1, 'D')
    doors.append(d)

door_v('hall', 'entry')
door_v('chapel', 'hall')
door_v('bells', 'armory', x=11)
door_h('hall', 'armory')
door_h('ossuary', 'hall', 'locked')            # small key 1, from the hall's trial
door_h('chapel', 'bells')
door_v('reliquary', 'ossuary', 'secret')       # the crack in the ossuary's north wall
door_v('landing', 'cistern')
door_h('vault', 'cistern', 'locked')           # small key 2, from the bell hall's chest
door_h('cistern', 'gallery')
door_v('cistern', 'pit')                       # open, but deep water stands in front of it until drained
door_h('warden', 'pit', 'bigkey')              # the big key, from the pit's big chest (the door is the warden's east wall)
door_v('spring', 'gallery', 'secret')          # the crack in the gallery's north wall

# stairs: the altar's stair down and the landing's stair up (their arrivals face each other)
a = Ch.abs(14, 3)
furniture.append(dict(kind='stairs_down', x=a[0], y=a[1], room='chapel', to='landing', arrive=LANDING_ARRIVE, hidden=True))

# B2's wall faces carry hanging moss: every face tile (a wall with floor, water or the drop under it) of the drowned rooms may take
# a strand, chosen by position so the pattern is fixed, never on a lamp, a door or the Warden's dressed hall.
taken = {(f['x'], f['y']) for f in furniture} | {(d['x'] + dx, d['y'] + dy) for d in doors for dx in range(2) for dy in range(3 if d['dir'] == 'v' else 2)}
for rid, share in (('landing', 3), ('cistern', 2), ('vault', 2), ('gallery', 2), ('spring', 3), ('pit', 2)):
    x0, y0 = origin(rid)
    for y in range(y0, y0 + CH - 1):
        for x in range(x0 + 1, x0 + CW - 1):
            if r.get(x, y) == 'B' and r.get(x, y + 1) in 'DWx~uO' and (x, y) not in taken and (x * 5 + y * 3 + (x // 4)) % 9 < share:
                furniture.append(dict(kind='vine', x=x, y=y, room=rid))

# ---------------------------------------------------------------- export
rooms = {}
for rid in CELLS:
    x0, y0 = origin(rid); rooms[rid] = [x0, y0, CW, CH * CELLS[rid][3]]
ex, ey = origin('entry')
START = {'x': ex + 15, 'y': ey + 11}
r.obj('rooms', **rooms)
r.obj('floors', **{rid: CELLS[rid][2] for rid in CELLS})
r.obj('names', **NAMES)
r.obj('doors', list=doors)
r.obj('furniture', list=furniture)
r.obj('spawns', list=spawns)
r.obj('start', **START)
r.obj('checkpoints', **{'1': {'x': START['x'], 'y': START['y']}, '2': {'x': LANDING_ARRIVE[0], 'y': LANDING_ARRIVE[1]}})
r.obj('trials', hall={'survive': 30, 'reward': 'key'}, pit={'boss': 'gravekeeper', 'reward': 'bigchest'},
      warden={'boss': 'bone_knight', 'reward': 'heart'})
r.obj('groups', ossuary={'plates': 2, 'reveals': 'chest'}, bells={'start': 'red raised, blue lowered; any orb flips both'}, chapel={'burn': 10, 'reveals': 'stairs_down'},
      cistern={'drains': 'tiles ~ of room cistern'})
r.obj('secrets', list=['reliquary-ossuary', 'spring-gallery'])
r.obj('progression', list=[
    'entry -> hall trial: small key 1', 'key 1 opens ossuary-hall', 'hall -> armory: Ember Lantern',
    'ossuary: push puzzle -> Map chest; secret reliquary (crack: roll or ember)', 'chapel: lantern lights 4 braziers -> stair down',
    'bells: pegs -> small key 2', 'B2 landing -> gallery: causeway -> Compass; secret spring (crack)',
    'key 2 opens vault-cistern: lever drains the cistern', 'cistern -> pit: Gravekeeper -> big key', 'big key opens warden-pit: Bone Knight'])

# ---------------------------------------------------------------- checks
if __name__ == '__main__':
    import crypt_check
    ok = crypt_check.run(r, rooms, doors, furniture, spawns, START, ROOT, report)
    sys.exit(0 if ok else 1)
