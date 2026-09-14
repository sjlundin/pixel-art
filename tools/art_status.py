"""art_status.py - which rebuilt art actually changed?

  python tools/art_status.py            report
  python tools/art_status.py --revert   also `git checkout` the files that changed in bytes only

After `tools/build.lua` and `tools/export.sh`, git may list many modified files under aseprite/ and
export/ whose content is the same: Aseprite does not write .aseprite files byte-for-byte identically,
sheets can differ only in the RGB of fully transparent pixels, and the JSON exports differ only in
line endings before export.sh strips them. This script compares every modified export sheet pixel by
pixel (visible pixels only) against the committed version and sorts the modified files into:

  CHANGED   a sheet whose visible pixels differ: real art change, commit it with its .aseprite file
  NOISE     .aseprite files whose sheet is unchanged, sheets that differ only in invisible pixels,
            JSON that differs only in line endings: safe to revert
"""
import io
import os
import subprocess
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def git(*args, binary=False):
    p = subprocess.run(['git', *args], cwd=ROOT, capture_output=True, check=True)
    return p.stdout if binary else p.stdout.decode('utf-8', 'replace')


def visible_pixels(img):
    """RGBA tuples with fully transparent pixels normalised, so invisible RGB garbage does not count."""
    return [px if px[3] else (0, 0, 0, 0) for px in img.convert('RGBA').getdata()]


def main(argv):
    revert = '--revert' in argv
    modified = [l[3:] for l in git('status', '--porcelain', '--', 'aseprite', 'export', 'art/world').splitlines()
                if l[:2].strip() in ('M', 'MM', 'AM')]
    changed, noise = [], []
    sheets_changed = set()
    for path in modified:
        if path.endswith('.png'):
            old = Image.open(io.BytesIO(git('show', 'HEAD:' + path, binary=True)))
            new = Image.open(os.path.join(ROOT, path))
            if old.size != new.size or visible_pixels(old) != visible_pixels(new):
                changed.append(path); sheets_changed.add(os.path.splitext(os.path.basename(path))[0])
            else:
                noise.append(path)
        elif path.endswith('.json'):
            old = git('show', 'HEAD:' + path).replace('\r\n', '\n')
            new = open(os.path.join(ROOT, path), encoding='utf-8', errors='replace').read().replace('\r\n', '\n')
            (noise if old == new else changed).append(path)
    for path in modified:
        if path.endswith('.aseprite'):
            name = os.path.splitext(os.path.basename(path))[0]
            (changed if name in sheets_changed else noise).append(path)
    for path in modified:
        if not path.endswith(('.png', '.json', '.aseprite')):
            changed.append(path)
    for label, items in (('CHANGED', changed), ('NOISE', noise)):
        print('%s (%d)' % (label, len(items)))
        for p in items:
            print('  ' + p)
    if revert and noise:
        git('checkout', '--', *noise)
        print('reverted %d noise files' % len(noise))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
