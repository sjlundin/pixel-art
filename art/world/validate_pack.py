"""Validate exported dimensions, palette and frame-tag bounds."""
from pathlib import Path
import json,re
from PIL import Image
root=Path(__file__).resolve().parents[2]
source=(root/'tools/build.lua').read_text()
colors={tuple(bytes.fromhex(h)[:3]) for h in re.findall(r'="([0-9a-f]{6}(?:[0-9a-f]{2})?)"',source)}
pack=json.loads((root/'export/lumenwild-pack/manifest.json').read_text())
for sheet in pack:
    image=Image.open(root/'export'/(sheet['name']+'.png')).convert('RGBA')
    assert image.size==(sheet['w']*sheet['frames'],sheet['h']),sheet['name']
    assert all(tuple(c[:3]) in colors for c in set(image.getdata()) if c[3]),sheet['name']
    assert len({a['name'] for a in sheet['anims']})==len(sheet['anims']),sheet['name']
    frames=[]
    for tag in sheet['anims']:
        assert 0<=tag['from']<=tag['to']<sheet['frames'] and tag['dur']>0,tag
        frames.extend(range(tag['from'],tag['to']+1))
    assert frames==list(range(sheet['frames'])),sheet['name']
print(f'{len(pack)} sheets passed dimensions, palette, unique names and complete frame-tag coverage.')
