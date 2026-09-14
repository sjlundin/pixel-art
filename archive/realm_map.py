"""Realm overworld, authored by hand as a macro grid: one character = 3x3 tiles (16 px each).
80 x 34 characters = 240 x 102 tiles = 8 x 6 sectors of 30 x 17.  Renders the M-screen picture
(2 px per tile = 480 x 204) so the composition can be judged before any tile art exists.

  python archive/realm_map.py                -> scratch/realm_map.png (x6) + a legend / count report
  python archive/realm_map.py --scale 10     -> bigger preview

Rows are written as three segments (west 23 cols | centre 34 cols | east 23 cols) so they are easy to
count. The vertical axis of the world is column 38: village gate -> Kingshill -> the causeway across
Lake Lumen -> the Sunken Cathedral -> the King's Road up to the Ruined Citadel.

Legend (also the contract for the world builder in demo/game.js):
  .  grass            ,  meadow flowers     T  forest (wall)         t  sparse trees (passable)
  ~  deep water       =  wooden bridge      r  dirt road             #  cliff (wall)
  ^  rocky ground     s  sand               d  dune ridge (wall)     k  cactus field
  m  marsh shallows   b  boardwalk          q  reeds                 w  snow
  i  ice (slippery)   L  lava (wall, burns) a  ash                   g  graveyard ground
  c  paved stone      W  ruin wall (wall)   D  dead trees (wall)     M  mushroom grove
  X  waystone (boss)  C  campfire (spawn)   V  vault                 B  beacon
  H  village gate     1-9 gates, K keep door (see docs/WORLD.md)     P  pillar / statue (wall)
  F  fairy fountain (landmark)              S  sunken cathedral (wall, the centre landmark)
  N  windmill (landmark)
"""
import sys, os

WEST = [   # cols 0-22: Frozen Crown (rows 1-10), Haunted Hollow (11-22), Whispering Woods (23-33)
"#######################",  # 0
"#wwwwwwwwww###wwwwwwww#",  # 1
"#wwwwiiiiiww#wwwwBwwww#",  # 2
"#wwwiiiXiiiww#wwwwwwww#",  # 3
"#wwwwiiiiiwwww##wwwwww8",  # 4   8 = pass to the plateau (opens on Frozen Crown clear)
"#wwwwwwwwwwwwww#wwwwww#",  # 5
"#ww###wwwwwwCwww##wwww#",  # 6
"#wwww#wwwwwwwwwwww#www#",  # 7
"#wwwww##wwwVwwwwww##ww#",  # 8
"##wwwww###wwwwww###www#",  # 9
"###www######5####wwww##",  # 10  5 = mountain pass down to the Hollow (opens on Hollow clear)
"#DDDD###DDDD.DDD##DDD#D",  # 11
"#DggggDDgggggggggDDgggD",  # 12
"#gggggDgggWWWWWggggggDD",  # 13
"#ggBggggggWcccWgggDgggD",  # 14
"#gggggDgggWcXcWggggggDD",  # 15  X = Grand Spook's mausoleum
"#ggDgggggWWcccWWgggggDD",  # 16
"#ggggDgggggcccgggggggDD",  # 17
"#gggggggggg...gggVgggDD",  # 18
"#gCggDgggggggggDgggggBD",  # 19
"#ggggggggDgggggggggggDD",  # 20
"#gggggDgggggggggDgggggD",  # 21
"#DDDDDDDDD3DDDDDDDDDDD#",  # 22  3 = lych gate (opens on Woods clear)
"#TTTTTTTTT.TTTTTTTTTTT#",  # 23
"#TTT..TTT..TTTTTT.TTTT#",  # 24
"#TT.BTT..TT.TTTT...TTT#",  # 25
"#TT..TTTMM..TTT.TTT.TT#",  # 26
"#TTT.TTMXM.TTTT.TT.TTT#",  # 27  X = the Hollow Oak (Woods boss, new)
"#TTTT.TTMM.TTTTT...TTT#",  # 28
"#TTTTT.....TTTT.TT..T.1",  # 29  1 = fallen tree on the west road (opens on Meadow clear)
"#TTVTTTTT.TTTTTT.TTTTT#",  # 30
"#TT..TTTT..TT.TTTTTTTT#",  # 31
"#TTCT.TTTTT..BTTTTTTTT#",  # 32  C = woodcutter's hut
"#######################",  # 33
]
CENTRE = [   # cols 23-56: Ruined Citadel plateau (rows 1-10), Lake Lumen (11-23), Willow Meadows (24-33)
"##################################",  # 0
"#^^^^^^^^WWWWWWWWWWWWW^^^^^^^^^^^#",  # 1
"#^^^^^^^^WcccccccccccW^^^^^C^^^^^#",  # 2
"#^^##^^^^WccWWWWWWWccW^^^^^^^^##^#",  # 3
"rrrrrrrrrWccWccXccWccWrrrrrrrrrrrr",  # 4   X = the Citadel throne (final boss, new)
"#^^^^^^^rWccWWWWWWWccWr^^##^^^^^^#",  # 5
"#^##^^^^rWcccccccccccWr^^^^^^##^^#",  # 6
"#^^^^^^^rWWWWWWKWWWWWWr^^^^^^^^^^#",  # 7   K = keep door (opens on Cathedral clear)
"#^^^^^^^rrrrrrrrrrrrrrr^^^^^B^^^^#",  # 8
"##^^###^^^^^^^~r~^^^^^^^###^^^^^##",  # 9   the spring: source of the lake
"###^^^^^#^^^^~~r~~^^^^V^#^^^^^^###",  # 10
"#tt##^^^^^^^^~~r~~^^^^^^^^^^##tt##",  # 11  the King's Road drops off the cliffs as a causeway
"tt.t#######~~~~r~~~~########tt.tt#",  # 12
".t..t##~~~~~~~~r~~~~~~~~~##t..t.t#",  # 13
"..t.t~~~~~~~~~~r~~~~~~~~~~~t....t#",  # 14
".t..~~~~~~~~SSSSSSS~~~~~.t~~~..t.#",  # 15
"...t~~~~~~~~SSSXSSS~~~~~tt.~~~..t#",  # 16  X = the Sunken Cathedral (Lake boss, new)
"t.tt.~~~~~~~SSScSSS~~~~~~.~~~~~~~~",  # 17  the lake drains east into the river
".t..t.~~~~~~~SS=SS~~~~~~~~~~~~~~~~",  # 18
"..t..t~~~~~~~~~=~~~~~~~~~~~~t.t..#",  # 19
"t..t.~~~~~~~~~~7~~~~~~~~~~~..t..t#",  # 20  7 = the broken span of the causeway (opens on Hollow + Dunes clears)
".t..t..~~~~~~~~=~~~~~~~~~..t.tt..#",  # 21
"..t..t...~~~~~~=~~~~~~..t..t...t.#",  # 22
"..t..,.....~~~~=~~~~.....,....t...",  # 23
",..B.....,....r....,...t..,.tt.t..",  # 24
"..,....t..###########.....t...,...",  # 25  Kingshill: a walled hill with the King's waystone
",..t....r.#.,.,.,.,.#.r....,.B....",  # 26
"..,.t...r.#...,X,...#.r..t...,,...",  # 27  X = King Shroomp
".t......r.##.......##.r.....t.....",  # 28
"rrrrrrrrr.####.r.####.rrrrrrrrrrrr",  # 29  west road to the Woods gate, east road to the Reed Bridge
".,,,,...rrrrrrrrrrrrrrrrr.....V.,.",  # 30
".,N,,,.....F...r...~~~..,......t..",  # 31  F = fairy fountain, a duck pond by the village
".,,,,,B........r....~..,,.....,.t.",  # 32
"#############WWHWW################",  # 33  H = the village gate (run start)
]
EAST = [   # cols 57-79: Ember Peaks (rows 1-10), Scorched Dunes (11-22), Reedmarsh (23-33)
"#######################",  # 0
"#^^^^^aaaaaa^^^^^^^^^^#",  # 1
"#^^aaaaLLLaaa^^^aaaa^^#",  # 2
"#^aaaLLLLLLaaa^aaLLaa^#",  # 3
"9^aaLLLXLLLaa^^aLLLLa^#",  # 4   9 = pass to the plateau (opens on Ember clear); X = the crater (Ember boss, new)
"#^aaaLLLLLaaa^^aaLLaaB#",  # 5
"#^^aaaLLLaaaa^^^aaaaa^#",  # 6
"#^^^aaaaaaaa^^^^^Caa^^#",  # 7
"#^^^^aaaVaa^^^^^^^aa^^#",  # 8
"##^^^^aaaa^^^^^^^^^^^##",  # 9
"###^^^^^^^^^^^^6#######",  # 10  6 = canyon up to the Peaks (opens on Dunes clear)
"##sssssssssssss.sssss##",  # 11
"#sssddddsssssssssPssss#",  # 12
"#sssdBsssssssPWWWWWPss#",  # 13
"#ssdssssddssssWcccWsss#",  # 14
"#ssdssskkddsssWcXcWsss#",  # 15  X = Bone Knight's sandstone temple
"#ssssskkkssssPWWcWWPss#",  # 16
"~~sssskkssssssP.....Ps#",  # 17  the river out of the lake runs south along the dunes' edge
"~~ssssssdddssssssssssss#"[:23],  # 18
"~~sss~~~~sssdsssVsssss#",  # 19  the oasis
"~~ssC~~~~ssssdssssssss#",  # 20  C = oasis camp
"~~sssss~~sssssdddsssBs#",  # 21
"~~dddd4dddddddddddddd##",  # 22  4 = canyon from the marsh (opens on Marsh clear)
"~~qqqq.qqqqqqqmmmqqqqq#",  # 23
"~~~qqmmmqqqmmmmmmqqqqq#",  # 24
"~~~qmmmbbbbbbbbmmmqqqq#",  # 25
"~~qqmmbmmmmmmmmbmmqqqq#",  # 26
"~~qmmmbmmWWWWWmmbmmqqq#",  # 27
"~~qmmmbmmWcXcWmmbmVqqq#",  # 28  X = the Sunken Chapel (Marsh boss, new)
"2=qqmmbmmWWcWWmmbmmqqq#",  # 29  2 = the Reed Bridge over the river (opens on Meadow clear)
"~~qqmmbbbbbbbbbbbmmqqB#",  # 30
"~~~qqmmmmmCmmmmmmqqqqq#",  # 31  C = fisherman's camp
"~~~qqqmmmmmmmmmqqqqBqq#",  # 32
"#######################",  # 33
]
ROWS = [w + c + e for w, c, e in zip(WEST, CENTRE, EAST)]

COL = {  # preview colours (Endesga-32 where it fits; the game uses real tiles)
    '.': (99, 199, 77), ',': (254, 231, 97), 'T': (38, 92, 66), 't': (62, 137, 72),
    '~': (0, 153, 219), '=': (228, 166, 114), 'r': (228, 166, 114), '#': (116, 63, 57),
    '^': (184, 111, 80), 's': (245, 203, 160), 'd': (116, 63, 57), 'k': (99, 199, 77),
    'm': (44, 160, 220), 'b': (228, 166, 114), 'q': (62, 137, 72), 'w': (255, 255, 255),
    'i': (200, 230, 245), 'L': (247, 118, 34), 'a': (90, 105, 136), 'g': (58, 110, 70),
    'c': (192, 203, 220), 'W': (58, 68, 102), 'D': (94, 58, 76), 'M': (181, 80, 136),
    'X': (44, 232, 245), 'C': (254, 174, 52), 'V': (254, 231, 97), 'B': (254, 174, 52),
    'H': (254, 231, 97), 'P': (255, 255, 255), 'F': (44, 232, 245), 'S': (139, 155, 180),
    'K': (228, 59, 68), 'N': (184, 111, 80),
}
for ch in '123456789': COL[ch] = (228, 59, 68)
WALLS = set('T~#dLWDPS') | set('123456789K')

def validate():
    assert len(WEST) == len(CENTRE) == len(EAST) == 34, (len(WEST), len(CENTRE), len(EAST))
    bad = [(i, 'W', len(r)) for i, r in enumerate(WEST) if len(r) != 23] + [(i, 'C', len(r)) for i, r in enumerate(CENTRE) if len(r) != 34] + [(i, 'E', len(r)) for i, r in enumerate(EAST) if len(r) != 23]
    assert not bad, bad
    for i, r in enumerate(ROWS):
        for ch in r: assert ch in COL, (i, ch)

def render(scale, out):
    from PIL import Image, ImageDraw
    W, H = 80 * scale, 34 * scale
    im = Image.new('RGB', (W, H), (24, 20, 37)); d = ImageDraw.Draw(im)
    for y, r in enumerate(ROWS):
        for x, ch in enumerate(r):
            d.rectangle([x * scale, y * scale, (x + 1) * scale - 1, (y + 1) * scale - 1], fill=COL[ch])
            if ch in 'XCVBHFKN' or ch.isdigit():   # landmark: dark ring so it pops
                d.rectangle([x * scale, y * scale, (x + 1) * scale - 1, (y + 1) * scale - 1], outline=(24, 20, 37))
    for sx in range(1, 8): d.line([(sx * 10 * scale, 0), (sx * 10 * scale, H)], fill=(24, 20, 37))
    for sy in range(1, 6): yy = int(sy * 17 / 3 * scale); d.line([(0, yy), (W, yy)], fill=(24, 20, 37))
    im.save(out)
    return out

def report():
    from collections import Counter
    c = Counter(''.join(ROWS)); total = sum(c.values())
    print('cells', total, '=', total * 9, 'tiles')
    print(' '.join(f'{ch}:{n}' for ch, n in c.most_common()))

if __name__ == '__main__':
    validate()
    scale = 6
    if '--scale' in sys.argv: scale = int(sys.argv[sys.argv.index('--scale') + 1])
    out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'scratch', 'realm_map.png')
    print('wrote', render(scale, out)); report()
