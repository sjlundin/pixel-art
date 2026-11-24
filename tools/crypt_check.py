"""Reachability and solvability checks for tools/regions/crypt.py (run by `python tools/regions/crypt.py`).

mapkit's own check treats every tile that is not SOLID as walkable, which is wrong for a gated dungeon (pits,
deep water, locked doors, cracked walls, two floors joined only by stairs). This module walks the composed region
the way the game will: it models the keys and switches as stages and asserts the design's order of progress, then
solves the ossuary's push puzzle and the bell hall's peg route by search.
"""
from collections import deque

SIZE = {'stairs': (2, 2), 'stairs_down': (2, 2), 'stairs_up': (2, 2), 'altar': (2, 2), 'spring': (2, 2), 'bigchest': (2, 2)}
STATIC_SOLID = {'pot', 'statue', 'chest', 'bigchest', 'brazier', 'orb', 'lever', 'tablet', 'rack', 'pew', 'shelf', 'bell', 'crystal'}
ON_WALL = {'torch', 'banner', 'lamp', 'vine'}
D4 = ((1, 0), (-1, 0), (0, 1), (0, -1))


def foot(f):
    w, h = SIZE.get(f['kind'], (1, 1))
    return [(f['x'] + dx, f['y'] + dy) for dy in range(h) for dx in range(w)]


def door_foot(d):
    w, h = (2, 3) if d['dir'] == 'v' else (2, 2)
    return [(d['x'] + dx, d['y'] + dy) for dy in range(h) for dx in range(w)]


class World:
    def __init__(s, r, rooms, doors, furniture):
        s.r, s.rooms, s.doors, s.furniture = r, rooms, doors, furniture
        s.solid = set()
        for f in furniture:
            if f['kind'] in STATIC_SOLID:
                s.solid.update(foot(f))
        s.dtile = {}
        for d in doors:
            for t in door_foot(d): s.dtile[t] = d
        s.pegs = [(f, (f['x'], f['y'])) for f in furniture if f['kind'] == 'peg']
        s.links = {}
        for f in furniture:
            if f['kind'] in ('stairs_down', 'stairs_up'):
                for t in foot(f): s.links[t] = tuple(f['arrive'])

    def room_of(s, x, y):
        for rid, (rx, ry, rw, rh) in s.rooms.items():
            if rx <= x < rx + rw and ry <= y < ry + rh: return rid
        return None

    def passable(s, x, y, opens, drained, red_up=None):
        r = s.r
        if not r.inb(x, y): return False
        d = s.dtile.get((x, y))
        if d is not None:
            return d['state'] == 'open' or d['id'] in opens
        ch = r.get(x, y)
        if ch in 'BCO': return False
        if ch == '~' and not drained: return False
        if (x, y) in s.solid: return False
        if red_up is not None:
            for f, t in s.pegs:
                if t == (x, y) and (f['colour'] == 'red') == red_up: return False
        return True

    def reach(s, starts, opens=frozenset(), drained=False, red_up=None, extra_block=()):
        seen, q = set(), deque()
        for t in starts:
            if s.passable(*t, opens, drained, red_up): seen.add(t); q.append(t)
        while q:
            x, y = q.popleft()
            nxt = [(x + dx, y + dy) for dx, dy in D4]
            if (x, y) in s.links: nxt.append(s.links[(x, y)])
            for t in nxt:
                if t in seen or t in extra_block or not s.passable(*t, opens, drained, red_up): continue
                seen.add(t); q.append(t)
        return seen

    def touches(s, seen, tiles):
        return any(t in seen or any((t[0] + dx, t[1] + dy) in seen for dx, dy in D4) for t in tiles)


def solve_ossuary(w, hero, plates, blocks, cap=200000):
    """push-puzzle search (weighted A*): states are block sets plus the hero's reachable region; min-ish pushes or None"""
    import heapq, itertools
    walls = lambda t: not w.r.inb(*t) or w.r.get(*t) in 'BCO~' or t in w.solid
    room = w.rooms['ossuary']
    inroom = lambda t: room[0] < t[0] < room[0] + room[2] - 1 and room[1] + 1 < t[1] < room[1] + room[3] - 1
    free = lambda t, bl: inroom(t) and not walls(t) and t not in bl
    def region(h, bl):
        seen, q = {h}, deque([h])
        while q:
            x, y = q.popleft()
            for dx, dy in D4:
                t = (x + dx, y + dy)
                if t not in seen and free(t, bl): seen.add(t); q.append(t)
        return seen
    # per-plate push distance of a lone block, by reverse search in the empty room (also the "can still win" squares)
    dist = []
    for p in plates:
        dm = {p: 0}; q0 = deque([p])
        while q0:
            t = q0.popleft()
            for dx, dy in D4:
                src, stand = (t[0] - dx, t[1] - dy), (t[0] - 2 * dx, t[1] - 2 * dy)
                if src not in dm and free(src, ()) and free(stand, ()): dm[src] = dm[t] + 1; q0.append(src)
        dist.append(dm)
    good = set().union(*[set(d) for d in dist])
    big = 99
    def h(bl):
        best = big * 2
        for a, b in itertools.permutations(bl, 2):
            best = min(best, dist[0].get(a, big) + dist[1].get(b, big))
        return best
    start = frozenset(blocks)
    reg = region(hero, start)
    seen = {(start, min(reg))}
    tick = itertools.count()
    q = [(2 * h(start), next(tick), start, reg, 0)]
    plates = set(plates)
    while q:
        _, _, bl, reg, n = heapq.heappop(q)
        if plates <= bl: return n
        for b in bl:
            for dx, dy in D4:
                stand, dest = (b[0] - dx, b[1] - dy), (b[0] + dx, b[1] + dy)
                if stand in reg and free(dest, bl) and dest in good:
                    nb = frozenset((bl - {b}) | {dest})
                    nreg = region(b, nb)
                    key = (nb, min(nreg))
                    if key in seen: continue
                    seen.add(key); heapq.heappush(q, (n + 1 + 2 * h(nb), next(tick), nb, nreg, n + 1))
        if len(seen) > cap: return None
    return None


def peg_route(w, starts, orbs, chests):
    """fewest orb hits needed to touch a chest from `starts` (bell hall): state = (red raised?, hero tile)"""
    pegtiles = {t for _, t in w.pegs}
    opens = frozenset()
    best = None
    q = deque([(True, t, 0) for t in starts])
    seen = set()
    while q:
        red_up, t, n = q.popleft()
        if (red_up, t) in seen: continue
        seen.add((red_up, t))
        reach = w.reach([t], opens, True, red_up)
        if w.touches(reach, chests): return n
        for o in orbs:
            for dx, dy in D4:
                hit = (o[0] + dx, o[1] + dy)
                if hit in reach and hit not in pegtiles: q.append((not red_up, hit, n + 1)); break
    return best


def run(r, rooms, doors, furniture, spawns, start, root, report):
    bad = []
    def check(cond, msg):
        if not cond: bad.append(msg)
    w = World(r, rooms, doors, furniture)
    # ---- structure: rooms disjoint, floors apart, every object where it belongs
    ids = list(rooms)
    for i, a in enumerate(ids):
        for b in ids[i + 1:]:
            ax, ay, aw, ah = rooms[a]; bx, by, bw, bh = rooms[b]
            check(ax + aw <= bx or bx + bw <= ax or ay + ah <= by or by + bh <= ay, f'rooms overlap: {a} {b}')
    seen_tiles = {}
    for f in furniture:
        k = f['kind']
        rx, ry, rw, rh = rooms[f['room']]
        for t in foot(f):
            check(rx <= t[0] < rx + rw and ry <= t[1] < ry + rh, f'{k} at {t} outside room {f["room"]}')
            ch = r.get(*t)
            if k in ON_WALL: check(ch == 'B', f'{k} at {t} not on a wall tile ({ch})')
            else:
                check(ch not in 'BCO', f'{k} at {t} sits on {ch}')
                if k != 'stairs_down':
                    check(t not in seen_tiles, f'{k} at {t} overlaps {seen_tiles.get(t)}')
                    seen_tiles[t] = k
    for d in doors:
        a, b = d['rooms']
        fp = door_foot(d)
        for t in fp:
            check(r.get(*t) == ('C' if d['state'] == 'secret' else 'D'), f'door {d["id"]} tile {t} is {r.get(*t)}')
        if d['dir'] == 'v':
            front = [(d['x'], d['y'] - 1), (d['x'] + 1, d['y'] - 1), (d['x'], d['y'] + 3), (d['x'] + 1, d['y'] + 3)]
        else:
            front = [(d['x'] - 1, d['y']), (d['x'] - 1, d['y'] + 1), (d['x'] + 2, d['y']), (d['x'] + 2, d['y'] + 1)]
        for t in front:
            ok = r.get(*t) in 'Du' or (r.get(*t) == '~' and d['id'] == 'cistern-pit')
            check(ok and t not in w.solid, f'door {d["id"]}: the tile before it {t} is {r.get(*t)}/blocked')
    # ---- the staged walk
    stages = [
        ('S0 nothing', set(), False,
         {'entry', 'hall', 'armory', 'chapel', 'bells', 'landing', 'cistern', 'gallery'},
         {'ossuary', 'reliquary', 'vault', 'pit', 'warden', 'spring'}),
        ('S1 +key 1', {'ossuary-hall'}, False, {'ossuary'}, {'reliquary', 'vault', 'pit', 'warden', 'spring'}),
        ('S2 +secrets', {'ossuary-hall', 'reliquary-ossuary', 'spring-gallery'}, False, {'reliquary', 'spring'}, {'vault', 'pit', 'warden'}),
        ('S3 +key 2', {'ossuary-hall', 'reliquary-ossuary', 'spring-gallery', 'vault-cistern'}, False, {'vault'}, {'pit', 'warden'}),
        ('S4 +drained', {'ossuary-hall', 'reliquary-ossuary', 'spring-gallery', 'vault-cistern'}, True, {'pit'}, {'warden'}),
        ('S5 +big key', {d['id'] for d in doors}, True, {'warden'}, set()),
    ]
    entry_start = (start['x'], start['y'])
    have, first = set(), {}
    print('  reachability by stage:')
    reach_by = {}
    for name, opens, drained, must, mustnot in stages:
        seen = w.reach([entry_start], frozenset(opens), drained)
        reach_by[name] = seen
        got = {w.room_of(*t) for t in seen}
        have |= got
        print(f'    {name:14s} rooms {len(got & set(rooms)):2d}/14  new: {sorted(got & set(rooms) - set(first))}')
        for rid in got:
            first.setdefault(rid, name)
        for rid in must: check(rid in got, f'{name}: {rid} should be reachable')
        for rid in mustnot: check(rid not in got, f'{name}: {rid} should NOT be reachable yet')
    check(set(rooms) <= have, f'never reached: {sorted(set(rooms) - have)}')
    # ---- every interactable is reachable, and when
    expect = {('chest', 'armory'): 'S0', ('chest', 'bells'): 'S0', ('chest', 'gallery'): 'S0', ('chest', 'ossuary'): 'S1',
              ('chest', 'reliquary'): 'S2', ('chest', 'spring'): 'S2', ('lever', 'vault'): 'S3', ('bigchest', 'pit'): 'S4',
              ('altar', 'chapel'): 'S0', ('tablet', 'entry'): 'S0', ('orb', 'bells'): 'S0', ('spring', 'spring'): 'S2'}
    print('  interactables (first stage they can be touched):')
    for f in furniture:
        if f['kind'] in ('chest', 'bigchest', 'lever', 'altar', 'tablet', 'orb', 'spring', 'plate', 'brazier', 'sarcophagus', 'stairs_up'):
            when = next((name for name, *_ in stages if w.touches(reach_by[name], foot(f))), None)
            tag = expect.get((f['kind'], f['room']))
            print(f'    {f["kind"]:12s} {f["room"]:10s} {when[:2] if when else "NEVER"}')
            check(when is not None, f'{f["kind"]} in {f["room"]} at ({f["x"]},{f["y"]}) is never reachable')
            if tag and when: check(when[:2] == tag, f'{f["kind"]} in {f["room"]}: first at {when[:2]}, designed for {tag}')
    # ---- stairs link both ways
    for f in furniture:
        if f['kind'] in ('stairs_down', 'stairs_up'):
            ax, ay = f['arrive']
            check(w.room_of(ax, ay) == f['to'], f'{f["kind"]} arrives outside {f["to"]}')
            check(w.passable(ax, ay, set(), False), f'{f["kind"]} arrival tile is not floor')
    # ---- the ossuary's push puzzle
    plates = [(f['x'], f['y']) for f in furniture if f['kind'] == 'plate']
    blocks = [(f['x'], f['y']) for f in furniture if f['kind'] == 'sarcophagus']
    od = next(d for d in doors if d['id'] == 'ossuary-hall')
    n = solve_ossuary(w, (od['x'] - 1, od['y']), plates, blocks)
    print(f'  ossuary push puzzle: {"solvable in %d pushes" % n if n is not None else "NOT SOLVABLE"}')
    check(n is not None, 'ossuary push puzzle is not solvable')
    # ---- the bell hall's pegs
    bx, by, bw, bh = rooms['bells']
    orbs = [(f['x'], f['y']) for f in furniture if f['kind'] == 'orb' and f['room'] == 'bells']
    chest = [foot(f)[0] for f in furniture if f['kind'] == 'chest' and f['room'] == 'bells']
    west = peg_route(w, [(bx + 1, by + 8)], orbs, chest)
    south = peg_route(w, [(bx + 11, by + 15)], orbs, chest)
    print(f'  bell hall: orb hits to the chest: from the west {west}, from the south {south}')
    check(west == 2 and south == 2, f'bell hall wants two toggles from both doors, got {west}/{south}')
    # ---- the gallery: pit blocks the straight line, the causeway is the only way
    gx, gy = rooms['gallery'][:2]
    nox = w.reach([(gx + 2, gy + 8)], frozenset(), True)
    print(f'  gallery: landing reaches the chest platform: {w.touches(nox, [(gx + 26, gy + 8)])}')
    # ---- mapkit's own legend / top-floor check (B1 rooms that need no gate)
    ex, ey = rooms['entry'][:2]
    targets = {rid: (rooms[rid][0] + 14, rooms[rid][1] + 8) for rid in ('entry', 'hall', 'armory', 'chapel') if True}
    targets['entry'] = (ex + 15, ey + 11)
    ok = report(r, entry_start, {k: v for k, v in targets.items() if k != 'hall'} | {'hall': (rooms['hall'][0] + 8, rooms['hall'][1] + 8)}, root, 4)
    if bad:
        print('  CRYPT PROBLEMS:')
        for b in bad: print('    ', b)
    else:
        print('  crypt checks: all stages, interactables, puzzles ok')
    return ok and not bad
