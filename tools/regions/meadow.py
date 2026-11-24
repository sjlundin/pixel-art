"""Region 1: CASTLE LUMEN, THE OUTER WARD and WILLOW MEADOWS.

The starting region. Castle Lumen fills the north on its rock shelf, sealed behind the Great Gate
(getting in is the endgame). The Outer Ward at its foot is the hub: keepers, shops, notice board,
and the safe ground every run leaves from and returns to. South of the town wall the King's Road
runs down to Kingshill, the stone ring where the first quest waits, and a ring road loops around
the hill to the fallen oak in the west and the reed bridge in the east.

Method: the meadows are CARVED OUT OF FOREST, not scattered on top of grass. Rooms are cut with
blobs, corridors with paths, and everything left over stays woodland. That is what makes a Zelda
overworld read: enclosed rooms of twenty to forty tiles joined by openings of eight to eleven,
never open field.

Reading the map, north to south:
  spires -> keep -> curtain wall -> cliff and the Grand Stair -> the Ward -> town wall
  -> the King's Road -> Gate Green -> Kingshill -> the ring road, west and east

Run:  python tools/regions/meadow.py [--scale 4]
"""
import os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from mapkit import Region, report, BIG, PROP_COL, h2

W, H = 176, 100
AX = 88                             # the world's axis: spires, gate, stair, plaza, road, Kingshill
WALL_Y = 18                         # curtain wall base row
CLIFF0, CLIFF1 = 19, 22             # the cliff face under the castle
WARD_Y0, WARD_Y1 = 23, 42           # the Outer Ward; the town wall is WARD_Y1
WARD_X0, WARD_X1 = 58, 118
ST0, ST1 = 84, 92                   # the Grand Stair
HX, HY = AX, 74                     # Kingshill
FX = 124                            # the falls, just east of the castle wall

BIG.update({'house': (2, 2), 'anvil': (1, 1), 'bench': (1, 1), 'sack': (1, 1), 'castle_wall': (1, 3), 'castle_tower': (2, 5), 'castle_gate': (5, 6), 'castle_keep': (10, 9),
            'castle_spire': (2, 7), 'castle_bastion': (3, 4), 'waterfall': (1, 2), 'town_gate': (3, 2),
            'hero_hall': (2, 2), 'smithy': (2, 2), 'tavern': (2, 2), 'apothecary': (2, 2), 'library': (2, 2),
            'shrine': (2, 2), 'market_stall': (2, 2), 'windmill': (2, 3), 'barn': (2, 2), 'board': (1, 1),
            'oak': (2, 2), 'willow': (2, 2), 'blossom': (2, 2), 'pine': (2, 2), 'runegate': (1, 1)})
PROP_COL.update({'house': (228, 59, 68), 'anvil': (90, 105, 136), 'bench': (184, 111, 80),
                 'sack': (245, 203, 160), 'castle_wall': (192, 203, 220), 'castle_tower': (170, 185, 210), 'castle_gate': (255, 255, 255),
                 'castle_keep': (150, 168, 196), 'castle_spire': (0, 153, 219), 'castle_bastion': (170, 185, 210),
                 'waterfall': (44, 232, 245), 'town_gate': (184, 111, 80), 'hero_hall': (99, 199, 77),
                 'smithy': (90, 105, 136), 'tavern': (228, 59, 68), 'apothecary': (181, 80, 136),
                 'library': (0, 153, 219), 'shrine': (44, 232, 245), 'market_stall': (254, 174, 52),
                 'windmill': (245, 203, 160), 'barn': (162, 38, 51), 'board': (184, 111, 80),
                 'duck': (255, 255, 255), 'runegate': (44, 232, 245), 'pine': (20, 50, 38)})

r = Region('meadow', 'WILLOW MEADOWS', W, H, 'F')       # everything starts as woodland

# ================================================================ 1. CASTLE LUMEN
r.rect(0, 0, W - 1, CLIFF1, 'X')                        # the northern shelf
r.rect(0, 0, W - 1, 10, '#')                            # mountains beyond it, in shadow
CASTLE = [(78, 3, 98, 16),                              # the keep block
          (66, 10, 110, WALL_Y),                        # the main range
          (60, 13, 65, WALL_Y), (111, 13, 116, WALL_Y),  # wings, stepped back
          (57, 15, 62, CLIFF0), (114, 15, 119, CLIFF0),  # corner bastions, out over the cliff
          (84, WALL_Y, 92, CLIFF0)]                     # the barbican, over the stair head
for x0, y0, x1, y1 in CASTLE:
    r.rect(x0, y0, x1, y1, 'M')
# the Grand Stair, cut through the cliff on the axis, with a wide apron at its foot
r.rect(ST0, CLIFF0, ST1, CLIFF1 + 1, 'S')
r.rect(ST0 - 3, CLIFF1, ST1 + 3, CLIFF1 + 1, 'S')
# ragged cliff foot: woodland reaches up into the rock either side of the town
for cx, cy, rx, ry, sd in ((18, 24, 14, 5, 1), (42, 25, 10, 4, 2), (140, 24, 12, 5, 3), (164, 25, 10, 4, 4)):
    r.blob(cx, cy, rx, ry, 'F', seed=sd, wobble=0.35, only='X')
# the curtain wall, its towers, the sealed Great Gate, and the keep rising behind
TOWERS = (64, 76, 100, 112)
for x in range(60, 117):
    if abs(x - AX) > 2 and all(abs(x - t) > 1 for t in TOWERS):
        r.prop(x, WALL_Y, 'castle_wall')
for x in TOWERS:
    r.prop(x, WALL_Y, 'castle_tower')
r.prop(60, CLIFF0, 'castle_bastion'); r.prop(116, CLIFF0, 'castle_bastion')
r.prop(AX, CLIFF0, 'castle_gate')                       # the Great Gate, sealed until the endgame
r.prop(AX, WALL_Y - 2, 'castle_keep')                   # the keep, standing behind the wall
for dx, dy in ((-20, -5), (20, -5), (-9, -7), (9, -7)):
    r.prop(AX + dx, WALL_Y + dy, 'castle_spire')        # spires, further back and higher again
# the castle's spring spills off the shelf east of the wall and becomes the river
r.rect(FX, CLIFF0 - 1, FX + 2, CLIFF1, 'w')
r.prop(FX, CLIFF1, 'waterfall'); r.prop(FX + 2, CLIFF1, 'waterfall')
r.blob(FX + 1, CLIFF1 + 3, 7, 4, '~', seed=5, wobble=0.3)
r.blob(FX + 1, CLIFF1 + 3, 5, 2, 'w', seed=6, wobble=0.25)
r.obj('great_gate', x=AX, y=CLIFF0 + 1, seal='THE GREAT GATE OF CASTLE LUMEN IS SEALED')

# ================================================================ 2. THE OUTER WARD (hub)
r.rect(WARD_X0, WARD_Y0, WARD_X1, WARD_Y1, 'c')
r.border(WARD_X0, WARD_Y0, WARD_X1, WARD_Y1, 'M')       # town wall
r.rect(WARD_X0, WARD_Y0, WARD_X1, WARD_Y0, 'c')         # ... open to the north, the cliff walls it
r.rect(AX - 2, WARD_Y1, AX + 2, WARD_Y1, 'p')           # the south gate stands open
r.prop(AX, WARD_Y1, 'town_gate')
r.rect(AX - 2, WARD_Y0, AX + 2, WARD_Y1, 'q')           # the main avenue, flagstone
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
r.prop(70, 25, 'anvil'); r.prop(104, 25, 'bench'); r.prop(82, 25, 'bench')
r.obj('ward', x0=WARD_X0, y0=WARD_Y0 - 4, x1=WARD_X1, y1=WARD_Y1, safe=True)
r.obj('home', x=AX, y=31)
r.obj('start', x=AX, y=WARD_Y1 + 3)

# ================================================================ 3. WILLOW MEADOWS: the rooms
ROOMS = {
    'green':   (AX, 50, 26, 7, 11),      # Gate Green, the formal approach
    'farm':    (38, 58, 23, 14, 12),
    'orchard': (126, 55, 20, 12, 13),
    'hill':    (HX, HY, 24, 14, 14),     # Kingshill, the arena
    'pond':    (32, 87, 20, 10, 15),
    'spring':  (17, 62, 9, 7, 16),
    'ford':    (154, 71, 13, 10, 17),
    'hollow':  (148, 92, 12, 6, 18),     # the vault hollow
}
for cx, cy, rx, ry, sd in ROOMS.values():
    r.blob(cx, cy, rx, ry, 'G', seed=sd, wobble=0.2)
CORRIDORS = [
    ([(AX, WARD_Y1 + 1), (AX, 50)], 11),                      # town gate -> Gate Green
    ([(64, 50), (54, 54)], 10),                               # green -> farm
    ([(112, 50), (120, 52)], 10),                             # green -> orchard
    ([(AX, 54), (AX, 63)], 11),                               # green -> Kingshill
    ([(34, 70), (32, 78)], 9),                                # farm -> pond
    ([(66, 78), (54, 83), (46, 86)], 9),                      # Kingshill -> pond
    ([(110, 78), (128, 80), (144, 74)], 9),                   # Kingshill -> ford
    ([(138, 62), (148, 64)], 9),                              # orchard -> ford
    ([(154, 80), (148, 87)], 7),                              # ford -> vault hollow
    ([(22, 60), (18, 62)], 6),                                # farm -> the fairy spring
    ([(16, 85), (9, 82)], 7),                                 # pond -> the fallen oak (west gate)
    ([(165, 70), (171, 71)], 7),                              # ford -> the reed bridge (east gate)
]
for pts, wd in CORRIDORS:
    r.path(pts, wd, 'G', wobble=0.35, seed=len(pts) * 7)

# ---------------------------------------------------------------- water
RIVER = [(FX + 1, CLIFF1 + 5), (132, 33), (144, 42), (153, 52), (158, 63), (154, 71), (159, 82), (168, 90), (W, 94)]
r.path(RIVER, 6, '~', wobble=0.5, seed=21)
r.path(RIVER, 4, 'w', wobble=0.5, seed=21)
BROOK = [(148, 78), (120, 87), (94, 91), (66, 90), (46, 88), (34, 87)]
r.path(BROOK, 4, '~', wobble=0.45, seed=22)
r.path(BROOK, 2, 'w', wobble=0.45, seed=22)
r.blob(32, 88, 14, 7, '~', seed=23, wobble=0.25)
r.blob(32, 88, 11, 5, 'w', seed=24, wobble=0.22)
r.rect(148, 70, 160, 74, '=')                              # the ford's bridge, on the ring road
r.rect(144, 60, 156, 64, '=')                              # the plank crossing above the ford

# ---------------------------------------------------------------- roads
ROADS = [
    ([(AX, WARD_Y1 + 1), (AX, 60)], 4),                            # the King's Road, due south
    ([(64, 50), (54, 50), (54, 56), (44, 56)], 3),                 # west to the farm
    ([(112, 50), (122, 50), (122, 55), (130, 55)], 3),             # east to the orchard
    ([(34, 68), (34, 84)], 3),                                     # the farm lane to the pond
    ([(66, 78), (66, 86), (20, 86), (20, 82), (10, 82)], 3),       # the ring road, west arm
    ([(110, 78), (130, 78), (130, 72), (170, 72)], 3),             # the ring road, east arm
    ([(138, 62), (148, 62), (148, 66)], 3),                        # the orchard's plank crossing
    ([(152, 78), (152, 88), (148, 88)], 3),                        # down to the vault hollow
]
for pts, wd in ROADS:
    r.path(pts, wd, 'p')

# ================================================================ 4. KINGSHILL
r.blob(HX, HY, 22, 13, ',', seed=41, wobble=0.14)
r.blob(HX, HY, 18, 10, 'R', seed=42, wobble=0.1)           # the bare crown of the hill
r.blob(HX, HY, 14, 8, ',', seed=43, wobble=0.08)
r.path([(HX - 23, HY), (HX + 23, HY)], 3, 'p', seed=44)
r.path([(HX, HY - 15), (HX, HY + 15)], 3, 'p', seed=45)
r.ring(HX, HY, 17, 9.5, 'menhir', n=22, skip=(0, 5, 6, 11, 16, 17))
r.ring(HX, HY, 25, 14.5, 'oak', n=26, skip=(0, 1, 6, 12, 13, 19))   # the hill's tree crown
r.prop(HX - 6, HY - 5, 'oak'); r.prop(HX + 6, HY + 5, 'oak')
r.prop(HX, HY - 1, 'waystone')
r.obj('waystone', x=HX, y=HY - 1)
r.obj('arena', x=HX, y=HY, rx=22, ry=13, boss='king_shroomp')

# ================================================================ 5. the farm
for i, (x0, y0, x1, y1) in enumerate([(25, 49, 34, 54), (40, 50, 49, 55), (26, 61, 34, 66),
                                      (41, 62, 50, 67), (45, 56, 52, 60), (28, 56, 34, 59)]):
    r.rect(x0, y0, x1, y1, 'f' if i % 2 == 0 else 'd')
    r.border(x0 - 1, y0 - 1, x1 + 1, y1 + 1, 'h')
r.rect(36, 48, 39, 69, 'p'); r.rect(24, 56, 45, 59, 'p')   # the farm track, a cross
r.prop(55, 64, 'windmill')
r.prop(30, 69, 'barn')
for x, y in ((53, 68), (57, 70), (26, 72)):
    r.prop(x, y, 'haystack')
r.prop(34, 72, 'cart')
r.prop(43, 60, 'beacon')
r.prop(44, 70, 'chest')   # the farm's chest spot, on the south lane below the pumpkin patch

# ================================================================ 6. the orchard
r.blob(126, 55, 18, 10, 'o', seed=51, wobble=0.18, only='G')
r.rows_of(110, 46, 144, 64, 'blossom', dx=5, dy=4, jitter=1, seed=52, on='o')
# The chest tile stays clear of the blossom rows: a tree's solid foot on it kept the lid shut.
r.props = [p for p in r.props if not (p[2] == 'blossom' and (p[0], p[1]) == (126, 58))]
r.prop(126, 58, 'chest')
r.obj('chest', x=126, y=58)
# Each run at most one of these spots holds a chest, and sometimes neither does (world.js rolls it).
r.obj('treasure', spots=[[44, 70], [126, 58]], note='ONE CHEST PER RUN AT MOST, SOMETIMES NONE')
r.prop(132, 50, 'beacon')
r.speckle(108, 44, 146, 66, ',', 0.05, seed=53, on='oG')

# ================================================================ 7. pond, spring, ford, hollow
r.scatter(14, 77, 50, 96, 'willow', 0.6, seed=61, on='G', spacing=4)
for x, y in ((28, 84), (37, 90), (24, 89)):
    r.prop(x, y, 'duck')
r.prop(26, 80, 'beacon')
r.blob(17, 62, 6, 5, ',', seed=62, wobble=0.3, only='G')
r.ring(17, 62, 6, 5, 'rock', n=11, skip=(3, 4))
r.prop(17, 62, 'fountain')
r.obj('spring', x=17, y=64, note='THE FAIRY SPRING')
r.speckle(146, 64, 166, 80, 's', 0.5, seed=63, on='G')     # the ford's sandy banks
r.prop(160, 76, 'campfire')
r.obj('camp', x=160, y=76, name='THE FORD CAMP')
r.blob(148, 92, 9, 4, 'R', seed=64, wobble=0.2, only='G')
r.ring(148, 92, 9, 4, 'rock', n=14, skip=(11,))
r.prop(148, 92, 'vault'); r.prop(148, 88, 'runegate')
r.obj('vault', x=148, y=92, gate=[148, 88])
r.obj('beacons', at=[[43, 60], [132, 50], [26, 80]])

# ================================================================ 8. the gates out of the region
r.prop(9, 82, 'gate'); r.prop(171, 72, 'gate')
r.obj('gate_west', x=9, y=82, to='woods', name='THE FALLEN OAK')
r.obj('gate_east', x=171, y=72, to='marsh', name='THE REED BRIDGE')
r.prop(AX - 6, 56, 'sign'); r.prop(66, 80, 'sign'); r.prop(110, 80, 'sign')

# ================================================================ 9. detail pass
r.fringe('oak', chance=0.85, spacing=2, seed=71, depth=2)
r.fringe('pine', chance=0.5, spacing=3, seed=72, depth=1)
r.scatter(12, 24, 168, 94, 'bush', 0.2, seed=73, on='G,', spacing=3)
r.scatter(12, 24, 168, 94, 'rock', 0.1, seed=74, on='G,R', spacing=4)
r.speckle(12, 24, 168, 94, ',', 0.025, seed=75, on='G')
r.speckle(12, 24, 168, 94, "'", 0.03, seed=76, on='G')

# ================================================================ 10. composed art pass
# Narrow the northern shelf into a stepped headland; preserve solid terrain around the sealed keep.
for yy in range(0,CLIFF1+1):
    radius=22+yy+int(3*__import__('math').sin(yy*.43))
    for xx in range(W):
        if abs(xx-AX)>radius and r.get(xx,yy) in 'X#': r.set(xx,yy,'F')
        if yy<7 and r.get(xx,yy) in 'X#M':r.set(xx,yy,'F')
        elif r.get(xx,yy)=='#':r.set(xx,yy,'F')
# Cloisters connect the previously isolated spires and keep into a castle ensemble.
r.prop(74,16,'cloister');r.prop(102,16,'cloister')
BIG['cloister']=(8,4);PROP_COL['cloister']=(147,162,138)
# The keep and its wings are one overlapping architectural composition, with their base behind the wall.
r.props=[p for p in r.props if p[2] not in ('castle_keep','castle_spire','cloister')]
r.prop(AX,17,'palace');BIG['palace']=(26,11);PROP_COL['palace']=(147,162,138)
for xx,yy in ((62,12),(68,8),(108,8),(115,12),(73,3),(104,3)):
    r.prop(xx,yy,'blossom')
# Garden courts occupy the open flanks of the keep, rather than a blank shelf.
for xx in (65,107):
    r.rect(xx-4,14,xx+4,16,'q')
    r.rect(xx-3,14,xx+3,14,'h')
    r.prop(xx,16,'fountain')
# Courtyard lawns break up the grey town square while preserving the axial streets.
for xx,yy,rx,ry in ((65,29,5,3),(111,29,5,3),(73,37,6,2),(103,37,6,2)):
    r.blob(xx,yy,rx,ry,'G',seed=xx,wobble=.12,only='c')
    r.prop(xx-2,yy,'blossom');r.prop(xx+2,yy,'flowers')
# Boundary trees are now larger canopy stamps, so thin the old fringe to leave readable silhouettes.
r.props=[p for p in r.props if not (p[2] in ('oak','pine') and r.get(p[0],p[1])=='F' and h2(p[0],p[1],91)<.85)]
# Roads should never paint over a river. Reconcile road/river intersections into deliberate decks.
# Source roads are narrowed visually, but all existing walkable connections remain.
for yy in range(44,H):
    for xx in range(W):
        if r.get(xx,yy)=='p':r.set(xx,yy,'G')
# Individually shaped footpaths, with grass shoulders left wide for circling enemies.
for pts,wd in (
    ([(88,43),(88,50),(86,56),(88,63),(88,68)],2),
    ([(65,49),(60,51),(54,56),(39,58)],2),
    ([(111,50),(119,52),(128,55)],2),
    ([(38,48),(38,60),(34,69),(34,81),(30,84)],2),
    ([(10,82),(19,82),(23,85),(43,85),(55,81),(65,77)],2),
    ([(66,75),(74,73),(79,73)],2),
    ([(96,73),(104,75),(111,77),(127,77),(135,73),(148,72),(169,72)],2),
    ([(88,80),(88,86)],2),
    ([(136,61),(146,62),(150,64)],2),
    ([(155,78),(152,82),(149,88)],2),
):r.path(pts,wd,'p',only='G,oRp')
# The crossing is a stone-ring clearing with a quiet centre, not a giant cross of dirt.
r.blob(HX,HY,11,6,'G',seed=205,wobble=.10,only=',RpG')
for xx,yy in ((HX-10,HY),(HX+10,HY),(HX,HY-7),(HX,HY+7)):
    r.prop(xx,yy,'flowers')
for yy in range(44,H-1):
    for xx in range(1,W-1):
        if r.get(xx,yy)=='p':
            if any(r.get(xx+dx,yy+dy) in 'w~' for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):
                # Only actual river crossings receive planks, not the whole shore road.
                if 144<=xx<=163 and 59<=yy<=76:r.set(xx,yy,'=')
# Planted borders and riparian detail follow land/water edges rather than uniform random dots.
for xx,yy in r.edge_of('G','w~'):
    if h2(xx,yy,97)<.50:r.prop(xx,yy,'reed')
for yy in range(24,H,3):
    for xx in range(5,W-5,3):
        ch=r.get(xx,yy)
        if ch=='~' and h2(xx,yy,98)<.14:r.prop(xx,yy,'lily')
        if ch=='o' and h2(xx,yy,99)<.38:r.prop(xx,yy,'petals')
        if ch=='G' and any(r.get(xx+dx,yy+dy)=='F' for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))) and h2(xx,yy,100)<.33:r.prop(xx,yy,'fern')
for xx,yy in ((65,28),(109,28),(70,35),(105,35),(58,65),(29,70),(43,67),(54,63),(114,61)):
    r.prop(xx,yy,'flowers')
for xx in (43,45,47):r.prop(xx,65,'pumpkin')
for nm in ('reed','lily','petals','flowers','fern','pumpkin'):PROP_COL[nm]=(141,189,102)
# The market keeper stands two tiles in front: leave that approach inside the town wall.
r.props=[(x,38,n) if n=='market_stall' and y==40 else (x,y,n) for x,y,n in r.props]

# ================================================================ 11. arrival and exploration composition
# A connected, gently curving fork makes the first choice visible from the gate.
for pts,wd in (([(64,50),(74,49),(82,48),(88,48),(98,49),(111,50)],3),
               ([(39,58),(48,58),(55,61),(55,66)],2),
               ([(88,63),(88,68)],3)):
    r.path(pts,wd,'p',only='G,opR')
# A broad forecourt and low garden beds frame the gate without narrowing the combat shoulders.
r.blob(88,45,7,3,'q',seed=301,wobble=.08,only='Gp,')
for x in (78,98):
    r.blob(x,45,5,2,',',seed=x,wobble=.18,only='G')
    for dx in (-3,-1,1,3):r.prop(x+dx,45,'flowers')
    r.prop(x,44,'blossom');r.prop(x,47,'bench')
for x,y in ((83,44),(93,44),(73,49),(103,50)):
    r.prop(x,y,'lamp')
# The green now has an off-axis picnic grove and a small reflecting pool.
r.blob(104,54,6,3,'~',seed=302,wobble=.15,only='G,')
r.blob(104,54,4,2,'w',seed=303,wobble=.12,only='~')
for x,y,n in ((100,56,'reed'),(108,54,'reed'),(104,53,'lily'),(97,54,'bench'),
              (69,54,'oak'),(73,55,'cart'),(72,53,'flowers'),(76,55,'flowers')):r.prop(x,y,n)
# Break the hub's empty paving into planted commons and a lived-in market lane.
for x0,y0,x1,y1 in ((60,34,66,36),(110,34,116,36),(78,25,81,29),(95,27,98,30)):
    for yy in range(y0,y1+1):
        for xx in range(x0,x1+1):
            if r.get(xx,yy)=='c':r.set(xx,yy,'G')
    r.prop(x0+1,y1,'flowers')
for x,y,n in ((63,35,'bench'),(113,35,'bench'),(64,39,'barrel'),(68,39,'sack'),
              (64,38,'pumpkin'),(68,38,'pumpkin'),(79,29,'flowers'),(97,29,'flowers')):r.prop(x,y,n)
# Landmark bases get authored aprons; nearby clutter cannot overlap the windmill or gate opening.
r.blob(55,65,5,3,'p',seed=304,wobble=.12,only='G,p')
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('rock','bush','oak','pine') and
         ((abs(x-55)<=4 and 58<=y<=66) or (abs(x-88)<=4 and 40<=y<=47)))]
# Low remains and flowers define the ring's perimeter, preserving the open boss floor.
for x,y in ((74,67),(102,69),(77,81),(99,81)):
    r.prop(x,y,'menhir');r.prop(x+1,y,'flowers');r.prop(x-1,y+1,'fern')
# Small story clusters reward the side routes instead of uniform detail scattering.
for x,y,n in ((52,67,'sack'),(53,67,'barrel'),(57,66,'cart'),(29,78,'bench'),
              (30,79,'flowers'),(123,59,'cart'),(124,59,'sack'),(128,60,'petals'),
              (161,78,'bench'),(162,78,'barrel'),(146,94,'menhir'),(150,94,'menhir')):r.prop(x,y,n)
BIG.update({'town_gate':(9,7),'windmill':(9,10),'fountain':(5,5),'waystone':(4,6),'gate':(6,6)})

# ================================================================ 12. crossings and ancient landmarks
# Main bridge has five clear travel rows between its full-length parapets.
r.rect(147,69,161,75,'=')
r.prop(154,69,'stone_rail');r.prop(154,75,'stone_rail')
# Orchard footbridge retains three clear rows, with timber guardrails.
r.rect(144,60,156,64,'=')
r.prop(150,60,'timber_rail');r.prop(150,64,'timber_rail')
# Clear the landings and connect them to the existing broad grass corridors.
r.path([(141,72),(146,72)],5,'p',only='Gs,p')
r.path([(162,72),(168,72)],5,'p',only='Gs,p')
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('rock','bush','oak','blossom','pine','reed') and
         ((145<=x<=163 and 69<=y<=75) or (143<=x<=157 and 60<=y<=64)))]
# Relieve the hill's geometric inner ring: clumps of weathered stones sit at the perimeter.
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('oak','rock','bush') and ((x-HX)/13)**2+((y-HY)/7)**2<1)]
# The approach to the vault is framed by masonry with three open tiles beneath its arch.
# Permanent side footings are terrain; the central barrier remains the gameplay runegate.
r.rect(146,87,146,88,'R');r.rect(150,87,150,88,'R')
r.prop(146,88,'vault_pier');r.prop(150,88,'vault_pier')
for x,y,n in ((142,90,'fern'),(153,90,'fern'),(144,93,'flowers'),(152,94,'flowers'),
              (144,68,'lamp'),(164,68,'lamp'),(143,65,'reed'),(158,64,'reed')):r.prop(x,y,n)
BIG.update({'stone_rail':(15,2),'timber_rail':(13,2),'menhir':(2,3),'runegate':(6,7),'vault_pier':(1,1)})
PROP_COL.update({'stone_rail':(147,162,138),'timber_rail':(184,111,80),'vault_pier':(103,121,111)})

# ================================================================ 13. gameplay-scale approach corrections
# Pull the wooded edge back from the mill door: the hero must remain visible in the yard.
r.blob(55,67,7,5,'G',seed=410,wobble=.18,only='FG,')
r.blob(55,65,5,3,'p',seed=411,wobble=.12,only='Gp,')
r.path([(53,66),(50,69),(42,69),(35,69)],3,'p',only='Gp,')
r.props=[(x,y,n) for x,y,n in r.props if not (n in ('oak','pine','bush','rock','blossom') and 49<=x<=61 and 63<=y<=71)]
for x,y,n in ((59,70,'haystack'),(60,69,'barrel'),(50,71,'flowers'),(48,69,'fern')):r.prop(x,y,n)
# Flagstones run continuously through the gate opening.
r.rect(86,39,90,44,'q')
BIG['shrine']=(5,6)

# ================================================================ 14. THE MAPLE GARDEN
# A new authored town plan: pond crossing, contemplative west court, east tea garden.
# Replace the old Ward composition in full so old crates and roofs cannot accumulate.
r.props=[(x,y,n) for x,y,n in r.props if not (WARD_X0<x<WARD_X1 and WARD_Y0<=y<WARD_Y1)]
r.rect(59,23,117,41,'G')
r.rect(86,23,90,26,'q')
r.path([(88,25),(88,37),(88,42)],3,'q')
r.path([(64,38),(72,38),(76,34),(88,34),(97,32),(113,32)],2,'p')
r.path([(70,27),(70,33),(76,34)],2,'p')
r.path([(99,28),(99,37),(110,38)],2,'p')
r.path([(110,28),(113,28),(113,39)],2,'p')
# Pale raked gravel surrounds three mossy rocks; no repeated street grid.
r.blob(73,30,5,4,'s',seed=510,wobble=.15,only='Gp')
for x,y in ((70,31),(73,29),(75,32)):r.prop(x,y,'zen_stone')
r.prop(72,27,'shrine')
r.prop(72,33,'zen_torii')
r.prop(70,33,'zen_foot');r.prop(74,33,'zen_foot')
# Crescent pond with a narrow neck crossed by a red bridge.
r.blob(83,28,6,3,'~',seed=511,wobble=.12,only='Gp')
r.blob(81,32,3,4,'~',seed=512,wobble=.10,only='Gp~')
r.blob(83,28,4,2,'w',seed=513,wobble=.1,only='~')
r.rect(78,32,84,34,'=')
r.prop(81,34,'zen_bridge_deck')
r.prop(81,31,'zen_bridge_rail');r.prop(81,35,'zen_bridge_rail')
r.rect(77,32,77,34,'p');r.rect(85,32,85,34,'p')
for x,y in ((80,27),(84,29),(81,30),(80,36)):r.prop(x,y,'zen_koi')
for x,y in ((78,28),(86,27),(82,36)):r.prop(x,y,'lily')
for x,y in ((77,30),(85,30),(79,36)):r.prop(x,y,'reed')
# Every service has a different silhouette and an open approach.
for x,y,n in ((65,36,'smithy'),(66,25,'hero_hall'),(101,27,'library'),
              (106,37,'tavern'),(113,26,'apothecary'),(114,37,'market_stall'),(93,26,'board')):
    r.prop(x,y,n)
    r.path([(x,y+1),(x,y+3)],2,'p',only='Gp')
r.path([(65,38),(65,28),(70,28)],2,'p',only='Gp')
r.path([(94,28),(102,28),(102,32)],2,'p',only='Gp')
# Pruned pines, maple and cherry clumps frame views instead of obscuring destinations.
for x,y,n in ((60,28,'zen_pine'),(76,25,'zen_cherry'),(92,29,'zen_maple'),
              (96,37,'zen_cherry'),(61,40,'zen_maple'),(73,40,'zen_pine'),
              (102,40,'zen_maple'),(116,33,'zen_cherry'),(108,25,'zen_pine')):r.prop(x,y,n)
for x,y in ((60,32),(61,34),(115,24),(116,25),(96,24)):r.prop(x,y,'zen_bamboo')
for x,y in ((76,32),(86,32),(90,38),(98,30),(104,32),(69,34),(111,39)):
    r.prop(x,y,'zen_lantern')
for x,y in ((93,36),(109,35),(75,37)):r.prop(x,y,'bench')
for x,y in ((90,29),(93,30),(95,38),(97,38),(74,25),(75,26),(102,39),(104,40)):
    r.prop(x,y,'petals')
for x,y in ((94,36),(109,36),(68,39),(112,24)):r.prop(x,y,'flowers')
r.prop(64,37,'anvil');r.prop(115,38,'pumpkin')
# Tea garden water basin and bamboo alcove.
r.blob(110,34,2,1,'~',seed=514,wobble=.1,only='G')
r.prop(111,34,'lily');r.prop(112,35,'zen_stone')
r.obj('home',x=88,y=35)
r.prop(88,30,'fountain')  # Town square: Morrel and recruited companions gather here.
# One clear garden circuit, with short branches to the service doors.
# Grass stays walkable on both sides; there is no narrow collision corridor.
for yy in range(23,42):
    for xx in range(59,118):
        if r.get(xx,yy)=='p':r.set(xx,yy,'G')
for pts in (
    [(66,27),(66,33),(69,36),(72,36),(76,33),(77,33)],
    [(65,38),(69,38),(72,36)],
    [(72,29),(72,33),(72,36)],
    [(85,33),(88,33),(96,33),(101,31),(113,31),(113,39)],
    [(93,28),(96,28),(96,33)],
    [(101,29),(101,31)],[(113,28),(113,31)],
    [(96,33),(99,36),(99,39),(113,39)],
    [(106,39),(106,40)],[(114,39),(113,39)],
):r.path(pts,1,'p',only='G')
r.set(77,33,'p');r.set(85,33,'p')
# Seven service symbols sit beside the keepers, outside their direct approaches.
services={'hero_hall':'heroes','smithy':'forge','tavern':'tea','apothecary':'herbs',
          'library':'spells','shrine':'blessings','market_stall':'market'}
for x,y,n in list(r.props):
    if n in services:
        symbol='zen_sign_'+services[n]
        r.prop(x+2,y+2,symbol);BIG[symbol]=(1,2);PROP_COL[symbol]=(207,178,124)
for n,sz in {'zen_foot':(1,1),'zen_torii':(6,5),'zen_bridge_deck':(7,3),'zen_bridge_rail':(7,2),
             'zen_pine':(4,4),'zen_cherry':(4,4),'zen_maple':(4,4),'zen_bamboo':(2,3),
             'zen_stone':(2,2),'zen_lantern':(1,2),'zen_koi':(1,1)}.items():
    BIG[n]=sz;PROP_COL[n]=(184,111,80)

# ================================================================ 15. coherent meadow roads
# Author the final road surface once all clearings and landmark yards are in place.
# Constant-width segments avoid the round brush's bumps at every sampled tile.
def road(points, width=3, only="G,'opRs"):
    import math
    radius = width / 2
    for (ax, ay), (bx, by) in zip(points, points[1:]):
        dx, dy = bx-ax, by-ay
        length2 = dx*dx+dy*dy
        for y in range(math.floor(min(ay,by)-radius), math.ceil(max(ay,by)+radius)+1):
            for x in range(math.floor(min(ax,bx)-radius), math.ceil(max(ax,bx)+radius)+1):
                t = max(0, min(1, ((x-ax)*dx+(y-ay)*dy)/length2)) if length2 else 0
                if (x-ax-t*dx)**2+(y-ay-t*dy)**2 <= radius*radius and r.get(x,y) in only:
                    r.set(x,y,'p')

for y in range(44,H):
    for x in range(W):
        if r.get(x,y)=='p':r.set(x,y,'G')
# The weathered stones define Kingshill; the old bare-rock band read as a second road.
for y in range(HY-13,HY+14):
    for x in range(HX-22,HX+23):
        if r.get(x,y)=='R':r.set(x,y,',')

MEADOW_ROADS = (
    [(88,45),(88,67)],                                      # straight King's Road
    [(38,58),(52,58),(64,50),(88,50),(113,50),(128,55)],      # one arrival fork
    [(38,49),(38,62),(34,70),(34,81)],                      # farm spine
    [(25,58),(38,58)],                                     # field access
    [(52,58),(55,62),(55,66),(49,69),(35,69)],              # mill loop
    [(10,82),(20,82),(25,81),(35,81),(46,83),(56,80),(66,76),(76,73)],
    [(100,73),(111,77),(127,77),(137,72),(147,72)],          # hill to stone bridge
    [(161,72),(169,72)],
    [(128,55),(136,59),(141,62),(144,62)],                  # orchard to footbridge
    [(156,72),(155,78),(152,82),(148,86),(148,90)],          # vault approach, west bank
)
for points in MEADOW_ROADS:road(points)
# Small, regular aprons meet the broad bridge decks without oversized dirt blobs.
r.rect(145,70,146,74,'p');r.rect(162,70,163,74,'p')
for y in range(44,49):
    for x in range(80,97):
        if r.get(x,y)=='q':r.set(x,y,'G')
r.rect(84,44,92,46,'q')
r.rect(86,42,90,43,'q')
road([(88,46),(88,50)])
# Keep minor clutter off the road itself; landmarks and their collision stay authored.
r.props=[(x,y,n) for x,y,n in r.props if not (r.get(x,y)=='p' and y>=44 and
         n in ('rock','bush','flowers','fern','petals','reed','pumpkin'))]

# ================================================================ 15. Windmill Farm asset pass
# Hand-placed activity clusters stay at field edges; no new farming interactions.
r.props=[(x,y,n) for x,y,n in r.props if not (19<=x<=62 and 45<=y<=74 and
         n in ('haystack','cart','sack','barrel','pumpkin'))]
farm_placements=[
    (45,49,'granary'), (29,48,'drying_shed'),
    (52,67,'flour_bench'), (58,66,'grain_wagon'), (58,68,'hayrick'),
    (59,63,'grindstone'), (51,63,'tool_rack'), (52,61,'yard_lantern'),
    (25,69,'henhouse'), (24,71,'dovecote'), (27,71,'hen'),
    (29,71,'rooster'), (32,72,'cat'), (23,70,'supplies__feed_pan'), (33,71,'cider_press'),
    (32,68,'supplies__milk_churn'), (27,69,'supplies__egg_basket'),
    (34,67,'tool_rack'), (34,69,'supplies__bucket'),
    (24,54,'beehive'), (22,54,'beehive'), (23,55,'supplies__honey_pot'),
    (34,53,'scarecrow'), (47,66,'scarecrow'),
    (40,64,'water_pump'), (40,66,'supplies__watering_can'),
    (46,68,'supplies__pumpkin_crate'), (47,69,'supplies__apple_crate'),
    (49,67,'supplies__hand_tools'), (50,68,'supplies__seed_bag'),
    (54,67,'supplies__flour_sack'), (56,68,'supplies__grain_sack'),
    (59,65,'supplies__wagon_wheel'), (60,67,'supplies__rope_coil'),
    (33,48,'supplies__wheat_bundle'), (42,49,'supplies__grain_sack'),
    (41,48,'supplies__mill_sign'), (31,72,'goose'),
]
# A small poultry yard lets the henhouse and birds read against grass, clear of canopy.
r.blob(27,71,6,3,'G',seed=520,wobble=.1,only='F')
# Open the formerly enclosed wheat bed so the drying shed has a real approach.
r.path([(29,49),(29,58)],3,'p',seed=521,wobble=0,only='fdhG')
for x,y,name in farm_placements:r.prop(x,y,'farm_'+name)
# Distinct kitchen-garden beds make the farm legible at map scale.
for y in (51,53):
    for x in (41,43,45,47,49):
        if r.get(x,y)=='d':r.prop(x,y,'farm_crops__beans_'+('ripe' if x<46 else 'growing'))
for y in (63,65):
    for x in (42,44,46,48,50):
        if r.get(x,y)=='d':r.prop(x,y,'farm_crops__pumpkin_'+('ripe' if y==65 else 'growing'))
# Existing hedge boundaries take a short rail run, with gaps at every path.
for x in range(26,34):
    if r.get(x,55)=='h':r.prop(x,55,'farm_fence__'+('end_left' if x==26 else 'end_right' if x==33 else 'rail'))
for name,w,h in [('barn',6,5),('granary',3,4),('drying_shed',4,3)]:
    BIG['farm_'+name]=(w,h)
for x,y,name in farm_placements:PROP_COL['farm_'+name]=(184,111,80)

# Give the objective its own pale stone apron, directly off the farm crossing.
# Keep the southern approach open through the field hedge and tools out of its silhouette.
r.rect(42,59,44,61,'q')
r.set(43,62,'p')

from living_landscape import plant_meadow
plant_meadow(r)

# ================================================================ 11. long grass
# Fields of long grass the blade and the roll cut through (src/game/cuttables.js), placed where a fight already
# happens so cutting is part of moving: the lawns south of the town gate, Kingshill's outer ring (never the stone
# circle itself), the orchard edge and the river bank east of the stones. Only plain and flowery grass takes it.
LONG_GRASS = [(78, 50, 5, 2, 801), (99, 50, 5, 2, 802), (70, 80, 5, 2, 803), (99, 80, 6, 2, 804),
              (118, 81, 7, 2, 805), (62, 60, 4, 3, 806), (114, 62, 4, 3, 807), (140, 64, 5, 2, 808),
              (52, 78, 4, 2, 809), (126, 74, 4, 1, 810)]
for x, y, rx, ry, s in LONG_GRASS: r.blob(x, y, rx, ry, "'", seed=s, wobble=.3, only='G,')

# ================================================================ 12. the Sunken Crypt
# A stair down into the river bank east of Kingshill, half hidden in the long grass: the meadow's dungeon
# (tools/regions/crypt.py). Its doorway is a passage gate the game adds from this object.
r.set(118, 80, 'G'); r.prop(118, 80, 'crypt_entrance')
r.obj('crypt', x=118, y=80, to='crypt', name='THE SUNKEN CRYPT')
r.props = [p for p in r.props if not (p[2] != 'crypt_entrance' and abs(p[0] - 118) <= 1 and 79 <= p[1] <= 81)]
# a weathered sign at the foot of the stair says why it is shut (the game gives it words: src/game/field.js)
r.props = [p for p in r.props if (p[0], p[1]) != (120, 81)]
r.set(120, 81, 'G'); r.prop(120, 81, 'sign'); r.obj('crypt_sign', x=120, y=81)
r.landscape = [c for c in r.landscape if r.get(c[0], c[1]) != "'"]

# ================================================================ 13. ember pockets (field-and-arena slice)
# Two clearings cut into the woodland, each reached through a short neck walled with brambles that only the
# crypt's Ember Lantern burns (src/game/field.js, docs/features/FIELD_SLICE.md). The game builds the brambles
# and the cache chests except under ?classic=1, where the necks are plain grass openings into empty glades.
# Thornhollow sits above the fairy spring; the Old Hayloft glade above the farm's drying shed.
EMBER_POCKETS = [  # name, glade centre and radii, the neck's left column and rows (2 wide), bramble rows, cache tile
    ('thornhollow', (11, 50, 5, 3), (14, 52, 55), (54, 55), (10, 49)),
    ('hayloft', (30, 40, 5, 3), (26, 43, 46), (45, 46), (30, 39)),
]
for name, (cx, cy, rx, ry), (nx, ny0, ny1), _, cache in EMBER_POCKETS:
    r.blob(cx, cy, rx, ry, 'G', seed=900 + cx, wobble=.12, only='F')
    r.rect(nx, ny0, nx + 1, ny1, 'G')
    x0, y0, x1, y1 = cx - rx - 1, cy - ry - 1, cx + rx + 1, ny1
    r.props = [p for p in r.props if not (x0 <= p[0] <= x1 and y0 <= p[1] <= y1)]
r.landscape = [c for c in r.landscape if r.get(c[0], c[1]) not in 'F']
EMBER = {n: {'brambles': [[x, y] for y in rows for x in (nx, nx + 1)], 'cache': list(cache)}
         for n, _, (nx, _a, _b), rows, cache in EMBER_POCKETS}
# The Fallen Oak trail: a thorn wall across the clearing before the west gate, so the Woods wait for the lantern.
# Burnt once, it stays open (META.story.ember_trail). Column 13 is the narrowest full cut (checked below).
EMBER['trail'] = {'brambles': [[13, y] for y in range(80, 88)], 'cache': None, 'permanent': True}
r.obj('ember', pockets=EMBER)

if __name__ == '__main__':
    scale = 4
    if '--scale' in sys.argv:
        scale = int(sys.argv[sys.argv.index('--scale') + 1])
    targets = {'waystone': (HX, HY + 2), 'chest orchard': (126, 58), 'chest farm': (44, 70), 'beacon farm': (43, 60), 'beacon orchard': (132, 50),
               'beacon pond': (26, 80), 'camp': (160, 76), 'west gate': (12, 82), 'east gate': (168, 72),
               'spring': (17, 64), 'vault gate': (148, 90), 'great gate': (AX, CLIFF0 + 2),
               'windmill': (55, 66), 'barn': (30, 71), 'fork west': (66, 80), 'fork east': (110, 80), 'crypt': (118, 81)}
    ok = report(r, (AX, WARD_Y1 + 3), targets, ROOT, scale)
    # the trail's thorn wall must really seal the west gate (brambles count as solid here)
    for x, y in EMBER['trail']['brambles']: assert r.get(x, y) not in 'XMhFw#B', ('trail bramble on solid ground', x, y)
    saved = [(x, y, r.get(x, y)) for x, y in EMBER['trail']['brambles']]
    for x, y, _ in saved: r.set(x, y, 'h')
    seen, _ = r.walkable_from(AX, WARD_Y1 + 3)
    for x, y, ch in saved: r.set(x, y, ch)
    if seen[82][9]: print('  TRAIL BRAMBLES DO NOT SEAL THE WEST GATE'); ok = False
    sys.exit(0 if ok else 1)
