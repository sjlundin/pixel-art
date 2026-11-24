"""mapkit - tile-resolution map authoring for Meadow Survivors.

Every region is a hand-composed Python script (see tools/regions/) that calls these brushes.
One call = one deliberate decision, positioned by hand; nothing is scattered by noise except
grass detail. Output is a JSON region file the game loads, plus a preview PNG to judge by eye.

Why not a text grid: a 176x100 region is 17600 characters per layer, which nobody edits twice.
Brushes keep the composition editable ("move the orchard eight tiles west") while still being
authored rather than generated.

Terrain legend (one char per tile; solidity lives in SOLID):
  G grass          , flowery grass    ' tall grass         o orchard grass (petals)
  p dirt path      c cobble           q plaza flagstone    S stone stair
  w deep water     ~ shallow water    = bridge deck
  X cliff (solid)  R bare rock        M masonry (solid)    h hedge (solid)
  f crop field     F forest floor (solid, canopy above)    s sand
  D crypt floor    u crypt rune floor B crypt wall (solid)
Props are anchored by name at a tile: prop(x, y, "oak").
"""
import json, math, os, sys

SOLID = set('XMhFw#BC')        # blocks walking (C: the crypt's cracked wall, solid until broken)
WATER = set('w~')
LEGEND = set("G,'opcqSw~=XRMhfFsd#DBuOxCW")   # crypt: O pit, x crumbling floor, C cracked wall ('~' is its deep water), W wet floor (drained basin, puddle)

# preview colours, roughly what the real tiles will read as at 1:1
COL = {
    'G': (99, 199, 77), ',': (123, 209, 91), "'": (62, 137, 72), 'o': (140, 205, 120),
    'p': (228, 166, 114), 'c': (139, 155, 180), 'q': (192, 203, 220), 'S': (192, 203, 220),
    'w': (18, 78, 137), '~': (0, 153, 219), '=': (184, 111, 80),
    'X': (90, 105, 136), 'R': (139, 155, 180), 'M': (192, 203, 220), 'h': (38, 92, 66),
    'f': (254, 231, 97), 'F': (26, 62, 46), 's': (245, 203, 160), 'd': (116, 63, 57),
    '#': (58, 68, 102), 'D': (90, 105, 136), 'W': (62, 82, 120), 'u': (44, 232, 245), 'B': (38, 43, 68),
    'O': (10, 8, 20), 'x': (154, 120, 96), 'C': (80, 70, 96),
}
PROP_COL = {   # preview dots; the game draws real sprites
    'oak': (38, 92, 66), 'willow': (62, 137, 72), 'blossom': (246, 117, 122), 'pine': (26, 62, 46),
    'bush': (62, 137, 72), 'rock': (139, 155, 180), 'menhir': (192, 203, 220), 'sign': (184, 111, 80),
    'lamp': (254, 231, 97), 'well': (139, 155, 180), 'haystack': (254, 174, 52), 'cart': (184, 111, 80),
    'fountain': (44, 232, 245), 'statue': (255, 255, 255), 'barrel': (184, 111, 80), 'crate': (184, 111, 80),
    'waystone': (44, 232, 245), 'beacon': (254, 174, 52), 'vault': (254, 231, 97), 'campfire': (254, 174, 52),
    'chest': (254, 231, 97), 'gate': (228, 59, 68), 'greatgate': (228, 59, 68),
}
BIG = {   # props drawn from a sprite wider/taller than one tile: name -> (w, h) in tiles, for preview only
    'oak': (2, 2), 'willow': (2, 2), 'blossom': (2, 2), 'pine': (2, 2), 'fountain': (1, 1),
}


def h2(x, y, s=0):
    """deterministic hash -> 0..1"""
    n = (x * 374761393 + y * 668265263 + s * 1442695041) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    n ^= n >> 16
    return (n & 0xFFFFFFFF) / 4294967296.0


class Region:
    def __init__(self, key, name, w, h, base='G'):
        self.key, self.name, self.w, self.h = key, name, w, h
        self.t = [[base] * w for _ in range(h)]
        self.props = []          # (x, y, name)
        self.objects = {}        # named gameplay anchors
        self.notes = []

    # ---------- low level ----------
    def inb(self, x, y):
        return 0 <= x < self.w and 0 <= y < self.h

    def set(self, x, y, ch):
        if self.inb(x, y):
            self.t[y][x] = ch

    def get(self, x, y):
        return self.t[y][x] if self.inb(x, y) else 'X'

    def rect(self, x0, y0, x1, y1, ch):
        for y in range(min(y0, y1), max(y0, y1) + 1):
            for x in range(min(x0, x1), max(x0, x1) + 1):
                self.set(x, y, ch)
        return self

    def border(self, x0, y0, x1, y1, ch):
        for x in range(x0, x1 + 1):
            self.set(x, y0, ch); self.set(x, y1, ch)
        for y in range(y0, y1 + 1):
            self.set(x0, y, ch); self.set(x1, y, ch)
        return self

    # ---------- shape brushes ----------
    def blob(self, cx, cy, rx, ry, ch, seed=0, wobble=0.22, only=None):
        """organic ellipse: per-angle radius modulated by hash, so no shape reads as a circle"""
        rmax = int(max(rx, ry) * (1 + wobble)) + 2
        for y in range(cy - rmax, cy + rmax + 1):
            for x in range(cx - rmax, cx + rmax + 1):
                if not self.inb(x, y):
                    continue
                dx, dy = x - cx, y - cy
                a = math.atan2(dy, dx)
                k = 1 + wobble * (math.sin(a * 3 + seed) * 0.6 + math.sin(a * 5 - seed * 2) * 0.4)
                if (dx / (rx * k)) ** 2 + (dy / (ry * k)) ** 2 <= 1:
                    if only is None or self.get(x, y) in only:
                        self.set(x, y, ch)
        return self

    def path(self, pts, width, ch, wobble=0.0, seed=0, only=None):
        """polyline with thickness; width in tiles (odd looks best). Points are (x, y)."""
        dense = []
        for i in range(len(pts) - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            n = max(abs(x1 - x0), abs(y1 - y0)) * 2 + 1
            for s in range(n + 1):
                dense.append((x0 + (x1 - x0) * s / n, y0 + (y1 - y0) * s / n))
        for i, (fx, fy) in enumerate(dense):
            wob = 0.0
            if wobble:
                wob = math.sin(i * 0.13 + seed) * wobble + math.sin(i * 0.041 + seed * 3) * wobble * 0.7
            cx, cy = int(round(fx + wob)), int(round(fy + wob * 0.6))
            r = width / 2.0
            rr = int(r) + 1
            for y in range(cy - rr, cy + rr + 1):
                for x in range(cx - rr, cx + rr + 1):
                    if (x - cx) ** 2 + (y - cy) ** 2 <= r * r:
                        if only is None or self.get(x, y) in only:
                            self.set(x, y, ch)
        return self

    def speckle(self, x0, y0, x1, y1, ch, chance, seed=0, on=None):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if not self.inb(x, y):
                    continue
                if on and self.get(x, y) not in on:
                    continue
                if h2(x, y, seed) < chance:
                    self.set(x, y, ch)
        return self

    # ---------- props ----------
    def prop(self, x, y, name):
        self.props.append((int(x), int(y), name))
        return self

    def scatter(self, x0, y0, x1, y1, name, chance, seed=0, on=None, spacing=2):
        """props on a jittered lattice so nothing overlaps and nothing looks like a grid"""
        taken = set()
        for y in range(y0, y1 + 1, spacing):
            for x in range(x0, x1 + 1, spacing):
                jx = x + int(h2(x, y, seed) * spacing)
                jy = y + int(h2(x, y, seed + 91) * spacing)
                if not self.inb(jx, jy) or (jx, jy) in taken:
                    continue
                if on and self.get(jx, jy) not in on:
                    continue
                if h2(jx, jy, seed + 7) < chance:
                    taken.add((jx, jy))
                    self.prop(jx, jy, name)
        return self

    def rows_of(self, x0, y0, x1, y1, name, dx=3, dy=3, jitter=0, seed=0, on=None):
        """orderly planting: orchards, crop rows, avenues"""
        for j, y in enumerate(range(y0, y1 + 1, dy)):
            off = (dx // 2) if (j % 2 and jitter == 0) else 0
            for x in range(x0 + off, x1 + 1, dx):
                px, py = x, y
                if jitter:
                    px += int(h2(x, y, seed) * (jitter * 2 + 1)) - jitter
                    py += int(h2(x, y, seed + 3) * (jitter * 2 + 1)) - jitter
                if self.inb(px, py) and (not on or self.get(px, py) in on):
                    self.prop(px, py, name)
        return self

    def ring(self, cx, cy, rx, ry, name, n=12, skip=(), seed=0):
        for i in range(n):
            if i in skip:
                continue
            a = i / n * math.tau
            self.prop(round(cx + math.cos(a) * rx), round(cy + math.sin(a) * ry), name)
        return self


    def fringe(self, name, chance=0.7, spacing=2, seed=0, mass='F', depth=1):
        """Props on solid `mass` tiles that touch open ground, so a forest reads as trees rather than
        a wall. `depth` adds rows further in, which gives the canopy a silhouette against the sky."""
        for y in range(0, self.h, spacing):
            for x in range(0, self.w, spacing):
                jx = x + int(h2(x, y, seed) * spacing)
                jy = y + int(h2(x, y, seed + 41) * spacing)
                if not self.inb(jx, jy) or self.get(jx, jy) not in mass:
                    continue
                d = None
                for k in range(1, depth + 2):
                    if any(self.get(jx + dx * k, jy + dy * k) not in SOLID
                           for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                        d = k
                        break
                if d is None:
                    continue
                if h2(jx, jy, seed + 7) < chance / d:
                    self.prop(jx, jy, name)
        return self

    def edge_of(self, ch, other):
        """tiles of `ch` that touch `other`; used to line a shore or a wall"""
        out = []
        for y in range(self.h):
            for x in range(self.w):
                if self.t[y][x] != ch:
                    continue
                if any(self.get(x + dx, y + dy) in other for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                    out.append((x, y))
        return out

    def obj(self, key, **kw):
        self.objects[key] = kw
        return self

    # ---------- checks ----------
    def walkable_from(self, sx, sy):
        seen = [[False] * self.w for _ in range(self.h)]
        stack = [(sx, sy)]
        seen[sy][sx] = True
        n = 1
        while stack:
            x, y = stack.pop()
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                xx, yy = x + dx, y + dy
                if not self.inb(xx, yy) or seen[yy][xx] or self.get(xx, yy) in SOLID:
                    continue
                seen[yy][xx] = True
                n += 1
                stack.append((xx, yy))
        return seen, n

    def check(self, start, targets):
        bad = []
        for y in range(self.h):
            for x in range(self.w):
                if self.t[y][x] not in LEGEND:
                    bad.append(('legend', x, y, self.t[y][x]))
        seen, n = self.walkable_from(*start)
        for name, (x, y) in targets.items():
            if not self.inb(x, y) or not seen[y][x]:
                bad.append(('unreachable', name, x, y))
        walk = sum(1 for y in range(self.h) for x in range(self.w) if self.t[y][x] not in SOLID)
        return bad, n, walk

    # ---------- output ----------
    def to_json(self):
        return {
            'key': self.key, 'name': self.name, 'w': self.w, 'h': self.h,
            'terrain': [''.join(r) for r in self.t],
            'props': [[x, y, n] for x, y, n in self.props],
            'objects': self.objects,
            'landscape': getattr(self, 'landscape', []),
        }

    def save(self, root):
        """Write demo/regions/<key>.json: one terrain row, prop, object or landscape cell per line, so a
        change to the composition shows as a readable diff instead of a rewritten one-line blob."""
        p = os.path.join(root, 'demo', 'regions', self.key + '.json')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        d = self.to_json()
        compact = lambda v: json.dumps(v, separators=(',', ':'), ensure_ascii=False)
        lines = []
        for k, v in d.items():
            if isinstance(v, list) and v and isinstance(v[0], (list, dict, str)):
                lines.append('%s:[\n%s\n]' % (compact(k), ',\n'.join('  ' + compact(x) for x in v)))
            elif isinstance(v, dict) and v:
                lines.append('%s:{\n%s\n}' % (compact(k), ',\n'.join('  %s:%s' % (compact(kk), compact(vv)) for kk, vv in v.items())))
            else:
                lines.append('%s:%s' % (compact(k), compact(v)))
        with open(p, 'w', encoding='utf-8', newline='\n') as f:
            f.write('{\n' + ',\n'.join(lines) + '\n}\n')
        return p

    def preview(self, root, scale=4, grid=True, name=None):
        from PIL import Image, ImageDraw
        W, H = self.w * scale, self.h * scale
        im = Image.new('RGB', (W, H), (24, 20, 37))
        d = ImageDraw.Draw(im)
        for y in range(self.h):
            for x in range(self.w):
                ch = self.t[y][x]
                c = COL.get(ch, (255, 0, 255))
                if ch in 'G,o' and h2(x, y, 5) < 0.18:      # grass variation, as the tiles will have
                    c = tuple(max(0, v - 12) for v in c)
                d.rectangle([x * scale, y * scale, (x + 1) * scale - 1, (y + 1) * scale - 1], fill=c)
        for (x, y, n) in self.props:
            c = PROP_COL.get(n, (255, 0, 255))
            bw, bh = BIG.get(n, (1, 1))
            x0 = (x - (bw - 1) / 2) * scale
            y0 = (y - (bh - 1)) * scale
            d.rectangle([x0, y0, x0 + bw * scale - 1, y0 + bh * scale - 1], fill=c)
            if n in ('waystone', 'beacon', 'vault', 'campfire', 'chest', 'gate', 'greatgate', 'fountain', 'statue'):
                d.rectangle([x0 - 1, y0 - 1, x0 + bw * scale, y0 + bh * scale], outline=(24, 20, 37))
        if grid:
            for sx in range(30, self.w, 30):
                d.line([(sx * scale, 0), (sx * scale, H)], fill=(24, 20, 37))
            for sy in range(17, self.h, 17):
                d.line([(0, sy * scale), (W, sy * scale)], fill=(24, 20, 37))
        p = os.path.join(root, 'scratch', (name or self.key) + '_preview.png')
        im.save(p)
        return p


def report(reg, start, targets, root, scale=4):
    bad, reach, walk = reg.check(start, targets)
    print(f'{reg.name}: {reg.w}x{reg.h} tiles, {reg.w*16}x{reg.h*16}px, '
          f'{reg.w/30:.1f}x{reg.h/17:.1f} screens, {len(reg.props)} props')
    print(f'  walkable {walk} tiles ({100*walk/(reg.w*reg.h):.0f}%), reachable from start {reach}')
    if bad:
        print('  PROBLEMS:')
        for b in bad[:20]:
            print('   ', b)
    else:
        print('  all objectives reachable, legend clean')
    print('  preview', reg.preview(root, scale))
    print('  region ', reg.save(root))
    return not bad
