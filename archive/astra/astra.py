"""astra.py - ARCHIVED (2026-09-14). The hand-off kit of the retired Astra art-director loop; `pack` still builds
labelled review panels (python archive/astra/astra.py pack <slug> <item>...), the mailbox commands are history.

Original description follows.

The hand-off kit between Claude (planning, code, pipeline) and Astra (aesthetics).

Astra is a ChatGPT conversation with no access to this repository, so everything it judges must be
handed over as images and everything it decides comes back as text. This tool makes both directions
cheap and repeatable:

  python tools/astra.py new <slug>                 start a numbered prompt in astra/outbox/
  python tools/astra.py pack <slug> <item>...      build the numbered image pack that prompt refers to
  python tools/astra.py copy <NNN|slug> [--brief]  put the prompt (optionally BRIEF.md first) on the clipboard
  python tools/astra.py reply <NNN|slug>           file the clipboard (Astra's answer) as astra/inbox/NNN-<slug>.md
  python tools/astra.py status                     which prompts still wait for a reply

Pack items (all scaled with nearest-neighbour so pixels stay crisp; append =Label to name a panel):
  screen:<region>:<tx>,<ty>              one 30x17-tile game screen, top-left tile tx,ty
  crop:<region>:<tx>,<ty>,<tw>,<th>      any tile rectangle of a region
  sprite:<name>[:<anim>]                 every frame of an anim (default: the first), side by side
  img:<path>                             an existing PNG, e.g. a screenshot saved through tools/serve.py
Options: --scale N (force one scale), --actors "hero@tx,ty;slime@tx,ty" (stand sprites on screens and
crops for scale, feet on the tile), --cols N (contact sheet columns), --bg grass|slate (sprite panels).

Every panel gets a label strip (number, name, source, scale) so Astra can say "panel 3". Output:
astra/packs/NNN-<slug>/NN-<label>.png per panel, sheet.png (contact sheet) and pack.md (the index to
paste into the prompt).
"""
import json, os, re, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))   # archive/astra/astra.py -> repo root
ASTRA = os.path.dirname(os.path.abspath(__file__))
OUTBOX, INBOX, PACKS = (os.path.join(ASTRA, d) for d in ('outbox', 'inbox', 'packs'))
TILE = 16
SCREEN = (30, 17)                      # tiles per 480x270 game screen
SLATE = (64, 72, 96, 255)
INK = (24, 20, 37, 255)


def die(msg):
    print('astra.py: ' + msg)
    sys.exit(1)


def slugify(s):
    s = re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')
    return s or 'untitled'


def numbered(folder):
    """{number: filename} for NNN-slug.md files / NNN-slug dirs in a folder."""
    out = {}
    if os.path.isdir(folder):
        for f in os.listdir(folder):
            m = re.match(r'^(\d{3})-(.+?)(\.md)?$', f)
            if m:
                out[int(m.group(1))] = f
    return out


def next_num():
    nums = list(numbered(OUTBOX)) + list(numbered(PACKS)) + list(numbered(INBOX))
    return (max(nums) if nums else 0) + 1


def resolve(ref):
    """'007' or 'some-slug' -> (num, slug) from the outbox; a bare slug that does not exist yet -> (None, slug)."""
    files = numbered(OUTBOX)
    if re.fullmatch(r'\d{1,3}', ref):
        n = int(ref)
        if n not in files:
            die('no outbox prompt number %03d' % n)
        return n, re.match(r'^\d{3}-(.+)\.md$', files[n]).group(1)
    slug = slugify(ref)
    for n, f in files.items():
        if f == '%03d-%s.md' % (n, slug):
            return n, slug
    return None, slug


# ------------------------------------------------------------------ prompts

TEMPLATE = """# {num} - {title}

To Astra. If this is a fresh conversation, paste `astra/BRIEF.md` first. Then this file, then upload the
images listed under Attached (the files in `astra/packs/{num}-{slug}/`).

## Why this matters

(one paragraph: what decision or judgement is needed and what it unblocks)

## What to look at

Attached: see `astra/packs/{num}-{slug}/pack.md` for the panel list.

## Questions

1.

## Reply format

Reply in exactly this structure so the answer can be filed as `astra/inbox/{num}-{slug}.md` and acted on
without interpretation. Refer to images by panel number. Where you want a pixel change, say which colour
(palette letter or hex), where, and why. Do not describe the current state back; go straight to the verdicts.

```
## Verdicts
1. <panel or topic> - <verdict in one sentence>

## Changes, most important first
- [P1|P2|P3] <what to change> - <where> - <why>

## Decisions
- <decision the code should follow from now on>

## Open questions for Claude
- <anything you need to know before deciding>
```
"""


def cmd_new(args):
    if not args:
        die('usage: new <slug or title>')
    title = ' '.join(args)
    slug = slugify(title)
    num = next_num()
    os.makedirs(OUTBOX, exist_ok=True)
    path = os.path.join(OUTBOX, '%03d-%s.md' % (num, slug))
    pretty = title if title != slug else slug.replace('-', ' ').capitalize()
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(TEMPLATE.format(num='%03d' % num, slug=slug, title=pretty))
    print('new prompt', os.path.relpath(path, ROOT))
    print('pack it with: python tools/astra.py pack %s <items...>' % slug)


# ------------------------------------------------------------------ packs

def load_pillow():
    try:
        from PIL import Image, ImageDraw, ImageFont
    except ImportError:
        die('Pillow is required (pip install pillow)')
    return Image, ImageDraw, ImageFont


_manifest = None


def manifest():
    global _manifest
    if _manifest is None:
        with open(os.path.join(ROOT, 'export', 'manifest.json'), encoding='utf-8') as f:
            _manifest = {m['name']: m for m in json.load(f)}
    return _manifest


def sprite_frames(name, anim=None):
    """[(PIL image, frame index)] for one anim of an exported sprite strip."""
    Image = load_pillow()[0]
    m = manifest().get(name)
    if not m:
        die('unknown sprite %r (not in export/manifest.json)' % name)
    anims = {a['name']: a for a in m['anims']}
    a = anims.get(anim or m['anims'][0]['name'])
    if not a:
        die('sprite %s has no anim %r (has %s)' % (name, anim, ', '.join(anims)))
    strip = Image.open(os.path.join(ROOT, 'export', name + '.png')).convert('RGBA')
    w, h = m['w'], m['h']
    return [(strip.crop((i * w, 0, (i + 1) * w, h)), i) for i in range(a['from'], a['to'] + 1)], a['name']


def region_image(key, crop, original=False):
    """Render a tile rectangle of a region with the real tiles (tools/render_region.py).
    original=True uses the pre-polish tiles in the fixed palette, ungraded."""
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import render_region as rr
    prev = getattr(rr, 'ORIGINAL', False)
    rr.ORIGINAL = original
    try:
        im = rr.render(key, crop, 1)
    finally:
        rr.ORIGINAL = prev
    if rr.MISSING:
        print('  warning, missing art:', ', '.join(sorted(rr.MISSING)))
        rr.MISSING.clear()
    return im.convert('RGBA')


def place_actors(im, crop, actors):
    """Stand sprites on a rendered crop, feet on the bottom of their tile, with the shared shadow."""
    Image = load_pillow()[0]
    x0, y0, tw, th = crop
    shadow = sprite_frames('shadow')[0][0][0] if 'shadow' in manifest() else None
    for name, tx, ty in actors:
        if not (x0 <= tx < x0 + tw and y0 <= ty < y0 + th):
            continue
        anim = 'idle' if name.startswith('hero') else None
        frames, _ = sprite_frames(name, anim)
        spr = frames[0][0]
        fx = (tx - x0) * TILE + TILE // 2 - spr.width // 2
        fy = (ty - y0) * TILE + TILE - spr.height
        if shadow is not None:
            im.alpha_composite(shadow, ((tx - x0) * TILE + TILE // 2 - shadow.width // 2, (ty - y0) * TILE + TILE - shadow.height // 2 - 1))
        im.alpha_composite(spr, (fx, fy))
    return im


def parse_actors(spec):
    out = []
    for part in filter(None, (p.strip() for p in (spec or '').split(';'))):
        m = re.fullmatch(r'([a-z0-9_]+)@(\d+),(\d+)', part)
        if not m:
            die('bad actor %r, want name@tx,ty' % part)
        out.append((m.group(1), int(m.group(2)), int(m.group(3))))
    return out


def auto_scale(w, kind):
    if kind == 'palette':
        return 1
    if kind == 'sprite':
        return 6
    if kind == 'img':
        return 1 if w >= 900 else max(1, min(4, 1440 // w))
    return max(1, min(4, 1440 // w))


def build_panel(item, opts, actors):
    """item string -> (image at 1x, kind, source description, default label)"""
    Image = load_pillow()[0]
    label = None
    if '=' in item:
        item, label = item.split('=', 1)
    kind, _, rest = item.partition(':')
    original = kind in ('oscreen', 'ocrop')          # o-prefix: the pre-polish tiles in the fixed palette
    if original:
        kind = kind[1:]
    note = ' (original fixed-palette tiles, ungraded)' if original else ''
    if kind == 'screen':
        key, _, pos = rest.partition(':')
        tx, ty = (int(v) for v in pos.split(','))
        crop = (tx, ty, SCREEN[0], SCREEN[1])
        im = place_actors(region_image(key, crop, original), crop, actors).crop((0, 0, 480, 270))   # the real screen is 480x270
        return im, kind, '%s screen, top-left tile %d,%d%s' % (key, tx, ty, note), label or 'screen-%d-%d%s' % (tx, ty, '-original' if original else '')
    if kind == 'crop':
        key, _, pos = rest.partition(':')
        crop = tuple(int(v) for v in pos.split(','))
        if len(crop) != 4:
            die('crop wants tx,ty,tw,th')
        im = place_actors(region_image(key, crop, original), crop, actors)
        return im, kind, '%s tiles %d,%d size %dx%d%s' % ((key,) + crop + (note,)), label or 'crop-%d-%d%s' % (crop[0], crop[1], '-original' if original else '')
    if kind == 'sprite':
        name, _, anim = rest.partition(':')
        frames, aname = sprite_frames(name, anim or None)
        gap = 2
        w = sum(f.width for f, _ in frames) + gap * (len(frames) + 1)
        h = max(f.height for f, _ in frames) + gap * 2
        bgname = opts.get('bg', 'slate')
        bg = SLATE if bgname == 'slate' else None
        im = Image.new('RGBA', (w, h), bg or (0, 0, 0, 0))
        if bg is None:  # grass backdrop: 'grass' = the fixed-palette meadow tile, 'landscape' = the graded ground
            tile = sprite_frames('mw_ground', 'grass1')[0][0][0] if bgname == 'landscape' else sprite_frames('tiles', 'grass1')[0][0][0]
            for y in range(0, h, TILE):
                for x in range(0, w, TILE):
                    im.alpha_composite(tile, (x, y))
        x = gap
        for f, _ in frames:
            im.alpha_composite(f, (x, h - gap - f.height))
            x += f.width + gap
        return im, kind, 'sprite %s, anim %s, %d frame%s at %dx%d' % (name, aname, len(frames), '' if len(frames) == 1 else 's', frames[0][0].width, frames[0][0].height), label or '%s-%s' % (name, aname)
    if kind == 'img':
        path = rest if os.path.isabs(rest) else os.path.join(ROOT, rest)
        if not os.path.isfile(path):
            die('no such image ' + rest)
        im = Image.open(path).convert('RGBA')
        source = os.path.relpath(path, ROOT).replace('\\', '/')
        k = im.width // 480
        if k > 1 and im.width == 480 * k and im.height == 270 * k:      # a game frame captured at an integer upscale
            im = im.resize((480, 270), Image.NEAREST)
            source += ' (game frame, captured at %dx, normalised)' % k
        return im, kind, source, label or os.path.splitext(os.path.basename(path))[0]
    if kind == 'palette':
        return palette_panel(rest), kind, 'palette ' + rest, label or 'palette-' + slugify(rest)
    die('unknown item kind %r (screen, crop, sprite, img, palette)' % kind)


def palette_entries(which):
    """[(letter, hex)] from tools/build.lua (fixed), the landscape override tables, or any .lua colors table."""
    if which == 'fixed':
        path, pat = os.path.join(ROOT, 'tools', 'build.lua'), r'(\w)="([0-9a-fA-F]{6,8})"'
        src = re.search(r'PAL\s*=\s*\{(.*?)\n\}', open(path, encoding='utf-8').read(), re.S).group(1)
    elif which == 'landscape':
        path, pat = os.path.join(ROOT, 'art', '99_meadow_polish.lua'), r"(\w)='([0-9a-fA-F]{6,8})'"
        src = re.search(r'local C\s*=\s*\{(.*?)\}', open(path, encoding='utf-8').read()).group(1)
    else:
        path = which if os.path.isabs(which) else os.path.join(ROOT, which)
        if not os.path.isfile(path):
            die('palette wants fixed, landscape or a .lua file with a colors table')
        src, pat = open(path, encoding='utf-8').read(), r"(\w)\s*=\s*['\"]([0-9a-fA-F]{6,8})['\"]"
    entries = re.findall(pat, src)
    if not entries:
        die('no colours found for palette %r' % which)
    return entries


def palette_panel(which):
    """Swatches with letter and hex, drawn at final size (kind 'palette' is never rescaled)."""
    Image, ImageDraw, ImageFont = load_pillow()
    entries = palette_entries(which)
    sw, per_row, text_h = 64, 8, 30
    rows = (len(entries) + per_row - 1) // per_row
    im = Image.new('RGBA', (per_row * sw, rows * (sw + text_h)), SLATE)
    d = ImageDraw.Draw(im)
    try:
        font = ImageFont.load_default(size=12)
    except TypeError:
        font = ImageFont.load_default()
    for i, (letter, hx) in enumerate(entries):
        x, y = (i % per_row) * sw, (i // per_row) * (sw + text_h)
        rgb = tuple(int(hx[j:j + 2], 16) for j in (0, 2, 4))
        if len(hx) == 8:                                   # alpha colours shown over white and black halves
            a = int(hx[6:8], 16) / 255
            for half, base in ((0, 255), (1, 0)):
                c = tuple(int(rgb[j] * a + base * (1 - a)) for j in range(3))
                d.rectangle((x + half * sw // 2, y, x + (half + 1) * sw // 2 - 1, y + sw - 1), fill=c + (255,))
        else:
            d.rectangle((x, y, x + sw - 1, y + sw - 1), fill=rgb + (255,))
        d.text((x + 4, y + sw + 2), letter, fill=(255, 255, 255, 255), font=font)
        d.text((x + 4, y + sw + 15), hx[:6], fill=(192, 203, 220, 255), font=font)
    return im


def labelled(im, text):
    Image, ImageDraw, ImageFont = load_pillow()
    strip = 22
    out = Image.new('RGBA', (im.width, im.height + strip), INK)
    out.alpha_composite(im, (0, strip))
    d = ImageDraw.Draw(out)
    try:
        font = ImageFont.load_default(size=13)
    except TypeError:
        font = ImageFont.load_default()
    d.text((6, 4), text, fill=(255, 255, 255, 255), font=font)
    return out


def cmd_pack(args):
    if not args:
        die('usage: pack <slug> <item>... [--scale N] [--actors spec] [--cols N] [--bg grass|slate]')
    opts, items, it = {}, [], iter(args)
    slug_ref = next(it)
    for a in it:
        if a in ('--scale', '--actors', '--cols', '--bg'):
            opts[a[2:]] = next(it, None)
        else:
            items.append(a)
    if not items:
        die('no pack items given')
    num, slug = resolve(slug_ref)
    if num is None:
        num = next_num()
        print('note: no outbox prompt named %r yet; pack numbered %03d' % (slug, num))
    Image = load_pillow()[0]
    folder = os.path.join(PACKS, '%03d-%s' % (num, slug))
    os.makedirs(folder, exist_ok=True)
    for f in os.listdir(folder):
        if re.match(r'^\d\d-.*\.png$|^sheet\.png$|^pack\.md$', f):
            os.remove(os.path.join(folder, f))
    actors = parse_actors(opts.get('actors'))
    rows, panels = [], []
    for i, item in enumerate(items, 1):
        im, kind, source, label = build_panel(item, opts, actors)
        s = int(opts['scale']) if opts.get('scale') else auto_scale(im.width, kind)
        big = im.resize((im.width * s, im.height * s), Image.NEAREST) if s != 1 else im
        text = '%02d  %s   [%s, %dx]' % (i, label, source, s)
        if actors and kind in ('screen', 'crop'):
            text += '   actors composited for scale'
        panel = labelled(big, text)
        fname = '%02d-%s.png' % (i, slugify(label))
        panel.convert('RGB').save(os.path.join(folder, fname))
        panels.append(panel)
        rows.append('| %02d | `%s` | %s | %dx | %dx%d px at 1x |' % (i, fname, source, s, im.width, im.height))
        print('  panel %02d %s (%dx%d at %dx)' % (i, fname, im.width, im.height, s))
    # contact sheet of thumbnails
    cols = int(opts.get('cols') or (1 if len(panels) == 1 else 2 if len(panels) <= 4 else 3))
    tw = 640
    thumbs = []
    for p in panels:
        f = min(1.0, tw / p.width)
        thumbs.append(p.resize((max(1, int(p.width * f)), max(1, int(p.height * f))), Image.LANCZOS if f < 1 else Image.NEAREST))
    rh = [max(t.height for t in thumbs[r:r + cols]) for r in range(0, len(thumbs), cols)]
    sheet = Image.new('RGB', (cols * (tw + 8) + 8, sum(rh) + 8 * (len(rh) + 1)), (24, 20, 37))
    y = 8
    for r, row_h in enumerate(rh):
        for c, t in enumerate(thumbs[r * cols:(r + 1) * cols]):
            sheet.paste(t, (8 + c * (tw + 8), y))
        y += row_h + 8
    sheet.save(os.path.join(folder, 'sheet.png'))
    rel = os.path.relpath(folder, ROOT).replace('\\', '/')
    md = ['# Pack %03d - %s' % (num, slug), '',
          'Upload the numbered panels to Astra (not `sheet.png`, which is only a thumbnail index for humans).',
          'Panels are nearest-neighbour scaled; the label strip on each shows its number, source and scale.', '',
          '| # | file | source | scale | size |', '|---|---|---|---|---|'] + rows
    if actors:
        md += ['', 'Actors composited for scale (not a game screenshot): ' + ', '.join('%s at %d,%d' % a for a in actors)]
    md += ['', 'Built with: `python tools/astra.py pack %s`' % ' '.join('"%s"' % a if ' ' in a else a for a in args)]
    with open(os.path.join(folder, 'pack.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(md) + '\n')
    print('pack written to %s (%d panels, sheet.png, pack.md)' % (rel, len(panels)))


# ------------------------------------------------------------------ clipboard hand-off

def clipboard_get():
    try:
        r = subprocess.run(['powershell', '-NoProfile', '-Command', '[Console]::OutputEncoding=[Text.Encoding]::UTF8; Get-Clipboard -Raw'],
                           capture_output=True, text=True, encoding='utf-8', timeout=15)
        return r.stdout
    except Exception as e:  # noqa
        die('could not read the clipboard: %s' % e)


def clipboard_set(text):
    try:
        subprocess.run(['powershell', '-NoProfile', '-Command', '$input | Set-Clipboard'], input=text, text=True, encoding='utf-8', timeout=15, check=True)
    except Exception as e:  # noqa
        die('could not write the clipboard: %s' % e)


def cmd_copy(args):
    if not args:
        die('usage: copy <NNN|slug> [--brief]')
    num, slug = resolve(args[0])
    if num is None:
        die('no outbox prompt named %r' % slug)
    parts = []
    if '--brief' in args:
        with open(os.path.join(ASTRA, 'BRIEF.md'), encoding='utf-8') as f:
            parts.append(f.read().strip())
    with open(os.path.join(OUTBOX, '%03d-%s.md' % (num, slug)), encoding='utf-8') as f:
        parts.append(f.read().strip())
    text = '\n\n---\n\n'.join(parts) + '\n'
    clipboard_set(text)
    pack = os.path.join(PACKS, '%03d-%s' % (num, slug))
    imgs = sorted(f for f in os.listdir(pack) if re.match(r'^\d\d-.*\.png$', f)) if os.path.isdir(pack) else []
    print('copied %d characters to the clipboard%s' % (len(text), ' (BRIEF.md first)' if '--brief' in args else ''))
    if imgs:
        print('now upload %d image%s from %s:' % (len(imgs), '' if len(imgs) == 1 else 's', os.path.relpath(pack, ROOT)))
        for i in imgs:
            print('  ' + i)
    print('when Astra has answered: copy the reply, then  python tools/astra.py reply %03d' % num)


def cmd_reply(args):
    if not args:
        die('usage: reply <NNN|slug> [--file path]')
    num, slug = resolve(args[0])
    if num is None:
        die('no outbox prompt named %r' % slug)
    if '--file' in args:
        with open(args[args.index('--file') + 1], encoding='utf-8') as f:
            text = f.read()
    else:
        text = clipboard_get()
    if not text or not text.strip():
        die('clipboard is empty; copy Astra\'s reply first (or use --file)')
    os.makedirs(INBOX, exist_ok=True)
    path = os.path.join(INBOX, '%03d-%s.md' % (num, slug))
    if os.path.exists(path):
        # keep every round: 007-slug.md, then 007-slug.2.md, ...
        k = 2
        while os.path.exists(os.path.join(INBOX, '%03d-%s.%d.md' % (num, slug, k))):
            k += 1
        path = os.path.join(INBOX, '%03d-%s.%d.md' % (num, slug, k))
    with open(path, 'w', encoding='utf-8', newline='\n') as f:
        f.write(text.replace('\r\n', '\n').rstrip() + '\n')
    print('filed', os.path.relpath(path, ROOT), '(%d characters)' % len(text))
    print('tell Claude: "Astra answered %03d" and it will act on it.' % num)


# ------------------------------------------------------------------ status

def cmd_status(_args):
    out, inn, pk = numbered(OUTBOX), numbered(INBOX), numbered(PACKS)
    if not out:
        print('no prompts yet: python tools/astra.py new <slug>')
        return
    answered = set()
    for f in (os.listdir(INBOX) if os.path.isdir(INBOX) else []):
        m = re.match(r'^(\d{3})-', f)
        if m:
            answered.add(int(m.group(1)))
    for n in sorted(out):
        slug = re.match(r'^\d{3}-(.+)\.md$', out[n]).group(1)
        state = 'answered' if n in answered else 'AWAITING REPLY'
        pack = 'pack ready' if n in pk else 'no pack'
        print('%03d  %-40s %-16s %s' % (n, slug, state, pack))
    waiting = [n for n in out if n not in answered]
    print('\n%d prompt%s waiting. Next: python tools/astra.py copy %s --brief' % (
        len(waiting), '' if len(waiting) == 1 else 's', '%03d' % waiting[0] if waiting else '<NNN>'))


COMMANDS = {'new': cmd_new, 'pack': cmd_pack, 'copy': cmd_copy, 'reply': cmd_reply, 'status': cmd_status}

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in COMMANDS:
        print(__doc__)
        sys.exit(0 if len(sys.argv) < 2 else 1)
    COMMANDS[sys.argv[1]](sys.argv[2:])
