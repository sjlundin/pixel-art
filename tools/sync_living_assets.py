"""Register the existing Living Landscape exports without rebuilding other art."""
import json
from pathlib import Path


def sync():
    root = Path(__file__).resolve().parents[1] / 'export'
    path = root / 'manifest.json'
    manifest = json.loads(path.read_text())
    for name in ('life_ground','life_edges','life_details','life_plants','life_trees'):
        data = json.loads((root / (name+'.json')).read_text())
        size = data['frames'][0]['sourceSize']
        item = dict(name=name, w=size['w'], h=size['h'],
                    kind='prop' if name in ('life_plants','life_trees') else 'tileset',
                    anims=[dict(name=t['name'], **{'from':t['from']}, to=t['to'],
                                dur=data['frames'][t['from']]['duration'], loop=True)
                           for t in data['meta']['frameTags']])
        manifest = [m for m in manifest if m['name'] != name]
        manifest.append(item)
    path.write_text(json.dumps(manifest, separators=(',', ':')))


if __name__ == '__main__':
    sync()
