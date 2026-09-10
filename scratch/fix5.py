p = 'tools/render_region.py'
s = open(p, encoding='utf-8').read()
# flowery grass should be a scatter of blooms, not a carpet of them
s = s.replace("""    r = hsh(x, y, 5)
    if ch == ',':
        return frame('tiles', 'grass3')
    if ch == 'o':
        return frame('tiles', 'grass3' if r < 0.3 else 'grass2')
    return frame('tiles', 'grass3' if r < 0.10 else 'grass2' if r < 0.4 else 'grass1')""",
                """    r = hsh(x, y, 5)
    if ch == ',':
        return frame('tiles', 'grass3' if r < 0.28 else 'grass2' if r < 0.6 else 'grass1')
    if ch == 'o':
        return frame('tiles', 'grass3' if r < 0.16 else 'grass2' if r < 0.55 else 'grass1')
    return frame('tiles', 'grass3' if r < 0.05 else 'grass2' if r < 0.4 else 'grass1')""")
open(p, 'w', encoding='utf-8').write(s)
print('grass calmed')

p = 'tools/regions/meadow.py'
s = open(p, encoding='utf-8').read()


def rep(a, b):
    global s
    assert s.count(a) == 1, a[:70]
    s = s.replace(a, b)


# Roads run along the axes with dog-legs. A tiled diagonal road is a staircase of tan blocks, which
# is the single ugliest thing a top-down tile map can do.
rep("""r.path([(AX, WARD_Y1 + 1), (AX, 47), (AX, 54)], 5, 'p', wobble=0.2, seed=25)
r.path([(AX - 1, 54), (AX, 60)], 5, 'p', wobble=0.15, seed=26)
r.path([(64, 50), (54, 54), (44, 56)], 4, 'p', wobble=0.3, seed=27)
r.path([(112, 50), (120, 52), (128, 54)], 4, 'p', wobble=0.3, seed=28)
r.path([(34, 70), (32, 78), (30, 84)], 4, 'p', wobble=0.3, seed=29)
r.path([(66, 78), (54, 83), (46, 86), (18, 85), (9, 82)], 4, 'p', wobble=0.3, seed=30)
r.path([(110, 78), (128, 80), (144, 74), (154, 71), (165, 70), (171, 71)], 4, 'p', wobble=0.3, seed=31)
r.path([(138, 62), (148, 64)], 4, 'p', seed=32)
r.path([(154, 80), (148, 87)], 4, 'p', wobble=0.2, seed=33)""",
    """ROADS = [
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
    r.path(pts, wd, 'p')""")
# Kingshill's spokes, narrower, and the crown ring loses its wobble so the ring reads as a ring
rep("""r.path([(HX - 23, HY), (HX + 23, HY)], 4, 'p', seed=44)
r.path([(HX, HY - 15), (HX, HY + 15)], 4, 'p', seed=45)""",
    """r.path([(HX - 23, HY), (HX + 23, HY)], 3, 'p', seed=44)
r.path([(HX, HY - 15), (HX, HY + 15)], 3, 'p', seed=45)""")
# the ford's bridge and the ring road must meet: the road now runs at y = 72
rep("r.rect(149, 68, 159, 74, '=')                              # the ford's bridge, on the ring road",
    "r.rect(148, 70, 160, 74, '=')                              # the ford's bridge, on the ring road")
rep("r.rect(152, 58, 162, 63, '=')                              # the plank crossing above the ford",
    "r.rect(144, 60, 156, 64, '=')                              # the plank crossing above the ford")
# fewer loose blooms, and tall grass only in the field corners
rep("r.speckle(12, 24, 168, 94, ',', 0.06, seed=75, on='G')\nr.speckle(12, 24, 168, 94, \"'\", 0.05, seed=76, on='G')",
    "r.speckle(12, 24, 168, 94, ',', 0.025, seed=75, on='G')\nr.speckle(12, 24, 168, 94, \"'\", 0.03, seed=76, on='G')")
rep("r.speckle(108, 44, 146, 66, ',', 0.1, seed=53, on='oG')", "r.speckle(108, 44, 146, 66, ',', 0.05, seed=53, on='oG')")
# the west and east gates sit on the new road ends
rep("r.prop(9, 81, 'gate'); r.prop(171, 71, 'gate')", "r.prop(9, 82, 'gate'); r.prop(171, 72, 'gate')")
rep("r.obj('gate_west', x=9, y=81, to='woods', name='THE FALLEN OAK')",
    "r.obj('gate_west', x=9, y=82, to='woods', name='THE FALLEN OAK')")
rep("r.obj('gate_east', x=171, y=71, to='marsh', name='THE REED BRIDGE')",
    "r.obj('gate_east', x=171, y=72, to='marsh', name='THE REED BRIDGE')")
rep("""    targets = {'waystone': (HX, HY + 2), 'chest': (126, 58), 'beacon farm': (43, 60), 'beacon orchard': (132, 50),
               'beacon pond': (26, 80), 'camp': (160, 76), 'west gate': (12, 81), 'east gate': (168, 71),""",
    """    targets = {'waystone': (HX, HY + 2), 'chest': (126, 58), 'beacon farm': (43, 60), 'beacon orchard': (132, 50),
               'beacon pond': (26, 80), 'camp': (160, 76), 'west gate': (12, 82), 'east gate': (168, 72),""")
open(p, 'w', encoding='utf-8').write(s)
print('roads straightened')
