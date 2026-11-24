"""Render a composed region with the real exported tiles, at 1:1 or zoomed.

This is the quality gate between mapkit and the game: it uses the same autotiling rules that
src/game/terrain.js uses, so what it shows is what the game will draw. Judging tiles in a contact
sheet lies; judging them in situ does not.

  python tools/render_region.py meadow                 -> scratch/meadow_full.png  (whole region, 1:1)
  python tools/render_region.py meadow --crop 70 20 30 17   -> scratch/meadow_crop.png (one screen)
  python tools/render_region.py meadow --half           -> half scale, for a look at the whole thing

Anything the region asks for that has no art yet is drawn as a labelled magenta box, so missing
assets are impossible to miss.
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = {x['name']: x for x in json.load(open(os.path.join(ROOT, 'export', 'manifest.json')))}
_cache = {}
MISSING = set()


def sheet(name):
    if name not in _cache:
        _cache[name] = Image.open(os.path.join(ROOT, 'export', name + '.png')).convert('RGBA')
    return _cache[name]


def frame(name, anim, i=0):
    """one frame of a sprite as an RGBA image"""
    d = MAN.get(name)
    if not d:
        MISSING.add(name)
        return None
    a = next((a for a in d['anims'] if a['name'] == anim), None)
    if a is None:
        MISSING.add(name + ':' + anim)
        a = d['anims'][0]
    f = min(a['from'] + i, a['to'])
    return sheet(name).crop((f * d['w'], 0, (f + 1) * d['w'], d['h']))


# ---------------------------------------------------------------- terrain
# groups of chars that autotile together (a tile only sees "us" or "not us")
GRASSY = set("G,'o")
PATHY = set('p')
COBBLE = set('cq')
WATERY = set('w~=')
CANOPY = set('F')
HEDGE = set('h')
CLIFFY = set('XM#')              # masonry, cliff and mountain are one rock mass
MOUNTAIN = set('#')              # ... drawn a shade darker, so it reads as distance
CROP = set('fd')


def hsh(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n ^= n >> 16
    return (n & 0xFFFFFFFF) / 4294967296.0


FACE_H = 2                       # a raised mass shows two courses of face on its south side


def face_depth(get, x, y, mine, maxd=FACE_H):
    """how far south the mass runs before it meets open ground (1 = right above it)"""
    for d in range(1, maxd + 1):
        if get(x, y + d) not in mine:
            return d
    return 0


def mask_tile(sheetname, get, x, y, mine, variants=None):
    """20-tile autotile pick, but a mass three tiles deep shows a stacked face on its south side"""
    d = face_depth(get, x, y, mine)
    if d:
        return frame(sheetname, 'ft' if d == FACE_H else ('fb' if d == 1 else 'fm'))
    n = get(x, y - 1) not in mine
    e = get(x + 1, y) not in mine
    s = get(x, y + 1) not in mine
    w = get(x - 1, y) not in mine
    m = (1 if n else 0) | (2 if e else 0) | (4 if s else 0) | (8 if w else 0)
    if m:
        return frame(sheetname, 't%d' % m)
    for nm, (dx, dy) in (('ne', (1, -1)), ('se', (1, 1)), ('sw', (-1, 1)), ('nw', (-1, -1))):
        if get(x + dx, y + dy) not in mine:
            return frame(sheetname, 'in_' + nm)
    if variants:
        return frame(sheetname, variants[int(hsh(x, y, 13) * len(variants))])
    return frame(sheetname, 't0')


def edge_name(prefix, get, x, y, mine):
    """the project's existing 16-name autotile convention (path_*, street_*, pond_*)"""
    D = lambda xx, yy: get(xx, yy) not in mine
    n, e, s, w = D(x, y - 1), D(x + 1, y), D(x, y + 1), D(x - 1, y)
    ne, se, sw, nw = D(x + 1, y - 1), D(x + 1, y + 1), D(x - 1, y + 1), D(x - 1, y - 1)
    if n and w: return prefix + '_nw'
    if n and e: return prefix + '_ne'
    if s and w: return prefix + '_sw'
    if s and e: return prefix + '_se'
    if n: return prefix + '_n'
    if e: return prefix + '_e'
    if s: return prefix + '_s'
    if w: return prefix + '_w'
    if nw: return prefix + '_in_nw'
    if ne: return prefix + '_in_ne'
    if sw: return prefix + '_in_sw'
    if se: return prefix + '_in_se'
    return None


DARK = Image.new('RGBA', (16, 16), (24, 20, 45, 130))


def original_ground(ch, get, x, y):
    if ch in CLIFFY:
        t = mask_tile('tiles_cliff', get, x, y, CLIFFY)
        if ch in MOUNTAIN and t:
            t = t.copy()
            t.alpha_composite(DARK)
        return t
    if ch in CANOPY:
        return mask_tile('tiles_canopy', get, x, y, CANOPY, variants=('t0', 't0b', 't0c'))
    if ch in HEDGE:
        return frame('tiles_farm', 'hedge')
    if ch in WATERY:
        if ch == '=':
            horiz = get(x - 1, y) in WATERY or get(x + 1, y) in WATERY
            return frame('tiles_pond', 'bridge_h' if horiz else 'bridge_v')
        nm = edge_name('pond', get, x, y, WATERY)
        if nm:
            return frame('tiles_pond', nm)
        return frame('water', 'flow')
    if ch in PATHY:
        nm = edge_name('path', get, x, y, PATHY | WATERY | CLIFFY | COBBLE | set('Sfd'))
        return frame('tiles', nm or 'dirt')
    if ch in COBBLE:
        if ch == 'q':
            return frame('tiles_village', 'plaza')
        nm = edge_name('street', get, x, y, COBBLE | CLIFFY | set('S'))
        if nm:
            return frame('tiles_village', nm)
        r = hsh(x, y, 3)
        return frame('tiles_village', 'cobble2' if r < 0.35 else 'cobble1')
    if ch in CROP:
        if ch == 'd':
            return frame('tiles_farm', 'ploughed')
        r = hsh(x // 7, y // 9, 11)
        if r < 0.3:
            return frame('tiles_farm', 'young')
        return frame('tiles_farm', 'wheat' if r < 0.65 else 'wheat2')
    if ch == 's':
        return frame('tiles_desert', 'grass1')
    if ch == 'S':
        return frame('tiles_stair', 'rail' if get(x - 1, y) != 'S' or get(x + 1, y) != 'S' else 'tread')
    if ch == 'R':
        # worn ground, not stone: Kingshill's crown and the hollows are trodden earth
        nm = edge_name('path', get, x, y, set('Rp='))
        return frame('tiles', nm or 'dirt')
    # grass family
    r = hsh(x, y, 5)
    if ch == ',':
        return frame('tiles', 'grass3' if r < 0.28 else 'grass2' if r < 0.6 else 'grass1')
    if ch == 'o':
        return frame('tiles', 'grass3' if r < 0.16 else 'grass2' if r < 0.55 else 'grass1')
    return frame('tiles', 'grass3' if r < 0.05 else 'grass2' if r < 0.4 else 'grass1')


# The meadow art pass uses quieter material ramps and large overlapping canopy stamps.
# This remains a tile renderer; no concept painting is composited over the map.
_graded = {}
ORIGINAL = False   # True: pre-polish tiles and props in the fixed palette, ungraded (palette comparisons, archive/astra/astra.py)
def ground(ch, get, x, y):
    if ORIGINAL:
        return original_ground(ch, get, x, y)
    if 58<x<118 and 23<=y<42:
        if ch=='s':return frame('zen_gravel','idle')
        if ch=='p':return frame('zen_path','stone'+str(int(hsh(x,y,711)*4)))
        if ch=='q':return frame('mw_ground','paving')
    if ch=='=' and 147<=x<=161 and 69<=y<=75:
        return frame('mw_ground','paving')
    if ch == 'F':
        return frame('mw_ground', 'forest')
    if ch in "G,'o":
        return frame('mw_ground', 'grass%d' % (int(hsh(x,y,5)*4)))
    if ch in 'fd':
        return frame('mw_ground', 'earth')
    if ch in 'w~' and all(get(x+dx,y+dy) in 'w~=' for dx,dy in ((0,-1),(1,0),(0,1),(-1,0))):
        return frame('mw_ground', 'deep' if ch=='w' else 'shallow')
    if ch in 'X#M' and not face_depth(get,x,y,CLIFFY) and all(get(x+dx,y+dy) in CLIFFY for dx,dy in ((0,-1),(1,0),(0,1),(-1,0))):
        return frame('mw_ground','grass0' if ch!='#' else 'forest')
    tile=original_ground(ch,get,x,y)
    if tile is None:return tile
    key=tile.tobytes()
    if key not in _graded:
        ramps={(99,199,77):(114,170,88),(62,137,72):(86,136,76),(38,92,66):(49,92,69),
               (228,166,114):(207,178,124),(217,160,102):(179,149,102),
               (0,153,219):(54,143,154),(18,78,137):(36,104,119),(44,232,245):(117,198,189),
               (139,155,180):(147,162,138),(192,203,220):(201,207,170),(90,105,136):(103,121,111)}
        t=tile.copy();t.putdata([ramps.get(p[:3],p[:3])+(p[3],) for p in tile.getdata()]);_graded[key]=t
    return _graded[key]

# ---------------------------------------------------------------- props
# name -> (sprite, anim, anchor) where anchor says how the sprite sits on its tile:
#   'base'  bottom-centre of the sprite on the bottom of the tile (trees, buildings, walls)
#   'tile'  the sprite covers the tile exactly (decals, gates)
PROPS = {
    'stone_rail':('mw_stone_rail','idle','base'),
    'timber_rail':('mw_timber_rail','idle','base'),
    'cloister': ('mw_cloister','idle','base'),
    'palace': ('mw_palace','idle','base'),
    'reed': ('lumenwild_details','reeds','tile'), 'lily': ('lumenwild_details','water_lily','tile'),
    'flowers': ('lumenwild_details','wildflowers','tile'), 'petals': ('lumenwild_details','fallen_petals','tile'),
    'fern': ('lw_props','fern','tile'), 'pumpkin': ('lw_props','pumpkin','tile'),
    '_canopy': ('mw_canopy','shade','base'),
    'oak': ('tree', 'tree', 'base'), 'oak2': ('tree_oak2', 'tree', 'base'),
    'willow': ('tree_willow', 'tree', 'base'), 'blossom': ('tree_blossom', 'tree', 'base'),
    'pine': ('tree_pine', 'tree', 'base'),
    'bush': ('tiles', 'bush', 'tile'), 'rock': ('tiles', 'rock', 'tile'),
    'sign': ('tiles', 'sign', 'tile'), 'menhir': ('mw_ring_stone', 'idle', 'base'),
    'lamp': ('lamp_post', 'glow', 'base'), 'well': ('well', 'idle', 'base'),
    'haystack': ('tiles_village', 'hay_bale', 'tile'), 'cart': ('cart', 'idle', 'base'),
    'fountain': ('mw_court_fountain', 'idle', 'base'), 'statue': ('tiles_village', 'dummy', 'tile'),
    'barrel': ('tiles_village', 'barrel', 'tile'), 'crate': ('tiles_village', 'crate', 'tile'),
    'board': ('tiles_village', 'notice_board', 'tile'), 'duck': ('chicken', 'idle', 'tile'),
    'waystone': ('mw_elder_waystone', 'glow', 'base'), 'crypt_entrance': ('crypt_entrance', 'idle', 'base'), 'beacon': ('beacon', 'unlit', 'base'),
    'campfire': ('beacon', 'lit', 'tile'), 'vault': ('chest', 'closed', 'tile'),
    'runegate': ('mw_vault_arch', 'closed', 'base'), 'chest': ('chest', 'closed', 'tile'),
    'gate': ('mw_trail_gate', 'closed', 'base'),
    'hero_hall': ('hero_hall', 'idle', 'base'), 'smithy': ('smithy', 'idle', 'base'),
    'tavern': ('tavern', 'idle', 'base'), 'apothecary': ('apothecary', 'idle', 'base'),
    'library': ('library', 'idle', 'base'), 'shrine': ('mw_village_shrine', 'idle', 'base'),
    'market_stall': ('market_stall', 'idle', 'base'), 'windmill': ('mw_great_windmill', 'spin', 'base'),
    'barn': ('farm_barn', 'open', 'base'), 'house': ('tavern', 'idle', 'base'),
    'anvil': ('tiles_village', 'anvil', 'tile'), 'bench': ('tiles_village', 'bench', 'tile'),
    'sack': ('tiles_village', 'sack', 'tile'),
    'castle_wall': ('castle_wall', 'plain', 'base'), 'castle_tower': ('castle_tower', 'idle', 'base'),
    'castle_gate': ('castle_gate', 'sealed', 'base'), 'castle_keep': ('castle_keep', 'idle', 'base'),
    'castle_spire': ('castle_spire', 'idle', 'base'), 'castle_bastion': ('castle_bastion', 'idle', 'base'),
    'waterfall': ('waterfall', 'flow', 'base'), 'town_gate': ('mw_arrival_gate', 'open', 'base'),
}
GARDEN_BUILDINGS={'hero_hall':'dojo','smithy':'forge','tavern':'tea_house','apothecary':'herbs','library':'wizard_house','market_stall':'market'}
for name,art in GARDEN_BUILDINGS.items():PROPS[name]=('zen_'+art,'idle','base')
for symbol in ('heroes','forge','tea','herbs','spells','blessings','market'):
    PROPS['zen_sign_'+symbol]=('zen_service_sign',symbol,'base')
for name in ('lantern','bridge_deck','bridge_rail','torii','pine','maple','cherry','bamboo','stone','koi'):
    PROPS['zen_'+name]=('zen_'+name,'idle','tile' if name=='koi' else 'base')
# Use the same sheet__tag placement IDs as the runtime and portable farm catalog.
for m in MAN.values():
    if m['name'].startswith(('farm_','ww_','life_')):
        for a in m['anims']:
            art=(m['name'],a['name'],'tile' if m['kind']=='tileset' else 'base')
            PROPS[m['name']+'__'+a['name']]=art
            if a==m['anims'][0]:PROPS[m['name']]=art
# natural props sit on the ground, so they get a shadow; built things have their own dark plinth
SHADOW = {'house': 0, 'oak': 2.0, 'oak2': 2.0, 'willow': 2.0, 'blossom': 2.0, 'pine': 2.0, 'bush': 1.0, 'rock': 1.0,
          'menhir': 1.2, 'haystack': 1.2, 'sign': 0.8, 'lamp': 1.0, 'statue': 1.0, 'waystone': 1.2,
          'beacon': 1.6, 'campfire': 1.2, 'chest': 1.2, 'duck': 0.6}
# size in tiles of the not-yet-drawn pieces, so the massing is visible in the render
STUB = {'castle_wall': (1, 3), 'castle_tower': (2, 5), 'castle_gate': (5, 6), 'castle_keep': (10, 9),
        'castle_spire': (2, 7), 'castle_bastion': (3, 4), 'waterfall': (1, 2), 'town_gate': (3, 2)}
STUB_COL = {'castle_wall': (150, 160, 190), 'castle_tower': (170, 180, 210), 'castle_gate': (230, 230, 240),
            'castle_keep': (130, 145, 180), 'castle_spire': (90, 140, 200), 'castle_bastion': (160, 170, 200),
            'waterfall': (80, 200, 240), 'town_gate': (150, 100, 70)}


PROPS['ww_bridge_rail']=('ww_construction','rail_n','base')
def woods_ground(ch,get,x,y):
    if ch=='w':
        mask=sum(bit for dx,dy,bit in ((0,-1,1),(1,0,2),(0,1,4),(-1,0,8)) if get(x+dx,y+dy)!='w')
        return frame('ww_stream',f'shore_{mask:02d}')
    if ch=='=':return frame('ww_construction','deck')
    if ch=='M':return frame('ww_construction','stone_face')
    return frame('ww_ground','root_soil' if ch=='F' else 'path_fill' if ch=='p' else 'old_paving' if ch in 'qM' else 'moss' if hsh(x,y,321)<.025 else 'clearing')

def render(key, crop=None, scale=1, layers_dir=None):
    reg = json.load(open(os.path.join(ROOT, 'demo', 'regions', key + '.json')))
    if key == 'crypt':   # the dungeon's own plan view (real tiles, labelled stand-ins for its objects)
        import crypt_view
        return crypt_view.render(reg, crop, scale, frame, MAN)
    T, w, h = reg['terrain'], reg['w'], reg['h']
    get = lambda x, y: T[y][x] if 0 <= x < w and 0 <= y < h else 'F'
    x0, y0, cw, chh = crop if crop else (0, 0, w, h)
    im = Image.new('RGBA', (cw * 16, chh * 16), (24, 20, 37, 255))
    for y in range(y0, y0 + chh):
        for x in range(x0, x0 + cw):
            t = woods_ground(get(x,y),get,x,y) if key=='woods' else ground(get(x, y), get, x, y)
            if t:
                im.alpha_composite(t, ((x - x0) * 16, (y - y0) * 16))
            if get(x, y) == "'":   # the game's long grass (cuttables.js), the old tuft if that sheet is not built
                d = frame('long_grass', ('tuft_a', 'tuft_b', 'tuft_c')[int(hsh(x, y, 91) * 3)]) if os.path.exists(os.path.join(ROOT, 'export', 'long_grass.png')) else frame('tiles', 'tallgrass')
                if d: im.alpha_composite(d, ((x - x0) * 16, (y - y0) * 16))
    for x,y,s,a in reg.get('landscape',[]):
        if x0<=x<x0+cw and y0<=y<y0+chh:
            tile=frame(s,a).copy()
            if s=='ww_ground':
                tile.putalpha(tile.getchannel('A').point(lambda v:round(v*.35)))
            if a.startswith('grass_meadow_') or s=='life_edges' and a.startswith('grass_'):
                tile.putalpha(tile.getchannel('A').point(lambda v:round(v*.4)))
            im.alpha_composite(tile,((x-x0)*16,(y-y0)*16))
    # props, back to front by the row they stand on
    background=im
    im=Image.new('RGBA',background.size,(0,0,0,0))
    placed=list(reg['props'])
    # Dense woodland is a continuous dark floor with staggered, overlapping crowns.
    for py in range(0,h if key=='woods' else h+2,2):
        for px in range((py//2)%2,w,2):
            if get(px,py)=='F' and not ORIGINAL: placed.append((px,py,'ww_canopy__crown_'+str(int(hsh(px,py,32)*4)) if key=='woods' else '_canopy'))
    for py in range(h):
        for px in range(w):
            if get(px,py)=='f' and py%2==0: placed.append((px,py,'_wheat'))
    for (px, py, name) in sorted(placed, key=lambda p: p[1]-(1000 if p[2]=='zen_bridge_deck' else 0)):
        if not (x0 - 12 <= px < x0 + cw + 12 and y0 - 12 <= py < y0 + chh + 12):
            continue
        if name == 'oak' and hsh(px, py, 17) < 0.45:
            name = 'oak2'
        if name in ('vault_pier','zen_foot'):continue
        spr, anim, anchor = PROPS.get(name, (None, None, 'base'))
        if key=='woods':
            special={'beacon':('ww_beacon','unlit'),'waystone':('ww_waystone','glow'),'chest':('ww_root_chest','closed'),'vault':('ww_root_chest','closed'),'runegate':('ww_root_barrier','closed'),'gate':('ww_root_barrier','closed')}
            if name in special:spr,anim=special[name];anchor='base'
        if key=='meadow' and name=='gate' and [px,py]==[reg['objects']['gate_west']['x'],reg['objects']['gate_west']['y']]:spr='mw_fallen_oak_gate'
        if name=='_wheat':
            spr,anim,anchor=('farm_crops','cabbage_ripe' if py>=61 and px<35 else 'wheat_ripe','base') if 24<=px<=52 and 49<=py<=67 else ('lw_props','wheat','tile')
        if name in ('oak','oak2','blossom','_canopy') and not ORIGINAL:
            spr,anim,anchor='mw_canopy',('blossom' if name=='blossom' else 'shade' if name=='_canopy' and hsh(px//8,py//8,32)<.72 else 'oak'),'base'
        if name == 'house' and not ORIGINAL:
            spr,anim,anchor='mw_houses','house%d'%({'house':0,'hero_hall':1,'smithy':2,'tavern':0,'apothecary':3,'library':1,'barn':2}[name]),'base'
        dx, dy = (px - x0) * 16, (py - y0) * 16
        if name=='_canopy':
            dx+=int(hsh(px,py,56)*11)-5
            dy+=int(hsh(px,py,57)*7)-3
        if spr is None:
            tw, th = STUB.get(name, (1, 1))
            box = Image.new('RGBA', (tw * 16, th * 16), STUB_COL.get(name, (255, 0, 255)) + (255,))
            im.alpha_composite(box, (dx - (tw - 1) * 8, dy + 16 - th * 16))
            continue
        f = frame(spr, anim)
        if f is None:
            continue
        if spr=='ww_root_barrier':
            for offset in (-16,0,16):im.alpha_composite(f,(dx+offset,dy))
            continue
        if name == 'beacon' and key!='woods':
            f = f.resize((f.width * 2, f.height * 2), Image.Resampling.NEAREST)
        k = 1.2 if spr=='life_trees' else SHADOW.get(name) if key!='woods' else None
        if k:
            sh = frame('shadow', 'idle')
            if sh:
                sw, shh = int(sh.width * k), max(3, int(sh.height * k))
                sh = sh.resize((sw, shh), Image.NEAREST)
                im.alpha_composite(sh, (dx + 8 - sw // 2, dy + 15 - shh // 2))
        if anchor == 'base':
            im.alpha_composite(f, (dx + 8 - f.width // 2, dy + 16 - f.height))
        else:
            im.alpha_composite(f, (dx + 8 - f.width // 2, dy + 8 - f.height // 2))
    if layers_dir:
        os.makedirs(layers_dir,exist_ok=True)
        background.save(os.path.join(layers_dir,'ground.png'))
        im.save(os.path.join(layers_dir,'objects.png'))
    background.alpha_composite(im);im=background
    if scale != 1:
        im = im.resize((int(im.width * scale), int(im.height * scale)), Image.NEAREST if scale > 1 else Image.BOX)
    return im


if __name__ == '__main__':
    key = sys.argv[1] if len(sys.argv) > 1 else 'meadow'
    crop, scale, tag = None, 1, 'full'
    if '--crop' in sys.argv:
        i = sys.argv.index('--crop')
        crop = tuple(int(v) for v in sys.argv[i + 1:i + 5]); tag = 'crop'
    if '--half' in sys.argv:
        scale = 0.5; tag = 'half'
    if '--scale' in sys.argv:
        scale = float(sys.argv[sys.argv.index('--scale') + 1]); tag = 'zoom'
    im = render(key, crop, scale)
    out = os.path.join(ROOT, 'scratch', '%s_%s.png' % (key, tag))
    im.convert('RGB').save(out)
    print('wrote', out, im.size)
    if MISSING:
        print('MISSING ART:', ', '.join(sorted(MISSING)))
