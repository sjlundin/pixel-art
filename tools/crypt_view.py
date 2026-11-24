"""Plan view of the Sunken Crypt (demo/regions/crypt.json): real tiles where the art exists, labelled stand-ins
for every object, so a layout can be judged before the engine draws it. render_region.py hands the crypt here.

  python tools/render_region.py crypt --half                -> scratch/crypt_half.png (both floors)
  python tools/crypt_view.py b1 | b2 | <room id> | all [scale] -> scratch/crypt_depths/view_<name>.png
"""
import json, os, sys
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WALLS = set('BC')
BOX = {   # kind -> (fill, label) for objects with no sheet yet
    'brazier': ((254, 174, 52), 'br'), 'plate': ((90, 105, 136), '_'), 'sarcophagus': ((139, 155, 180), 'sa'),
    'orb': ((44, 232, 245), 'o'), 'lever': ((184, 111, 80), 'lv'), 'grate': ((38, 43, 68), '#'),
    'tablet': ((192, 203, 220), 'T'), 'spring': ((44, 232, 245), 'SP'), 'rack': ((116, 63, 57), 'rk'),
    'pew': ((184, 111, 80), 'pw'), 'shelf': ((116, 63, 57), 'sh'), 'bell': ((254, 231, 97), 'bl'),
    'bones': ((192, 203, 220), 'bn'), 'banner': ((228, 59, 68), 'bn'), 'altar': ((139, 155, 180), 'AL'),
    'chest': ((254, 231, 97), 'ch'), 'bigchest': ((254, 174, 52), 'BC'), 'stairs_down': ((24, 20, 37), 'dn'),
    'stairs_up': ((90, 105, 136), 'up'), 'stairs': ((90, 105, 136), 'up'), 'blade': ((228, 59, 68), '*'),
}
SPRITE = {'pot': ('crypt_pot', 'idle'), 'statue': ('crypt_statue', 'idle'), 'torch': ('crypt_torch', 'burn'),
          'stairs': ('crypt_stairs', 'idle'), 'stairs_down': ('crypt_stairs_down', 'idle'), 'bigchest': ('crypt_bigchest', 'closed'),
          'altar': ('crypt_altar', 'closed'), 'chest': ('chest', 'closed'), 'lamp': ('crypt_lamp', 'burn'), 'vine': ('crypt_vine', 'idle'),
          'rubble': ('crypt_rubble', 'idle'), 'crystal': ('crypt_crystal', 'idle'), 'spring': ('crypt_spring', 'glow')}
SIZE = {'stairs': (2, 2), 'stairs_down': (2, 2), 'stairs_up': (2, 2), 'altar': (2, 2), 'spring': (2, 2), 'bigchest': (2, 2)}


def render(reg, crop, scale, frame, MAN):
    T, w, h, ob = reg['terrain'], reg['w'], reg['h'], reg['objects']
    get = lambda x, y: T[y][x] if 0 <= x < w and 0 <= y < h else 'B'
    rooms, floors = ob['rooms'], ob.get('floors', {})
    rect = {}
    def floor_of(x, y):
        for rid, (rx, ry, rw, rh) in rooms.items():
            if rx <= x < rx + rw and ry <= y < ry + rh: return floors.get(rid, 1)
        return 1
    h2 = lambda x, y, s: (((x * 374761393 + y * 668265263 + s * 1442695041) & 0xFFFFFFFF) ^ 0x5bd1e995) / 4294967296.0 % 1.0
    secret = {tuple(d['crack']) for d in ob['doors']['list'] if d['state'] == 'secret'}
    x0, y0, cw, chh = crop if crop else (0, 0, w, h)
    im = Image.new('RGBA', (cw * 16, chh * 16), (24, 20, 37, 255))
    def tile(sheet, anim, X, Y, tint=None):
        t = frame(sheet, anim) if sheet in MAN else None
        if t is None:
            return False
        if tint: t = t.copy(); t.putdata([(min(255, int(p[0] * tint[0])), min(255, int(p[1] * tint[1])), min(255, int(p[2] * tint[2])), p[3]) for p in t.getdata()])
        im.alpha_composite(t, ((X - x0) * 16, (Y - y0) * 16)); return True
    def stand(X, Y, rgb, label=None):
        ImageDraw.Draw(im).rectangle([(X - x0) * 16, (Y - y0) * 16, (X - x0) * 16 + 15, (Y - y0) * 16 + 15], fill=rgb)
    for Y in range(y0, y0 + chh):
        for X in range(x0, x0 + cw):
            ch = get(X, Y)
            sh = 'crypt2_tiles' if floor_of(X, Y) == 2 else 'crypt_tiles'
            if sh not in MAN: sh = 'crypt_tiles'
            tint = (0.8, 1.0, 0.95) if sh == 'crypt_tiles' and floor_of(X, Y) == 2 else None
            if ch in WALLS:
                below = get(X, Y + 1) in WALLS
                a = 'wall_top' if below else ('wall_face_b' if h2(X, Y, 41) < 0.18 else 'wall_face')
                tile(sh, a, X, Y, tint)
                if ch == 'C' and (X, Y) in secret:
                    if not tile('crypt2_tiles' if floor_of(X, Y) == 2 else 'crypt_cracked', 'cracked_wall' if floor_of(X, Y) == 2 else 'b1', X, Y):
                        ImageDraw.Draw(im).line([((X - x0) * 16 + 6, (Y - y0) * 16), ((X - x0) * 16 + 9, (Y - y0) * 16 + 15)], fill=(24, 20, 37))
                continue
            if ch == '~':
                if not tile(sh, 'water', X, Y): stand(X, Y, (18, 78, 137))
            elif ch == 'O':
                if not tile(sh, 'pit', X, Y): stand(X, Y, (10, 8, 20))
            else:
                if get(X, Y - 1) in WALLS: tile(sh, 'floor_shadow', X, Y, tint)
                else:
                    hv = h2(X, Y, 43)
                    tile(sh, 'floor_crack' if hv < 0.05 else 'floor_a' if hv < 0.55 else 'floor_b', X, Y, tint)
                if ch == 'x':
                    if not tile(sh, 'crumble', X, Y): stand(X, Y, (154, 120, 96))
                if ch == 'u':
                    d = ImageDraw.Draw(im); px, py = (X - x0) * 16, (Y - y0) * 16
                    d.rectangle([px + 1, py + 1, px + 14, py + 14], outline=(44, 232, 245))
    dr = ImageDraw.Draw(im)
    for f in ob['furniture']['list']:
        k, fw, fh = f['kind'], *SIZE.get(f['kind'], (1, 1))
        if not (x0 - 3 <= f['x'] < x0 + cw + 3 and y0 - 3 <= f['y'] < y0 + chh + 3): continue
        px, py = (f['x'] - x0) * 16, (f['y'] - y0) * 16
        if k == 'peg':
            col = (228, 59, 68) if f['colour'] == 'red' else (0, 153, 219)
            dr.rectangle([px + 3, py + 3, px + 12, py + 12], fill=col, outline=(24, 20, 37)); continue
        if k in SPRITE and SPRITE[k][0] in MAN:
            s = frame(*SPRITE[k])
            if k in ('torch', 'lamp'): im.alpha_composite(s, (px + 8 - s.width // 2, py + 8 - s.height // 2))
            elif k in ('statue', 'pot'): im.alpha_composite(s, (px + 8 - s.width // 2, py + 16 - s.height))
            else: im.alpha_composite(s, (px + 8 * fw - s.width // 2, py + 8 * fh - s.height // 2))
            if f.get('hidden') and k != 'stairs_down': dr.rectangle([px, py, px + fw * 16 - 1, py + fh * 16 - 1], outline=(255, 255, 255))
            continue
        fill, label = BOX.get(k, ((255, 0, 255), k[:2]))
        if k == 'stairs_down':   # sits under the altar: a dark outline inside it
            dr.rectangle([px + 4, py + 4, px + fw * 16 - 5, py + fh * 16 - 5], outline=(255, 255, 255)); continue
        dr.rectangle([px + 1, py + 1, px + fw * 16 - 2, py + fh * 16 - 2], fill=fill, outline=(24, 20, 37))
        txt = {'e': '>', 'w': '<', 's': 'v', 'n': '^'}[f['dir']] if k == 'blade' else label
        dr.text((px + 3, py + 3), txt, fill=(24, 20, 37) if sum(fill) > 300 else (255, 255, 255))
        if f.get('hidden'): dr.rectangle([px, py, px + fw * 16 - 1, py + fh * 16 - 1], outline=(255, 255, 255))
    for d in ob['doors']['list']:
        if d['state'] in ('locked', 'bigkey'):
            w_, h_ = (2, 3) if d['dir'] == 'v' else (2, 2)
            px, py = (d['x'] - x0) * 16, (d['y'] - y0) * 16
            col = (254, 231, 97) if d['state'] == 'locked' else (254, 174, 52)
            dr.rectangle([px, py, px + w_ * 16 - 1, py + h_ * 16 - 1], outline=col)
            dr.rectangle([px + 1, py + 1, px + w_ * 16 - 2, py + h_ * 16 - 2], outline=col)
    for sp in ob['spawns']['list']:
        px, py = (sp['x'] - x0) * 16 + 8, (sp['y'] - y0) * 16 + 8
        col = {'skeleton': (255, 255, 255), 'ghost': (44, 232, 245), 'gravekeeper': (228, 59, 68)}.get(sp['type'], (255, 0, 255))
        dr.ellipse([px - 5, py - 5, px + 5, py + 5], outline=col, width=2)
    if scale != 1:
        im = im.resize((int(im.width * scale), int(im.height * scale)), Image.NEAREST if scale > 1 else Image.BOX)
    return im


if __name__ == '__main__':
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import render_region as RR
    reg = json.load(open(os.path.join(ROOT, 'demo', 'regions', 'crypt.json')))
    which = sys.argv[1] if len(sys.argv) > 1 else 'all'
    scale = float(sys.argv[2]) if len(sys.argv) > 2 else 2
    rooms = reg['objects']['rooms']
    out = os.path.join(ROOT, 'scratch', 'crypt_depths'); os.makedirs(out, exist_ok=True)
    if which in ('b1', 'b2'):
        fl = 1 if which == 'b1' else 2
        rs = [v for k, v in rooms.items() if reg['objects']['floors'][k] == fl]
        crop = (0, min(v[1] for v in rs), 90, max(v[1] + v[3] for v in rs) - min(v[1] for v in rs))
        names = [(which, crop)]
    elif which == 'all':
        names = [(k, tuple(v)) for k, v in rooms.items()]
    else:
        names = [(which, tuple(rooms[which]))]
    for name, crop in names:
        im = render(reg, crop, scale, RR.frame, RR.MAN).convert('RGB')
        p = os.path.join(out, 'view_%s.png' % name); im.save(p); print('wrote', p, im.size)
    if RR.MISSING: print('MISSING ART:', ', '.join(sorted(RR.MISSING)))
